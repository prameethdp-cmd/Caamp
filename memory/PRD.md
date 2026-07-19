# CAAMP — Wave 5 shipped (Feb 2026)

## Shipped this iteration (Wave 5)
- **Homepage CTA → "Try Demo"** — secondary hero button on `/` now says "Try Demo" and deep-links to `/login` where the DemoBanner surfaces the four demo accounts.
- **COPPA / GDPR-K notice on `/register`** — mandatory legal notice ("Age verification & parental consent for minors via a proven third-party service (COPPA / GDPR-K) will be integrated when the app is taken live") shown under the create-account button.
- **Profile view + edit** — new "Personal details" section in Settings (`/app/settings`) with editable name / email / DOB / blood group / city / state. Backed by `PUT /api/user/profile` with server-side validation (blood-group whitelist, email uniqueness, DOB parse). `public_user()` now returns `blood_group`, `city`, `state`.
- **Sport-specific Leaderboard stats** — `GET /api/leaderboard` now returns `stat_columns`, `matches_played`, `matches_won` plus sport-specific totals. Cricket → Runs / Wickets; Football → Goals / Assists; Basketball → Points; other sports → generic Score. Ordering is now matches_won → points → matches_played. Frontend renders per-sport columns and mobile-friendly inline stats.
- **Sport-specific Tournament UX** — Record button label per card is sport-aware ("Record runs / wickets", "Record goals", "Record points"…). `ScoreEntryModal` shows a sport-specific headline and human field labels (Runs scored, Wickets taken, Overs bowled; Goals (regulation)/(penalties)/Assists; etc.). `goals_pens` template now includes an `assists` field.
- **Demo data enrichment** — seed now creates three sport-specific tournaments with recorded results: *City Cricket Shield*, *Winter Football League*, *Metro Basketball Classic*. Seed early-exit was removed; every step is individually idempotent so the new data back-fills existing databases without duplicating anything (verified across two restarts).

Backend `13/13` Wave 5 pytest pass; frontend E2E `100%` on P0-1..P0-5 plus full regression pass (all 13 coach tiles, athlete + parent flows, auth untouched).

## Deferred / carried over
- **Split `server.py` into per-domain routers** (P1) — now 2,632 lines. Router split (auth/profile, tournaments+scoring, leaderboard, verify, community, push) is due next wave; needs a shared `deps.py` first.
- **Real Paddle checkout** replacing the UI placeholder (P2).

## Follow-ups flagged by testing agent (non-blocking)
- P1 — Email change should require re-verification (currently silent), or set an `email_change_pending` flag.
- P2 — Leaderboard aggregation is N+1 across `users.find_one`; batch via `$in` when scale grows.
- P2 — Add `Field(max_length=80)` to city/state/name on `ProfileUpdateIn` (DoS hygiene).
- P2 — `LeaderboardTile` header should always emit `lb-col-b` (even for single-stat sports) for consistent testability.
- P2 — CoachDashboard team switcher still has `<span>` inside `<option>` (hydration warning, cosmetic).
- P3 — `ScoreEntryModal` loads roster with an O(teams) request fan-out per open; add a bulk `/api/coach/roster` when useful.

## Test credentials (unchanged)
- Coach: admin@caamp.app / Admin123!
- Athlete: athlete@caamp.app / Athlete123!
- Parent: parent@caamp.app / Parent123!
- Academy: academy@caamp.app / Academy123!
- Extra demo athletes (Athlete123!): aiden.demo, maya.demo, leo.demo, sofia.demo, noah.demo, emma.demo @caamp.app

## Architecture snapshot
- Backend (`/app/backend/server.py`, 2,632 lines) — FastAPI + Motor + APScheduler + PyWebPush, lifespan-managed.
- Frontend (`/app/frontend/src/`) — React + Tailwind + Shadcn UI, PWA (service worker, VAPID push), routes under `/pages/{marketing,auth,app}`.
- Emergent Google OAuth wired via Universal Key.
- MongoDB collections: users, teams, team_members, sessions, attendance, tasks, fees, tournaments, tournament_participants, tournament_results, academies, parent_child, notifications_prefs, push_subscriptions, tournament_history (verify queue).

## Product roadmap
- P1: `server.py` router split, email re-verification, leaderboard batch aggregation.
- P2: Real Paddle checkout, Insights CSV/PDF exports (audit), messaging channel per team, richer roster editor.
- P3: Native install prompts, offline attendance capture, per-team custom scoring templates in UI.
