"""CAAMP Wave 3 backend tests.

Covers: seed_demo_data (Sunset Rovers U16 team + demo athletes), referral program,
follows, RSVP, tournament-history, athlete search, APScheduler startup.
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


def _delete(path, token=None):
    h = {}
    if token:
        h["Authorization"] = f"Bearer {token}"
    return requests.delete(f"{API}{path}", headers=h, timeout=30)


def _login(email, pw):
    r = _post("/auth/login", {"email": email, "password": pw})
    assert r.status_code == 200, f"{email}: {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def coach_token():
    return _login(COACH_EMAIL, COACH_PW)


@pytest.fixture(scope="module")
def athlete_token():
    return _login(ATH_EMAIL, ATH_PW)


# --------------- Seed data ---------------
class TestSeed:
    def test_sunset_rovers_team_seeded(self, coach_token):
        r = _get("/teams", token=coach_token)
        assert r.status_code == 200
        teams = r.json()
        sr = next((t for t in teams if t["name"] == "Sunset Rovers U16"), None)
        assert sr is not None, f"Sunset Rovers U16 not found; got: {[t['name'] for t in teams]}"
        assert sr.get("joining_code") == "DEMO01"
        # athlete_count field
        assert sr.get("athlete_count", 0) >= 6, f"expected >=6 members, got {sr.get('athlete_count')}"


# --------------- Referral ---------------
class TestReferral:
    def test_summary_shape(self, coach_token):
        r = _get("/referral/summary", token=coach_token)
        assert r.status_code == 200, r.text
        d = r.json()
        assert isinstance(d.get("code"), str) and len(d["code"]) == 8
        assert d["code"] == d["code"].upper()
        assert "link" in d
        assert d.get("credit_pct") == 10
        assert isinstance(d.get("referred_count"), int)
        assert isinstance(d.get("credit_balance"), (int, float))

    def test_track_referral_increments_count(self, coach_token):
        # get coach code
        code = _get("/referral/summary", token=coach_token).json()["code"]
        before = _get("/referral/summary", token=coach_token).json()["referred_count"]

        # register a new user
        email = f"test_ref_{uuid.uuid4().hex[:6]}@caamp.app"
        reg = _post("/auth/register", {"email": email, "password": "Passw0rd!", "name": "Ref User", "role": "athlete", "country": "US", "dob": "2000-01-01"})
        assert reg.status_code == 200, reg.text
        tok = reg.json()["token"]

        # track
        r = _post("/referral/track", {"code": code}, token=tok)
        assert r.status_code == 200, r.text
        assert r.json().get("ok") is True

        after = _get("/referral/summary", token=coach_token).json()["referred_count"]
        assert after >= before + 1, f"count did not increment: {before} -> {after}"


# --------------- Follows / Athletes search ---------------
class TestFollows:
    def test_search_requires_2_chars(self, athlete_token):
        r = _get("/athletes/search", token=athlete_token, params={"q": "a"})
        assert r.status_code == 200
        assert r.json() == []

    def test_follow_unfollow_flow(self, athlete_token):
        # search for other athletes
        r = _get("/athletes/search", token=athlete_token, params={"q": "ai"})
        assert r.status_code == 200
        results = r.json()
        assert isinstance(results, list) and len(results) >= 1, f"no search results for 'ai': {results}"

        # find someone other than self
        me = _get("/auth/me", token=athlete_token).json()
        target = next((x for x in results if x["id"] != me["id"]), None)
        assert target is not None, "no non-self athlete in results"

        # follow
        r2 = _post("/follows", {"athlete_id": target["id"]}, token=athlete_token)
        assert r2.status_code == 200, r2.text

        # mine
        r3 = _get("/follows/mine", token=athlete_token)
        assert r3.status_code == 200
        assert any(f["id"] == target["id"] for f in r3.json())

        # unfollow
        r4 = _delete(f"/follows/{target['id']}", token=athlete_token)
        assert r4.status_code == 200
        r5 = _get("/follows/mine", token=athlete_token)
        assert not any(f["id"] == target["id"] for f in r5.json())


# --------------- RSVP ---------------
class TestRSVP:
    def test_upcoming_and_rsvp(self, athlete_token, coach_token):
        # get demo athlete's upcoming
        r = _get("/rsvp/upcoming", token=athlete_token)
        assert r.status_code == 200, r.text
        upcoming = r.json()
        assert isinstance(upcoming, list) and len(upcoming) >= 1, f"expected upcoming session from seed: {upcoming}"
        sess = upcoming[0]
        sid = sess["id"]

        # RSVP going
        r2 = _post("/rsvp", {"session_id": sid, "status": "going"}, token=athlete_token)
        assert r2.status_code == 200, r2.text

        # verify persisted
        r3 = _get("/rsvp/upcoming", token=athlete_token)
        s_after = next((s for s in r3.json() if s["id"] == sid), None)
        assert s_after and s_after.get("my_rsvp") == "going"

    def test_wrong_team_returns_403(self, coach_token):
        # register a fresh athlete NOT in any team
        email = f"test_rsvp_out_{uuid.uuid4().hex[:6]}@caamp.app"
        reg = _post("/auth/register", {"email": email, "password": "Passw0rd!", "name": "Outsider", "role": "athlete", "country": "US", "dob": "2000-01-01"})
        assert reg.status_code == 200
        out_tok = reg.json()["token"]

        # find a session id via demo athlete
        ath_tok = _login(ATH_EMAIL, ATH_PW)
        upcoming = _get("/rsvp/upcoming", token=ath_tok).json()
        assert upcoming
        sid = upcoming[0]["id"]

        r = _post("/rsvp", {"session_id": sid, "status": "going"}, token=out_tok)
        assert r.status_code == 403, f"expected 403, got {r.status_code}: {r.text}"


# --------------- Tournament history ---------------
class TestTournamentHistory:
    def test_create_and_list(self, athlete_token):
        data_url = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
        payload = {
            "tournament_name": f"TEST_Hist_{uuid.uuid4().hex[:5]}",
            "sport": "Football",
            "placement": 2,
            "date": datetime.now(timezone.utc).isoformat(),
            "certificate_data_url": data_url,
        }
        r = _post("/athlete/tournament-history", payload, token=athlete_token)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("verified") is False
        assert d.get("has_certificate") is True
        hid = d["id"]

        r2 = _get("/athlete/tournament-history", token=athlete_token)
        assert r2.status_code == 200
        assert any(x["id"] == hid for x in r2.json())


# --------------- Scheduler ---------------
class TestScheduler:
    def test_scheduler_log(self):
        """Verify APScheduler started log line exists in backend logs."""
        found = False
        for path in ("/var/log/supervisor/backend.err.log", "/var/log/supervisor/backend.out.log"):
            try:
                with open(path) as f:
                    if "APScheduler started" in f.read():
                        found = True
                        break
            except Exception:
                continue
        assert found, "APScheduler started log line not found"
