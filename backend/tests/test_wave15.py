"""Wave 15: Athlete progress endpoint tests"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://app-web-launch.preview.emergentagent.com").rstrip("/")

CREDS = {
    "athlete": ("athlete@caamp.app", "Athlete123!"),
    "coach": ("admin@caamp.app", "Admin123!"),
    "parent": ("parent@caamp.app", "Parent123!"),
    "academy": ("academy@caamp.app", "Academy123!"),
}


def _login(email, password):
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password}, timeout=30)
    assert r.status_code == 200, f"login failed for {email}: {r.status_code} {r.text[:200]}"
    body = r.json()
    tok = body.get("token") or body.get("access_token")
    if tok:
        s.headers.update({"Authorization": f"Bearer {tok}"})
    return s


@pytest.fixture(scope="module")
def athlete_session():
    return _login(*CREDS["athlete"])


@pytest.fixture(scope="module")
def coach_session():
    return _login(*CREDS["coach"])


@pytest.fixture(scope="module")
def parent_session():
    return _login(*CREDS["parent"])


@pytest.fixture(scope="module")
def athlete_id(athlete_session):
    # Try /api/auth/me
    r = athlete_session.get(f"{BASE_URL}/api/auth/me", timeout=15)
    assert r.status_code == 200, r.text
    data = r.json()
    return data.get("id") or data.get("user", {}).get("id") or data.get("_id")


def test_athlete_progress_default(athlete_session):
    r = athlete_session.get(f"{BASE_URL}/api/athlete/progress", timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    assert "athlete_name" in d
    assert d["months"] == 6
    assert "buckets" in d and len(d["buckets"]) == 7
    att = d["attendance"]
    assert 0 <= att["overall_pct"] <= 100
    assert "trend" in att and isinstance(att["trend"], list)
    tour = d["tournaments"]
    assert tour["matches_played"] >= 5, f"matches_played={tour['matches_played']}"
    assert "stat_series" in d
    keys = {s["key"] for s in d["stat_series"]}
    for req in ["runs", "wickets", "goals", "assists", "points_scored"]:
        assert req in keys, f"missing stat key {req}, got {keys}"


def test_athlete_progress_months_12(athlete_session):
    r = athlete_session.get(f"{BASE_URL}/api/athlete/progress", params={"months": 12}, timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    assert len(d["buckets"]) == 13, f"expected 13 buckets, got {len(d['buckets'])}"


def test_coach_can_view_own_athlete(coach_session, athlete_id):
    r = coach_session.get(f"{BASE_URL}/api/athlete/progress", params={"athlete_id": athlete_id}, timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["tournaments"]["matches_played"] >= 5


def test_coach_forbidden_for_other_athlete(coach_session):
    # Fake athlete id that doesn't belong to this coach's team
    fake_id = "000000000000000000000000"
    r = coach_session.get(f"{BASE_URL}/api/athlete/progress", params={"athlete_id": fake_id}, timeout=30)
    # 404 (athlete not found) or 403 acceptable
    assert r.status_code in (403, 404), r.text


def test_parent_without_athlete_id_404(parent_session):
    r = parent_session.get(f"{BASE_URL}/api/athlete/progress", timeout=30)
    assert r.status_code == 404, f"expected 404, got {r.status_code}: {r.text[:200]}"


def test_unauthenticated_401():
    r = requests.get(f"{BASE_URL}/api/athlete/progress", timeout=30)
    assert r.status_code in (401, 403), f"expected 401/403, got {r.status_code}"
