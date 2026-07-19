"""Wave 8 backend tests: /api/subscription endpoints + profile redaction of subscription."""
import os
import pytest
import requests
from datetime import datetime, timedelta, timezone

BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL")
            or "https://app-web-launch.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

CREDS = {
    "coach":   ("admin@caamp.app",    "Admin123!"),
    "athlete": ("athlete@caamp.app",  "Athlete123!"),
    "parent":  ("parent@caamp.app",   "Parent123!"),
    "academy": ("academy@caamp.app",  "Academy123!"),
}


def login(role):
    email, pw = CREDS[role]
    r = requests.post(f"{API}/auth/login", json={"email": email, "password": pw})
    assert r.status_code == 200, f"login {role} failed: {r.status_code} {r.text}"
    tok = r.json().get("token") or r.json().get("access_token")
    assert tok
    return tok


def hdr(tok):
    return {"Authorization": f"Bearer {tok}"}


def me(tok):
    r = requests.get(f"{API}/auth/me", headers=hdr(tok))
    assert r.status_code == 200, r.text
    return r.json()


def reset_to_free(tok, role):
    """Reset by subscribing to free plan (no cancel needed)."""
    # Try cancel first (may 400 if already free)
    requests.post(f"{API}/subscription/cancel", headers=hdr(tok))
    # Then force to free
    r = requests.post(f"{API}/subscription/subscribe",
                      json={"plan": "free"}, headers=hdr(tok))
    return r


@pytest.fixture(scope="module")
def tokens():
    t = {r: login(r) for r in CREDS}
    # Ensure clean state pre-tests
    reset_to_free(t["coach"], "coach")
    reset_to_free(t["parent"], "parent")
    return t


# ---------- GET /api/subscription ----------

class TestGetSubscription:
    def test_coach_default_free(self, tokens):
        reset_to_free(tokens["coach"], "coach")
        r = requests.get(f"{API}/subscription", headers=hdr(tokens["coach"]))
        assert r.status_code == 200, r.text
        j = r.json()
        assert j["role"] == "coach"
        assert j["current"]["plan"] == "free"
        assert j["current"]["status"] == "active"
        assert j["current"].get("athletes_purchased") == 5
        for k in ("coach_free", "coach_pro", "parent_free", "parent_pro"):
            assert k in j["catalog"], f"catalog missing {k}"

    def test_parent_default_free(self, tokens):
        reset_to_free(tokens["parent"], "parent")
        r = requests.get(f"{API}/subscription", headers=hdr(tokens["parent"]))
        assert r.status_code == 200
        j = r.json()
        assert j["role"] == "parent"
        assert j["current"]["plan"] == "free"

    def test_requires_auth(self):
        r = requests.get(f"{API}/subscription")
        assert r.status_code in (401, 403)


# ---------- POST /api/subscription/subscribe ----------

class TestSubscribe:
    def test_coach_subscribe_pro(self, tokens):
        r = requests.post(f"{API}/subscription/subscribe",
                          json={"plan": "pro", "athletes_purchased": 60},
                          headers=hdr(tokens["coach"]))
        assert r.status_code == 200, r.text
        s = r.json()
        assert s["plan"] == "pro"
        assert s["status"] == "trialing"
        assert s["athletes_purchased"] == 60
        assert s.get("trial_ends_at")
        assert s.get("renews_at")
        # trial ~14 days out
        t_end = datetime.fromisoformat(s["trial_ends_at"].replace("Z", "+00:00"))
        delta = (t_end - datetime.now(timezone.utc)).days
        assert 12 <= delta <= 15, f"trial delta {delta}"

    def test_parent_cannot_subscribe_coach_pro(self, tokens):
        r = requests.post(f"{API}/subscription/subscribe",
                          json={"plan": "pro"}, headers=hdr(tokens["parent"]))
        assert r.status_code == 400
        assert "coach" in r.text.lower()

    def test_parent_subscribe_parent_pro(self, tokens):
        r = requests.post(f"{API}/subscription/subscribe",
                          json={"plan": "parent_pro"}, headers=hdr(tokens["parent"]))
        assert r.status_code == 200, r.text
        s = r.json()
        assert s["plan"] == "parent_pro"
        assert s["status"] == "trialing"

    def test_coach_cannot_subscribe_parent_pro(self, tokens):
        r = requests.post(f"{API}/subscription/subscribe",
                          json={"plan": "parent_pro"}, headers=hdr(tokens["coach"]))
        assert r.status_code == 400


# ---------- POST /api/subscription/change-athletes ----------

class TestChangeAthletes:
    def test_coach_pro_can_change_down(self, tokens):
        # ensure on pro w/ 60
        requests.post(f"{API}/subscription/subscribe",
                      json={"plan": "pro", "athletes_purchased": 60},
                      headers=hdr(tokens["coach"]))
        r = requests.post(f"{API}/subscription/change-athletes",
                          json={"athletes_purchased": 40}, headers=hdr(tokens["coach"]))
        assert r.status_code == 200, r.text
        s = r.json()
        assert s["athletes_purchased"] == 40
        assert s.get("last_capacity_change_at")

    def test_coach_free_cannot_change(self, tokens):
        reset_to_free(tokens["coach"], "coach")
        r = requests.post(f"{API}/subscription/change-athletes",
                          json={"athletes_purchased": 30}, headers=hdr(tokens["coach"]))
        assert r.status_code == 400
        assert "pro" in r.text.lower()

    def test_below_base_included_422(self, tokens):
        # restore pro
        requests.post(f"{API}/subscription/subscribe",
                      json={"plan": "pro", "athletes_purchased": 60},
                      headers=hdr(tokens["coach"]))
        r = requests.post(f"{API}/subscription/change-athletes",
                          json={"athletes_purchased": 10}, headers=hdr(tokens["coach"]))
        assert r.status_code == 422

    def test_parent_forbidden(self, tokens):
        r = requests.post(f"{API}/subscription/change-athletes",
                          json={"athletes_purchased": 30}, headers=hdr(tokens["parent"]))
        assert r.status_code == 403


# ---------- POST /api/subscription/cancel ----------

class TestCancel:
    def test_cancel_paid_sub(self, tokens):
        requests.post(f"{API}/subscription/subscribe",
                      json={"plan": "pro", "athletes_purchased": 60},
                      headers=hdr(tokens["coach"]))
        r = requests.post(f"{API}/subscription/cancel", headers=hdr(tokens["coach"]))
        assert r.status_code == 200, r.text
        s = r.json()
        assert s["status"] == "cancelled"
        assert s.get("cancelled_at")
        assert s.get("renews_at")  # retained

    def test_cancelled_still_visible_via_get(self, tokens):
        r = requests.get(f"{API}/subscription", headers=hdr(tokens["coach"]))
        assert r.status_code == 200
        assert r.json()["current"]["status"] == "cancelled"

    def test_cancel_free_400(self, tokens):
        reset_to_free(tokens["parent"], "parent")
        r = requests.post(f"{API}/subscription/cancel", headers=hdr(tokens["parent"]))
        assert r.status_code == 400


# ---------- Subscription redaction (owner sees, strangers don't) ----------

class TestSubscriptionRedaction:
    def test_owner_sees_subscription_via_me(self, tokens):
        # Put coach on pro
        requests.post(f"{API}/subscription/subscribe",
                      json={"plan": "pro", "athletes_purchased": 30},
                      headers=hdr(tokens["coach"]))
        m = me(tokens["coach"])
        assert "subscription" in m
        assert m["subscription"] is not None
        assert m["subscription"]["plan"] == "pro"

    def test_stranger_gets_no_subscription_field(self, tokens):
        coach_id = me(tokens["coach"])["id"]
        r = requests.get(f"{API}/users/{coach_id}", headers=hdr(tokens["athlete"]))
        assert r.status_code == 200, r.text
        j = r.json()
        assert "subscription" not in j or j.get("subscription") is None
        # Prefer strict: key stripped entirely
        assert "subscription" not in j, f"subscription leaked to stranger: {j.get('subscription')}"


# ---------- teardown reset ----------

def teardown_module(module):
    for role in ("coach", "parent"):
        try:
            tok = login(role)
            requests.post(f"{API}/subscription/cancel", headers=hdr(tok))
            requests.post(f"{API}/subscription/subscribe",
                          json={"plan": "free"}, headers=hdr(tok))
        except Exception:
            pass
