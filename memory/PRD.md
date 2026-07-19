# CAAMP — Wave 6 shipped (Feb 2026)

## What just shipped (Wave 6.1 — Email re-verification)
- `PUT /api/user/profile` no longer changes email inline. Any new email is stashed in `pending_email` + `pending_email_code` (6-digit) + `pending_email_expires_at` (+15 min TTL). Response contains `email_change_pending: {pending_email, code, expires_at, demo_mode:true}` so the UI can display it.
- New endpoints: `POST /api/user/email-change/request` (issue a fresh code), `POST /api/user/email-change/verify` (swap email atomically after collision recheck), `POST /api/user/email-change/cancel` (clear pending).
- `public_user()` now exposes `pending_email` so the verify banner survives page reload.
- UI: `UserProfile.jsx` edit form email field carries a hint. When user saves a changed email, an orange "Verify new email" banner (`data-testid=email-verify-banner`) appears above the hero with the 6-digit code inline (demo mode), a masked 6-char OTP input, Verify / Resend / Cancel actions. Successful verify swaps `profile.email` and refreshes auth context.
- **Behaviour verified via API** — request → wrong code (400) → correct code swaps email → cancel path → expired code returns 400 and auto-clears pending state. Frontend smoke-screenshot confirms banner + demo code render.

## What just shipped (Wave 6)
- **Full user profile pages** for every role at `/app/profile` (self, editable) and `/app/u/:userId` (anyone).
  - Cover photo + avatar upload (base64 in Mongo, capped 2.5MB / 1.8MB).
  - Editable fields: name, email, DOB, blood group, city, state, bio (500 char), phone.
  - Role-specific extras: coach → teams coached + tournaments hosted; academy_owner → academies; parent → linked children (deep-link to child profile).
  - Athlete view has follow / unfollow (any authenticated user), followers & following counts, upcoming practice sessions + tournaments, and full history (self-logged + coach-recorded results).
- **Privacy model** — master `is_private` toggle plus 8 per-field visibility switches (`bio, dob, blood_group, city_state, contact, followers, schedule, history`). Private profiles show only avatar + name + role to strangers. Coach-of-athlete bypasses privacy (`_viewer_is_coach:true`). `GET /users/{id}/schedule` returns 403 for private strangers.
- **Global user search FAB** (`GlobalSearchFAB.jsx`) fixed bottom-center on every `/app/**` route: role filter chips (Everyone / Athletes / Coaches / Parents / Academies), min-2-char debounced query, private users still surface with a lock icon, tapping a private result opens an in-modal locked notice rather than navigating.
- **Leaderboard deep-links** — every leaderboard row is now clickable; pre-flights `/users/{id}` and either navigates to the athlete's profile or shows a Sonner toast "has set their profile to private".
- **AppHeader user chip** → deep-links to `/app/profile` with avatar preview.
- **Follow generalisation** — `POST/DELETE /api/follows` now accept any authenticated user (coach, parent, academy) as follower — not just athletes.
- **Security hardening** — search regex now `re.escape()`d (ReDoS safe), malformed `athlete_id` on follow returns 404 not 500.

Backend `28/28` Wave-6 pytest pass (sequential), Frontend Playwright `F1-F6` fully green, regression across Wave 4/5 features green.

## Deferred / carried over
- **Router split of `server.py`** (P1) — now 2,918 lines. Carry-over across three waves. Blocking action item for next wave.
- **Real Paddle checkout** replacing the UI placeholder (P2).

## Follow-ups flagged by testing agent (non-blocking)
- LOW — `_coach_of_athlete` and `/users/{id}/schedule` have N+1 queries; batch with `$in` when scale grows.
- LOW — Consider `visibility.avatar/cover` flags so private users can hide cover too.
- LOW — `GlobalSearchFAB` should use `AbortController` on axios to guarantee in-order responses.
- LOW — `UserProfile.jsx` is 579 lines with many sub-cards inline; split per component once we do the router pass.
- LOW — Search minor-name masking assumes a space in the name; single-word minor names leak first name. Edge case.
- LOW — `test_wave6.py` shares state between `TestUserProfile` and `TestSchedule` — run with `-n 0` for deterministic behaviour or give each test class its own throwaway athlete.

## Test credentials (unchanged, in /app/memory/test_credentials.md)
- Coach: admin@caamp.app / Admin123!
- Athlete: athlete@caamp.app / Athlete123!
- Extra athletes (Athlete123!): aiden.demo, maya.demo, leo.demo, sofia.demo, noah.demo, emma.demo @caamp.app
- Parent: parent@caamp.app / Parent123!
- Academy: academy@caamp.app / Academy123!

## Architecture snapshot
- Backend (`/app/backend/server.py`, 2,918 lines) — FastAPI + Motor + APScheduler + PyWebPush, lifespan-managed.
- Frontend — React + Tailwind + Shadcn UI, PWA (service worker, VAPID push), routes under `/pages/{marketing,auth,app}`. New: `UserProfile.jsx`, `GlobalSearchFAB.jsx`.
- Mongo collections (added this wave): `follows` was already present; user docs now carry `bio`, `phone`, `photo_url`, `cover_url`, `is_private`, `visibility`.

## Roadmap
- **P1** — `server.py` router split (auth/profile, users, teams, tournaments+scoring, leaderboard, verify, community, push). Blocking future maintenance.
- **P1** — Email change should require re-verification before mutating (currently silent).
- **P1** — `AbortController` on search + batch aggregation for leaderboard/schedule endpoints.
- **P2** — Real Paddle checkout replacing UI placeholder.
- **P2** — Insights CSV/PDF export audit; per-team messaging channel.
- **P3** — Native install prompts, offline attendance capture, custom scoring templates UI, `visibility.cover/avatar` flags.
