"""CAAMP backend end-to-end pytest suite.

Covers: health, auth (register/login/google/me), teams (create/list/regenerate/join/roster),
sessions & attendance, tasks, fees, athlete summary, and pricing (US/IN/DE/GB).
"""
import os
import time
import uuid
from datetime import datetime, timezone, timedelta

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://app-web-launch.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

COACH_EMAIL = "admin@caamp.app"
COACH_PW = "Admin123!"
ATH_EMAIL = "athlete@caamp.app"
ATH_PW = "Athlete123!"


def _post(path, json=None, token=None):
    h = {"Content-Type": "application/json"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    return requests.post(f"{API}{path}", json=json, headers=h, timeout=30)


def _get(path, token=None, params=None):
    h = {}
    if token:
        h["Authorization"] = f"Bearer {token}"
    return requests.get(f"{API}{path}", headers=h, params=params, timeout=30)


def _patch(path, json=None, token=None):
    h = {"Content-Type": "application/json"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    return requests.patch(f"{API}{path}", json=json, headers=h, timeout=30)


# ---------------- Health ----------------

def test_root_health():
    r = _get("/")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


# ---------------- Auth ----------------

@pytest.fixture(scope="module")
def coach_token():
    r = _post("/auth/login", {"email": COACH_EMAIL, "password": COACH_PW})
    assert r.status_code == 200, r.text
    return r.json()["token"]


@pytest.fixture(scope="module")
def athlete_token():
    r = _post("/auth/login", {"email": ATH_EMAIL, "password": ATH_PW})
    assert r.status_code == 200, r.text
    return r.json()["token"]


def test_login_invalid():
    r = _post("/auth/login", {"email": COACH_EMAIL, "password": "wrong"})
    assert r.status_code == 401


def test_register_new_coach():
    email = f"test_coach_{uuid.uuid4().hex[:8]}@caamp.app"
    r = _post("/auth/register", {"email": email, "password": "Passw0rd!", "name": "Test Coach", "role": "coach"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and data["user"]["email"] == email
    # /auth/me
    me = _get("/auth/me", token=data["token"])
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_register_duplicate():
    r = _post("/auth/register", {"email": COACH_EMAIL, "password": "Passw0rd!", "name": "x", "role": "coach"})
    assert r.status_code == 400


def test_google_stub_existing_login():
    r = _post("/auth/google", {"email": COACH_EMAIL, "name": "Demo Coach"})
    assert r.status_code == 200
    assert r.json()["user"]["email"] == COACH_EMAIL


def test_google_stub_new_user_needs_role():
    new_email = f"gnew_{uuid.uuid4().hex[:6]}@caamp.app"
    r = _post("/auth/google", {"email": new_email, "name": "New"})
    assert r.status_code == 400
    r2 = _post("/auth/google", {"email": new_email, "name": "New", "role": "coach"})
    assert r2.status_code == 200
    assert r2.json()["user"]["role"] == "coach"


def test_me_requires_auth():
    r = _get("/auth/me")
    assert r.status_code == 401


# ---------------- Teams ----------------

@pytest.fixture(scope="module")
def team(coach_token):
    r = _post("/teams", {"name": f"TEST_Team_{uuid.uuid4().hex[:5]}", "sport": "Soccer"}, token=coach_token)
    assert r.status_code == 200, r.text
    t = r.json()
    assert len(t["joining_code"]) == 6
    return t


def test_list_teams(coach_token, team):
    r = _get("/teams", token=coach_token)
    assert r.status_code == 200
    assert any(t["id"] == team["id"] for t in r.json())


def test_regenerate_code(coach_token, team):
    old = team["joining_code"]
    r = _post(f"/teams/{team['id']}/regenerate-code", token=coach_token)
    assert r.status_code == 200
    assert r.json()["joining_code"] != old
    # update fixture for later
    team["joining_code"] = r.json()["joining_code"]


def test_athlete_join_team(athlete_token, team):
    r = _post("/teams/join", {"code": team["joining_code"]}, token=athlete_token)
    assert r.status_code == 200, r.text
    assert r.json()["team"]["id"] == team["id"]

    # roster now has 1 member
    # need coach_token to get roster
    pass


def test_join_invalid_code(athlete_token):
    r = _post("/teams/join", {"code": "ZZZZZZ"}, token=athlete_token)
    assert r.status_code == 404


def test_roster_after_join(coach_token, team):
    r = _get(f"/teams/{team['id']}/roster", token=coach_token)
    assert r.status_code == 200
    data = r.json()
    assert len(data["members"]) >= 1
    assert any(m["email"] == ATH_EMAIL for m in data["members"])


# ---------------- Sessions & Attendance ----------------

@pytest.fixture(scope="module")
def session(coach_token, team):
    sched = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()
    r = _post("/sessions", {"team_id": team["id"], "scheduled_at": sched, "duration_minutes": 60}, token=coach_token)
    assert r.status_code == 200, r.text
    return r.json()


def test_session_list_active(coach_token, team, session):
    r = _get("/sessions", token=coach_token, params={"team_id": team["id"]})
    assert r.status_code == 200
    sessions = r.json()
    match = [s for s in sessions if s["id"] == session["id"]]
    assert match and match[0]["is_active"] is True


def test_attendance_empty_marks_400(coach_token, session):
    r = _post("/attendance/batch", {"session_id": session["id"], "marks": []}, token=coach_token)
    assert r.status_code == 400


def test_attendance_mark_present(coach_token, athlete_token, session, team):
    # Get athlete id via /auth/me
    me = _get("/auth/me", token=athlete_token).json()
    aid = me["id"]
    r = _post("/attendance/batch", {
        "session_id": session["id"],
        "marks": [{"athlete_id": aid, "status": "present"}]
    }, token=coach_token)
    assert r.status_code == 200, r.text
    # verify
    r2 = _get(f"/attendance/session/{session['id']}", token=coach_token)
    assert r2.status_code == 200
    marks = r2.json()
    assert any(m["athlete_id"] == aid and m["status"] == "present" for m in marks)


# ---------------- Tasks ----------------

def test_task_create_toggle_feedback(coach_token, athlete_token, team):
    aid = _get("/auth/me", token=athlete_token).json()["id"]
    r = _post("/tasks", {"team_id": team["id"], "title": "TEST_Task", "assignee_ids": [aid]}, token=coach_token)
    assert r.status_code == 200, r.text
    task = r.json()
    assert task["assignees"][0]["athlete_id"] == aid and task["assignees"][0]["completed"] is False

    # toggle done + feedback
    r2 = _patch(f"/tasks/{task['id']}", {"athlete_id": aid, "completed": True, "feedback": "Great job"}, token=coach_token)
    assert r2.status_code == 200
    updated = r2.json()
    assert updated["assignees"][0]["completed"] is True
    assert updated["assignees"][0]["feedback"] == "Great job"

    # verify list
    r3 = _get("/tasks", token=coach_token, params={"team_id": team["id"]})
    assert r3.status_code == 200
    assert any(t["id"] == task["id"] for t in r3.json())


# ---------------- Fees ----------------

def test_fees_flow(coach_token, athlete_token, team):
    aid = _get("/auth/me", token=athlete_token).json()["id"]
    period = f"2026-{uuid.uuid4().hex[:2]}"
    r = _post("/fees", {"team_id": team["id"], "athlete_id": aid, "amount": 100.0, "currency": "USD", "period": period}, token=coach_token)
    assert r.status_code == 200, r.text
    fee_id = r.json()["id"]

    r2 = _patch(f"/fees/{fee_id}", {"paid": True}, token=coach_token)
    assert r2.status_code == 200

    r3 = _get("/fees", token=coach_token, params={"team_id": team["id"]})
    assert r3.status_code == 200
    match = [f for f in r3.json() if f["id"] == fee_id]
    assert match and match[0]["paid"] is True and match[0]["paid_at"] is not None


# ---------------- Athlete summary ----------------

def test_athlete_summary(athlete_token):
    r = _get("/athlete/summary", token=athlete_token)
    assert r.status_code == 200
    data = r.json()
    for k in ("attendance_pct", "current_streak", "team_count", "tasks_open", "tasks_done"):
        assert k in data


# ---------------- Pricing ----------------

# ---------------- Pricing (v1.1 new shape) ----------------

EXPECTED = {
    "US": ("USD", "$", 49.99, 4.99),
    "GB": ("GBP", "£", 39.99, 3.99),
    "DE": ("EUR", "€", 44.99, 4.49),
    "FR": ("EUR", "€", 44.99, 4.49),
    "IN": ("INR", "₹", 499, 25),
    "AU": ("AUD", "A$", 64.99, 6.49),
    "CA": ("CAD", "CA$", 59.99, 5.99),
    "JP": ("JPY", "¥", 5980, 580),
    "MX": ("MXN", "MX$", 899, 89),
    "ZA": ("ZAR", "R", 699, 69),
    "AE": ("AED", "AED", 149, 15),
    "SG": ("SGD", "S$", 54.99, 5.49),
    "BR": ("BRL", "R$", 149, 15),
}


@pytest.mark.parametrize("country", list(EXPECTED.keys()))
def test_pricing_country_base(country):
    r = _get("/pricing", params={"country": country, "athletes": 25})
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["supported_country"] is True
    p = d["pricing"]
    cur, sym, base, extra = EXPECTED[country]
    assert p["currency"] == cur
    assert p["symbol"] == sym
    assert p["base_price"] == base
    assert p["extra_per_athlete"] == extra
    assert p["athletes_included"] == 25
    assert p["trial_days"] == 14
    assert p["subtotal_ex_tax"] == round(base, 2)


def test_pricing_in_30_athletes():
    r = _get("/pricing", params={"country": "IN", "athletes": 30})
    assert r.status_code == 200
    p = r.json()["pricing"]
    assert p["extra_athletes"] == 5
    assert p["subtotal_ex_tax"] == 499 + 5 * 25


# ---------------- Legal age meta ----------------

@pytest.mark.parametrize("country,expected", [("IN", 18), ("US", 13), ("DE", 16), ("FR", 15), ("AU", 15), ("BR", 12)])
def test_legal_age(country, expected):
    r = _get("/meta/legal-age", params={"country": country})
    assert r.status_code == 200
    d = r.json()
    assert d["country"] == country
    assert d["min_age"] == expected


# ---------------- Athlete registration w/ DOB + parent ----------------

def test_athlete_register_without_dob_fails():
    email = f"test_ath_nodob_{uuid.uuid4().hex[:6]}@caamp.app"
    r = _post("/auth/register", {"email": email, "password": "Passw0rd!", "name": "Kid", "role": "athlete"})
    assert r.status_code == 400
    assert "birth" in r.json().get("detail", "").lower()


def test_minor_athlete_without_parent_fails():
    email = f"test_minor_{uuid.uuid4().hex[:6]}@caamp.app"
    r = _post("/auth/register", {
        "email": email, "password": "Passw0rd!", "name": "Kid", "role": "athlete",
        "country": "US", "dob": "2020-01-01"
    })
    assert r.status_code == 400
    assert "parent" in r.json().get("detail", "").lower()


def test_minor_athlete_with_parent_success():
    ath_email = f"test_kid_{uuid.uuid4().hex[:6]}@caamp.app"
    par_email = f"test_parent_{uuid.uuid4().hex[:6]}@caamp.app"
    r = _post("/auth/register", {
        "email": ath_email, "password": "Passw0rd!", "name": "Kid",
        "role": "athlete", "country": "IN", "dob": "2015-01-01",
        "parent": {"name": "Parent P", "email": par_email, "password": "Parent123!"}
    })
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data
    assert data["user"]["is_minor"] is True
    assert data["user"]["parent_id"]
    # parent must be logable
    lr = _post("/auth/login", {"email": par_email, "password": "Parent123!"})
    assert lr.status_code == 200
    assert lr.json()["user"]["role"] == "parent"


def test_adult_athlete_no_parent_required():
    ath_email = f"test_adult_{uuid.uuid4().hex[:6]}@caamp.app"
    r = _post("/auth/register", {
        "email": ath_email, "password": "Passw0rd!", "name": "Grown",
        "role": "athlete", "country": "US", "dob": "2000-01-01"
    })
    assert r.status_code == 200, r.text
    assert r.json()["user"]["is_minor"] is False
