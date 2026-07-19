"""Wave 5 backend tests — profile update + sport-specific leaderboard + demo seed."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://app-web-launch.preview.emergentagent.com").rstrip("/")

COACH = {"email": "admin@caamp.app", "password": "Admin123!"}
ATHLETE_EMAIL = "athlete@caamp.app"


def _login(email, password):
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password}, timeout=15)
    assert r.status_code == 200, f"login failed {r.status_code}: {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def coach_token():
    return _login(COACH["email"], COACH["password"])


@pytest.fixture(scope="module")
def coach_headers(coach_token):
    return {"Authorization": f"Bearer {coach_token}"}


# --- P0-3 Profile update ---
class TestProfileUpdate:
    def test_unauthenticated_401(self):
        r = requests.put(f"{BASE_URL}/api/user/profile", json={"name": "X"}, timeout=10)
        assert r.status_code in (401, 403)

    def test_valid_update_and_me_reflects(self, coach_headers):
        payload = {"blood_group": "O+", "city": "San Diego", "state": "CA", "dob": "1985-03-15"}
        r = requests.put(f"{BASE_URL}/api/user/profile", json=payload, headers=coach_headers, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["blood_group"] == "O+"
        assert data["city"] == "San Diego"
        assert data["state"] == "CA"
        # /auth/me reflects
        me = requests.get(f"{BASE_URL}/api/auth/me", headers=coach_headers, timeout=10).json()
        assert me["blood_group"] == "O+"
        assert me["city"] == "San Diego"
        assert me["state"] == "CA"

    def test_invalid_blood_group_400(self, coach_headers):
        r = requests.put(f"{BASE_URL}/api/user/profile", json={"blood_group": "Z9"}, headers=coach_headers, timeout=10)
        assert r.status_code == 400

    def test_email_conflict_400(self, coach_headers):
        r = requests.put(f"{BASE_URL}/api/user/profile", json={"email": ATHLETE_EMAIL}, headers=coach_headers, timeout=10)
        assert r.status_code == 400

    def test_invalid_dob_400(self, coach_headers):
        r = requests.put(f"{BASE_URL}/api/user/profile", json={"dob": "not-a-date"}, headers=coach_headers, timeout=10)
        assert r.status_code == 400


# --- P0-4 Leaderboard sport-specific stats ---
class TestLeaderboard:
    def test_cricket_columns(self, coach_headers):
        r = requests.get(f"{BASE_URL}/api/leaderboard?sport=Cricket", headers=coach_headers, timeout=15)
        assert r.status_code == 200
        d = r.json()
        keys = [c["key"] for c in d["stat_columns"]]
        labels = [c["label"] for c in d["stat_columns"]]
        assert keys == ["runs", "wickets"]
        assert labels == ["Runs", "Wickets"]
        assert d["count"] >= 1
        e = d["entries"][0]
        for f in ("runs", "wickets", "matches_played", "matches_won"):
            assert f in e and isinstance(e[f], int)

    def test_football_columns(self, coach_headers):
        r = requests.get(f"{BASE_URL}/api/leaderboard?sport=Football", headers=coach_headers, timeout=15)
        assert r.status_code == 200
        d = r.json()
        keys = [c["key"] for c in d["stat_columns"]]
        assert keys == ["goals", "assists"]
        assert d["count"] >= 1
        e = d["entries"][0]
        assert isinstance(e["goals"], int) and isinstance(e["assists"], int)

    def test_basketball_columns(self, coach_headers):
        r = requests.get(f"{BASE_URL}/api/leaderboard?sport=Basketball", headers=coach_headers, timeout=15)
        assert r.status_code == 200
        d = r.json()
        cols = d["stat_columns"]
        assert cols == [{"key": "points_scored", "label": "Points"}]

    def test_no_sport_generic(self, coach_headers):
        r = requests.get(f"{BASE_URL}/api/leaderboard", headers=coach_headers, timeout=15)
        assert r.status_code == 200
        d = r.json()
        cols = d["stat_columns"]
        assert cols == [{"key": "points_scored", "label": "Score"}]

    def test_order_by_matches_won(self, coach_headers):
        r = requests.get(f"{BASE_URL}/api/leaderboard?sport=Cricket", headers=coach_headers, timeout=15)
        d = r.json()
        entries = d["entries"]
        for a, b in zip(entries, entries[1:]):
            assert (a["matches_won"], a["points"]) >= (b["matches_won"], b["points"])


# --- Demo tournaments present ---
class TestDemoTournaments:
    def test_sport_specific_tours_present(self, coach_headers):
        r = requests.get(f"{BASE_URL}/api/tournaments", headers=coach_headers, timeout=15)
        assert r.status_code == 200
        names = [t.get("name") for t in r.json()]
        assert "City Cricket Shield" in names
        assert "Winter Football League" in names
        assert "Metro Basketball Classic" in names


# --- Idempotency of seed_demo_data on restart-ish: hit list before/after ---
class TestSeedIdempotency:
    def test_no_duplicate_tournament_names(self, coach_headers):
        r = requests.get(f"{BASE_URL}/api/tournaments", headers=coach_headers, timeout=15)
        assert r.status_code == 200
        names = [t.get("name") for t in r.json()]
        for target in ["City Cricket Shield", "Winter Football League", "Metro Basketball Classic"]:
            assert names.count(target) == 1, f"Duplicate {target}: {names.count(target)}"


# --- Auth regression ---
class TestAuthRegression:
    def test_login_and_me(self):
        tok = _login(COACH["email"], COACH["password"])
        me = requests.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {tok}"}, timeout=10)
        assert me.status_code == 200
        assert me.json()["email"] == COACH["email"]
