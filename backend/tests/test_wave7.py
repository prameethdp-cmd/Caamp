"""Wave 7 backend tests: socials (IG/FB/YT), maps_url gated to coach/academy, privacy exposure."""
import os
import pytest
import requests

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


def me(tok):
    r = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert r.status_code == 200, r.text
    return r.json()


def put_profile(tok, body):
    return requests.put(f"{API}/user/profile", json=body,
                        headers={"Authorization": f"Bearer {tok}"})


@pytest.fixture(scope="module")
def tokens():
    return {r: login(r) for r in CREDS}


# ---------- ProfileUpdateIn: socials ----------

class TestSocials:
    def test_auth_me_exposes_four_fields(self, tokens):
        m = me(tokens["athlete"])
        for k in ("instagram_url", "facebook_url", "youtube_url", "maps_url"):
            assert k in m, f"/api/auth/me missing {k}"

    def test_valid_instagram_saved(self, tokens):
        r = put_profile(tokens["athlete"], {"instagram_url": "https://www.instagram.com/foo"})
        assert r.status_code == 200, r.text
        assert r.json()["instagram_url"] == "https://www.instagram.com/foo"

    def test_facebook_autoprefix_https(self, tokens):
        r = put_profile(tokens["athlete"], {"facebook_url": "facebook.com/bar"})
        assert r.status_code == 200, r.text
        assert r.json()["facebook_url"].startswith("https://")
        assert "facebook.com/bar" in r.json()["facebook_url"]

    def test_youtube_youtu_be_ok(self, tokens):
        r = put_profile(tokens["athlete"], {"youtube_url": "https://youtu.be/xyz"})
        assert r.status_code == 200, r.text
        assert r.json()["youtube_url"] == "https://youtu.be/xyz"

    def test_instagram_rejects_twitter(self, tokens):
        r = put_profile(tokens["athlete"], {"instagram_url": "https://twitter.com/foo"})
        assert r.status_code == 400
        assert "instagram" in r.text.lower()

    def test_facebook_rejects_random(self, tokens):
        r = put_profile(tokens["athlete"], {"facebook_url": "https://example.com/foo"})
        assert r.status_code == 400

    def test_youtube_rejects_vimeo(self, tokens):
        r = put_profile(tokens["athlete"], {"youtube_url": "https://vimeo.com/xyz"})
        assert r.status_code == 400

    def test_empty_clears_field(self, tokens):
        # set then clear
        put_profile(tokens["athlete"], {"instagram_url": "https://instagram.com/x"})
        r = put_profile(tokens["athlete"], {"instagram_url": ""})
        assert r.status_code == 200
        assert r.json().get("instagram_url") in (None, "")

    def test_socials_persist_and_reload(self, tokens):
        put_profile(tokens["athlete"], {
            "instagram_url": "https://www.instagram.com/aiden",
            "facebook_url":  "facebook.com/aiden",
            "youtube_url":   "https://youtu.be/aidenclip",
        })
        m = me(tokens["athlete"])
        assert m["instagram_url"] == "https://www.instagram.com/aiden"
        assert m["facebook_url"].endswith("facebook.com/aiden")
        assert m["youtube_url"] == "https://youtu.be/aidenclip"

    @classmethod
    def teardown_class(cls):
        tok = login("athlete")
        put_profile(tok, {"instagram_url": "", "facebook_url": "", "youtube_url": ""})


# ---------- maps_url gate ----------

class TestMapsUrl:
    def test_athlete_cannot_set_maps(self, tokens):
        r = put_profile(tokens["athlete"], {"maps_url": "https://maps.app.goo.gl/foo"})
        assert r.status_code == 403, r.text
        assert "coach" in r.text.lower() or "academy" in r.text.lower()

    def test_parent_cannot_set_maps(self, tokens):
        r = put_profile(tokens["parent"], {"maps_url": "https://maps.app.goo.gl/foo"})
        assert r.status_code == 403

    def test_coach_can_set_maps_short_link(self, tokens):
        r = put_profile(tokens["coach"], {"maps_url": "https://maps.app.goo.gl/testCoach"})
        assert r.status_code == 200, r.text
        assert r.json()["maps_url"] == "https://maps.app.goo.gl/testCoach"

    def test_academy_can_set_maps_google_place(self, tokens):
        url = "https://google.com/maps/place/Central+Park/@40.7,-73.9,15z"
        r = put_profile(tokens["academy"], {"maps_url": url})
        assert r.status_code == 200, r.text
        assert r.json()["maps_url"] == url

    def test_coach_rejects_non_google_maps(self, tokens):
        r = put_profile(tokens["coach"], {"maps_url": "https://apple.com/maps/foo"})
        assert r.status_code == 400

    def test_coach_rejects_google_root_no_maps_path(self, tokens):
        r = put_profile(tokens["coach"], {"maps_url": "https://google.com/search?q=abc"})
        assert r.status_code == 400

    def test_coach_can_clear_maps(self, tokens):
        put_profile(tokens["coach"], {"maps_url": "https://maps.app.goo.gl/x"})
        r = put_profile(tokens["coach"], {"maps_url": ""})
        assert r.status_code == 200
        assert r.json().get("maps_url") in (None, "")

    def test_athlete_maps_always_null_publicly(self, tokens):
        # athlete has no maps_url at all
        athlete_id = me(tokens["athlete"])["id"]
        r = requests.get(f"{API}/users/{athlete_id}",
                         headers={"Authorization": f"Bearer {tokens['coach']}"})
        assert r.status_code == 200
        assert r.json().get("maps_url") in (None, "")

    def test_coach_maps_visible_to_others(self, tokens):
        put_profile(tokens["coach"], {"maps_url": "https://maps.app.goo.gl/pubTest"})
        coach_id = me(tokens["coach"])["id"]
        r = requests.get(f"{API}/users/{coach_id}",
                         headers={"Authorization": f"Bearer {tokens['athlete']}"})
        assert r.status_code == 200, r.text
        assert r.json().get("maps_url") == "https://maps.app.goo.gl/pubTest"


# ---------- Privacy interaction ----------

class TestPrivacyHidesSocials:
    def test_private_stranger_no_socials(self, tokens):
        # academy sets IG then flips private; parent (stranger) should NOT see socials
        put_profile(tokens["academy"], {
            "instagram_url": "https://instagram.com/acad",
            "is_private": True,
        })
        acad_id = me(tokens["academy"])["id"]
        r = requests.get(f"{API}/users/{acad_id}",
                         headers={"Authorization": f"Bearer {tokens['parent']}"})
        assert r.status_code == 200
        body = r.json()
        assert body.get("is_private") is True
        # skeleton: socials/maps not present or None
        assert not body.get("instagram_url")
        assert not body.get("facebook_url")
        assert not body.get("youtube_url")
        assert not body.get("maps_url")

    @classmethod
    def teardown_class(cls):
        tok = login("academy")
        put_profile(tok, {"is_private": False, "instagram_url": ""})
