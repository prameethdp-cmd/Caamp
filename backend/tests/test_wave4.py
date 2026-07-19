"""CAAMP Wave 4 backend tests.

Covers:
- Lifespan migration (no on_event deprecation warning; APScheduler started).
- Referral summary persists ref_code on user doc; second call returns same code.
- Referral track still works with indexed ref_code lookup.
- Coach tournament-history verification endpoints (pending/patch approve/decline/403).
"""
import os
import uuid
from datetime import datetime, timezone

import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"

COACH_EMAIL = "admin@caamp.app"
COACH_PW = "Admin123!"
ATH_EMAIL = "athlete@caamp.app"
ATH_PW = "Athlete123!"

MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME", "test_database")


def _h(token=None):
    h = {"Content-Type": "application/json"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    return h


def _post(path, json=None, token=None):
    return requests.post(f"{API}{path}", json=json, headers=_h(token), timeout=30)


def _get(path, token=None, params=None):
    return requests.get(f"{API}{path}", headers=_h(token), params=params, timeout=30)


def _patch(path, json=None, token=None):
    return requests.patch(f"{API}{path}", json=json, headers=_h(token), timeout=30)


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


@pytest.fixture(scope="module")
def mongo_db():
    if not MONGO_URL:
        pytest.skip("MONGO_URL not set")
    client = MongoClient(MONGO_URL)
    return client[DB_NAME]


# --------------- Lifespan / startup ---------------
class TestLifespan:
    def test_no_on_event_deprecation_and_scheduler_started(self):
        found_sched = False
        found_deprecation = False
        for path in ("/var/log/supervisor/backend.err.log", "/var/log/supervisor/backend.out.log"):
            try:
                with open(path) as f:
                    content = f.read()
                if "APScheduler started" in content:
                    found_sched = True
                if "on_event is deprecated" in content:
                    found_deprecation = True
            except Exception:
                pass
        assert found_sched, "APScheduler started log not found"
        assert not found_deprecation, "on_event deprecation warning still present"

    def test_api_root_reachable(self):
        r = requests.get(f"{API}/", timeout=15)
        assert r.status_code in (200, 404)


# --------------- Referral ref_code persistence ---------------
class TestReferralIndexed:
    def test_summary_persists_ref_code(self, coach_token, mongo_db):
        # Clear the ref_code so we can verify persistence
        mongo_db.users.update_one({"email": COACH_EMAIL}, {"$unset": {"ref_code": ""}})
        u0 = mongo_db.users.find_one({"email": COACH_EMAIL})
        assert "ref_code" not in u0 or u0.get("ref_code") in (None, "")

        r = _get("/referral/summary", token=coach_token)
        assert r.status_code == 200, r.text
        code1 = r.json()["code"]
        assert isinstance(code1, str) and len(code1) == 8

        # Verify persisted in Mongo
        u1 = mongo_db.users.find_one({"email": COACH_EMAIL})
        assert u1.get("ref_code") == code1, f"expected persisted ref_code {code1}, got {u1.get('ref_code')}"

        # Second call returns same code
        r2 = _get("/referral/summary", token=coach_token)
        assert r2.status_code == 200
        assert r2.json()["code"] == code1

    def test_track_referral_with_indexed_lookup(self, coach_token):
        code = _get("/referral/summary", token=coach_token).json()["code"]
        before = _get("/referral/summary", token=coach_token).json()["referred_count"]

        email = f"test_ref_w4_{uuid.uuid4().hex[:6]}@caamp.app"
        reg = _post("/auth/register", {
            "email": email, "password": "Passw0rd!",
            "name": "Ref W4 User", "role": "athlete",
            "country": "US", "dob": "2000-01-01",
        })
        assert reg.status_code == 200, reg.text
        tok = reg.json()["token"]

        r = _post("/referral/track", {"code": code}, token=tok)
        assert r.status_code == 200 and r.json().get("ok") is True, r.text

        after = _get("/referral/summary", token=coach_token).json()["referred_count"]
        assert after >= before + 1


# --------------- Coach history verification ---------------
DATA_URL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="


class TestCoachHistoryVerify:
    def test_pending_and_approve_flow(self, coach_token, athlete_token):
        # Athlete creates a new self-added history entry
        payload = {
            "tournament_name": f"TEST_W4_Cup_{uuid.uuid4().hex[:5]}",
            "sport": "Football",
            "placement": 2,
            "date": datetime.now(timezone.utc).isoformat(),
            "certificate_data_url": DATA_URL,
        }
        r = _post("/athlete/tournament-history", payload, token=athlete_token)
        assert r.status_code == 200, r.text
        hid = r.json()["id"]

        # Coach sees it in pending
        rp = _get("/coach/history/pending", token=coach_token)
        assert rp.status_code == 200, rp.text
        pending = rp.json()
        row = next((x for x in pending if x["id"] == hid), None)
        assert row is not None, f"created entry {hid} not in pending list"
        assert row.get("athlete_name")  # 'Demo Athlete' expected
        assert row.get("has_certificate") is True

        # Approve
        ra = _patch(f"/coach/history/{hid}", {"approve": True}, token=coach_token)
        assert ra.status_code == 200, ra.text
        assert ra.json().get("ok") is True

        # Athlete listing now shows verified=True on that row
        rl = _get("/athlete/tournament-history", token=athlete_token)
        assert rl.status_code == 200
        row2 = next((x for x in rl.json() if x["id"] == hid), None)
        assert row2 is not None and row2.get("verified") is True

        # No longer in pending
        rp2 = _get("/coach/history/pending", token=coach_token)
        assert not any(x["id"] == hid for x in rp2.json())

    def test_decline_deletes_entry(self, coach_token, athlete_token):
        payload = {
            "tournament_name": f"TEST_W4_Del_{uuid.uuid4().hex[:5]}",
            "sport": "Football",
            "placement": 3,
            "date": datetime.now(timezone.utc).isoformat(),
            "certificate_data_url": DATA_URL,
        }
        r = _post("/athlete/tournament-history", payload, token=athlete_token)
        hid = r.json()["id"]

        rd = _patch(f"/coach/history/{hid}", {"approve": False}, token=coach_token)
        assert rd.status_code == 200
        # Entry gone from athlete history
        rl = _get("/athlete/tournament-history", token=athlete_token)
        assert not any(x["id"] == hid for x in rl.json())

    def test_other_coach_forbidden(self, athlete_token):
        # Athlete creates entry
        payload = {
            "tournament_name": f"TEST_W4_403_{uuid.uuid4().hex[:5]}",
            "sport": "Football",
            "placement": 4,
            "date": datetime.now(timezone.utc).isoformat(),
            "certificate_data_url": DATA_URL,
        }
        r = _post("/athlete/tournament-history", payload, token=athlete_token)
        hid = r.json()["id"]

        # Register a new coach not associated with the athlete
        email = f"test_w4_othercoach_{uuid.uuid4().hex[:6]}@caamp.app"
        reg = _post("/auth/register", {
            "email": email, "password": "Passw0rd!",
            "name": "Other Coach", "role": "coach",
            "country": "US", "dob": "1990-01-01",
        })
        assert reg.status_code == 200, reg.text
        other_tok = reg.json()["token"]

        rx = _patch(f"/coach/history/{hid}", {"approve": True}, token=other_tok)
        assert rx.status_code == 403, f"expected 403, got {rx.status_code}: {rx.text}"
