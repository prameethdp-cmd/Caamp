"""CAAMP Wave 2 backend tests.

Covers: emergent-session, push (VAPID), notification prefs, tournaments (+8 templates),
leaderboard, insights CSV/PDF, assistant coach, academies, practice-matches,
parent<->athlete approval flow.
"""
import os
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
PAR_EMAIL = "parent@caamp.app"
PAR_PW = "Parent123!"
ACAD_EMAIL = "academy@caamp.app"
ACAD_PW = "Academy123!"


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


def _login(email, pw):
    r = _post("/auth/login", {"email": email, "password": pw})
    assert r.status_code == 200, f"{email}: {r.text}"
    return r.json()["token"]


# --------------- Fixtures ---------------
@pytest.fixture(scope="module")
def coach_token():
    return _login(COACH_EMAIL, COACH_PW)


@pytest.fixture(scope="module")
def athlete_token():
    return _login(ATH_EMAIL, ATH_PW)


@pytest.fixture(scope="module")
def parent_token():
    return _login(PAR_EMAIL, PAR_PW)


@pytest.fixture(scope="module")
def academy_token():
    return _login(ACAD_EMAIL, ACAD_PW)


@pytest.fixture(scope="module")
def coach_team(coach_token):
    r = _post("/teams", {"name": f"TEST_W2_{uuid.uuid4().hex[:5]}", "sport": "Soccer"}, token=coach_token)
    assert r.status_code == 200
    return r.json()


# --------------- Emergent Session ---------------
class TestEmergentSession:
    def test_fake_session_returns_401(self):
        r = _post("/auth/emergent-session", {"session_id": "totally-fake-invalid-session-id-xxxxx"})
        assert r.status_code == 401, r.text

    def test_missing_session_id_returns_400(self):
        r = _post("/auth/emergent-session", {})
        assert r.status_code == 400


# --------------- Push / Notifications ---------------
class TestPush:
    def test_public_key(self):
        r = _get("/push/public-key")
        assert r.status_code == 200
        data = r.json()
        assert "public_key" in data
        assert isinstance(data["public_key"], str) and len(data["public_key"]) > 0

    def test_subscribe_and_unsubscribe(self, coach_token):
        fake_endpoint = f"https://fcm.googleapis.com/fcm/send/{uuid.uuid4().hex}"
        sub = {"endpoint": fake_endpoint, "keys": {"p256dh": "x" * 40, "auth": "y" * 22}}
        r = _post("/push/subscribe", sub, token=coach_token)
        assert r.status_code == 200, r.text
        assert r.json().get("ok") is True

        r2 = _post("/push/unsubscribe", sub, token=coach_token)
        assert r2.status_code == 200
        assert r2.json().get("ok") is True

    def test_prefs_defaults_and_save(self, coach_token):
        r = _get("/notifications/prefs", token=coach_token)
        assert r.status_code == 200
        prefs = r.json()
        for k in ("practice_reminders", "task_updates", "tournament_alerts", "fee_reminders"):
            assert k in prefs

        r2 = _post("/notifications/prefs", {
            "practice_reminders": False, "task_updates": True,
            "tournament_alerts": False, "fee_reminders": True,
        }, token=coach_token)
        assert r2.status_code == 200
        # verify persisted
        r3 = _get("/notifications/prefs", token=coach_token)
        assert r3.status_code == 200
        assert r3.json()["practice_reminders"] is False
        assert r3.json()["tournament_alerts"] is False


# --------------- Tournaments ---------------
class TestTournaments:
    def test_scoring_templates_count_and_keys(self):
        r = _get("/tournaments/scoring-templates")
        assert r.status_code == 200
        data = r.json()
        expected = {"single_score", "sets", "time_lower", "distance_higher",
                    "laps", "points", "wickets_runs", "goals_pens"}
        keys = set(data.keys()) if isinstance(data, dict) else {t.get("key") for t in data}
        assert expected.issubset(keys), f"missing templates. got={keys}"
        assert len(keys) == 8

    def test_create_list_join_and_results(self, coach_token, athlete_token, coach_team):
        # create
        r = _post("/tournaments", {
            "name": f"TEST_Tour_{uuid.uuid4().hex[:5]}",
            "sport": "Soccer",
            "scoring_template": "single_score",
            "start_date": datetime.now(timezone.utc).isoformat(),
            "location": "Bengaluru",
        }, token=coach_token)
        assert r.status_code == 200, r.text
        t = r.json()
        assert "join_code" in t and len(t["join_code"]) == 6
        tid = t["id"]

        # list contains it
        r2 = _get("/tournaments", token=coach_token)
        assert r2.status_code == 200
        assert any(x["id"] == tid for x in r2.json())

        # need athlete to join a team (get an athlete id). ensure athlete is on coach_team
        _post("/teams/join", {"code": coach_team["joining_code"]}, token=athlete_token)
        aid = _get("/auth/me", token=athlete_token).json()["id"]

        # join tournament (coach with team)
        jr = _post("/tournaments/join", {"code": t["join_code"], "team_id": coach_team["id"]}, token=coach_token)
        assert jr.status_code == 200, jr.text

        # record result as host — placement 1
        rr = _post(f"/tournaments/{tid}/results", {
            "athlete_id": aid, "team_id": coach_team["id"],
            "score": {"score": 10}, "placement": 1,
        }, token=coach_token)
        assert rr.status_code == 200, rr.text

        # results list
        lr = _get(f"/tournaments/{tid}/results", token=coach_token)
        assert lr.status_code == 200
        assert any(x["athlete_id"] == aid and x["placement"] == 1 for x in lr.json())

    def test_non_host_cannot_record_results(self, coach_token, athlete_token, coach_team):
        # create a fresh tournament by coach
        r = _post("/tournaments", {
            "name": f"TEST_NH_{uuid.uuid4().hex[:5]}", "sport": "Soccer",
            "scoring_template": "points",
            "start_date": datetime.now(timezone.utc).isoformat(),
        }, token=coach_token)
        assert r.status_code == 200
        tid = r.json()["id"]

        # a second coach (fresh signup) cannot record
        other_email = f"test_coach_nh_{uuid.uuid4().hex[:6]}@caamp.app"
        reg = _post("/auth/register", {"email": other_email, "password": "Passw0rd!", "name": "Other", "role": "coach"})
        assert reg.status_code == 200
        other_tok = reg.json()["token"]
        aid = _get("/auth/me", token=athlete_token).json()["id"]
        rr = _post(f"/tournaments/{tid}/results", {
            "athlete_id": aid, "score": {"points": 1}, "placement": 1,
        }, token=other_tok)
        assert rr.status_code == 403, rr.text


# --------------- Leaderboard ---------------
class TestLeaderboard:
    def test_empty_scope_returns_shape(self, coach_token):
        r = _get("/leaderboard", token=coach_token, params={"scope": "national", "sport": f"XX_{uuid.uuid4().hex[:6]}"})
        assert r.status_code == 200
        d = r.json()
        assert "entries" in d and isinstance(d["entries"], list)

    def test_points_10_7_5_3(self, coach_token, coach_team):
        # create 4 fresh athletes and put on team, host a tournament and set placements 1..4
        sport = f"LBSport_{uuid.uuid4().hex[:6]}"
        athletes = []
        for i in range(4):
            e = f"test_lb_{uuid.uuid4().hex[:6]}@caamp.app"
            reg = _post("/auth/register", {
                "email": e, "password": "Passw0rd!", "name": f"LB{i}",
                "role": "athlete", "country": "US", "dob": "2000-01-01",
            })
            assert reg.status_code == 200, reg.text
            tok = reg.json()["token"]
            _post("/teams/join", {"code": coach_team["joining_code"]}, token=tok)
            athletes.append((reg.json()["user"]["id"], tok))

        r = _post("/tournaments", {
            "name": f"TEST_LB_{uuid.uuid4().hex[:5]}", "sport": sport,
            "scoring_template": "single_score",
            "start_date": datetime.now(timezone.utc).isoformat(),
        }, token=coach_token)
        assert r.status_code == 200
        tid = r.json()["id"]

        placements_points = [(1, 10), (2, 7), (3, 5), (4, 3)]
        for (aid, _), (p, _) in zip(athletes, placements_points):
            rr = _post(f"/tournaments/{tid}/results", {
                "athlete_id": aid, "team_id": coach_team["id"],
                "score": {"score": 100 - p}, "placement": p,
            }, token=coach_token)
            assert rr.status_code == 200, rr.text

        lb = _get("/leaderboard", token=coach_token, params={"scope": "national", "sport": sport})
        assert lb.status_code == 200
        entries = {e["athlete_id"]: e["points"] for e in lb.json()["entries"]}
        for (aid, _), (_, pts) in zip(athletes, placements_points):
            assert entries.get(aid) == pts, f"athlete {aid} points={entries.get(aid)} expected {pts}"


# --------------- Insights ---------------
class TestInsights:
    def test_team_insights(self, coach_token, coach_team):
        r = _get(f"/insights/team/{coach_team['id']}", token=coach_token)
        assert r.status_code == 200
        d = r.json()
        for k in ("total_sessions", "attendance_marks", "present", "absent", "excused", "attendance_pct"):
            assert k in d

    def test_export_csv(self, coach_token, coach_team):
        r = _get(f"/insights/team/{coach_team['id']}/export.csv", token=coach_token)
        assert r.status_code == 200
        assert r.headers.get("content-type", "").startswith("text/csv")
        header = r.text.splitlines()[0]
        assert header == "athlete_name,email,present,late,absent,excused,attendance_pct"

    def test_export_pdf(self, coach_token, coach_team):
        r = _get(f"/insights/team/{coach_team['id']}/export.pdf", token=coach_token)
        assert r.status_code == 200
        assert r.headers.get("content-type", "").startswith("application/pdf")
        assert r.content[:4] == b"%PDF"


# --------------- Assistant ---------------
class TestAssistant:
    def test_my_code_is_6_chars(self, coach_token):
        r = _get("/assistant/my-code", token=coach_token)
        assert r.status_code == 200
        code = r.json()["code"]
        assert isinstance(code, str) and len(code) == 6

    def test_own_code_rejected(self, coach_token):
        my_code = _get("/assistant/my-code", token=coach_token).json()["code"]
        r = _post("/assistant/join", {"code": my_code}, token=coach_token)
        assert r.status_code == 400

    def test_join_other_coach(self, coach_token):
        # create another coach
        e = f"test_lead_{uuid.uuid4().hex[:6]}@caamp.app"
        reg = _post("/auth/register", {"email": e, "password": "Passw0rd!", "name": "Lead", "role": "coach"})
        assert reg.status_code == 200
        other_tok = reg.json()["token"]
        other_code = _get("/assistant/my-code", token=other_tok).json()["code"]
        r = _post("/assistant/join", {"code": other_code}, token=coach_token)
        assert r.status_code == 200, r.text
        assert r.json().get("ok") is True


# --------------- Academies ---------------
class TestAcademies:
    def test_create_and_search(self, academy_token, coach_token):
        name = f"TEST_Acad_{uuid.uuid4().hex[:5]}"
        r = _post("/academies", {"name": name, "sport": "Soccer", "location": "BLR"}, token=academy_token)
        assert r.status_code == 200, r.text
        acad = r.json()
        assert "join_code" in acad and len(acad["join_code"]) == 6

        r2 = _get("/academies/mine", token=academy_token)
        assert r2.status_code == 200
        assert any(a["id"] == acad["id"] for a in r2.json())

        r3 = _get("/academies/search", params={"q": name})
        assert r3.status_code == 200
        assert any(a["id"] == acad["id"] for a in r3.json())

        # coach requests to join
        rj = _post("/academies/join-request", {"code": acad["join_code"]}, token=coach_token)
        assert rj.status_code == 200, rj.text

        # owner sees pending members
        rm = _get(f"/academies/{acad['id']}/members", token=academy_token)
        assert rm.status_code == 200
        members = rm.json()
        assert isinstance(members, list) and len(members) >= 1
        # find the coach's row
        target = None
        for m in members:
            if m.get("email") == COACH_EMAIL:
                target = m
                break
        assert target is not None, f"coach not in members: {members}"
        assert target.get("status") == "pending"

        # decide approve
        coach_id = target["coach_id"]
        rd = _post(f"/academies/{acad['id']}/decide", {"coach_id": coach_id, "approve": True}, token=academy_token)
        assert rd.status_code == 200, rd.text
        assert rd.json().get("ok") is True


# --------------- Practice Matches ---------------
class TestPracticeMatches:
    def test_create_list_update(self, coach_token, coach_team):
        r = _post("/practice-matches", {
            "team_id": coach_team["id"],
            "opponent": "Rivals FC",
            "scheduled_at": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        }, token=coach_token)
        assert r.status_code == 200, r.text
        pm = r.json()
        pid = pm["id"]

        r2 = _get("/practice-matches", token=coach_token, params={"team_id": coach_team["id"]})
        assert r2.status_code == 200
        assert any(m["id"] == pid for m in r2.json())

        r3 = _patch(f"/practice-matches/{pid}", {"home_score": 3, "away_score": 2}, token=coach_token)
        assert r3.status_code == 200, r3.text
        upd = r3.json()
        assert upd.get("home_score") == 3
        assert upd.get("away_score") == 2


# --------------- Parent-child approval ---------------
class TestParentApproval:
    def test_full_flow(self):
        # create an adult athlete
        ath_email = f"test_adult_pc_{uuid.uuid4().hex[:6]}@caamp.app"
        reg = _post("/auth/register", {
            "email": ath_email, "password": "Passw0rd!", "name": "Adult Athlete",
            "role": "athlete", "country": "US", "dob": "2000-01-01",
        })
        assert reg.status_code == 200, reg.text
        ath_tok = reg.json()["token"]

        # create a parent
        par_email = f"test_par_pc_{uuid.uuid4().hex[:6]}@caamp.app"
        preg = _post("/auth/register", {
            "email": par_email, "password": "Passw0rd!", "name": "Papa", "role": "parent",
        })
        assert preg.status_code == 200, preg.text
        par_tok = preg.json()["token"]

        # parent requests connection
        rc = _post("/parent/request-connection", {"child_email": ath_email}, token=par_tok)
        assert rc.status_code == 200, rc.text

        # athlete sees pending
        pl = _get("/parent/pending-child-requests", token=ath_tok)
        assert pl.status_code == 200
        pending = pl.json()
        parent_id = None
        for p in pending:
            if p.get("parent_email") == par_email:
                parent_id = p["parent_id"]
        assert parent_id is not None, f"parent not in pending list: {pending}"

        # athlete approves
        ap = _post("/athlete/approve-parent", {"parent_id": parent_id, "approve": True}, token=ath_tok)
        assert ap.status_code == 200, ap.text

        # parent sees child
        ch = _get("/parent/children", token=par_tok)
        assert ch.status_code == 200
        assert any(c["email"] == ath_email for c in ch.json())
