# CAAMP — Wave 4 partial

## Shipped this iteration
- **FastAPI lifespan migration** — `@app.on_event` (deprecated) fully replaced by `@asynccontextmanager` lifespan. Backend logs are now clean of deprecation warnings; scheduler + Mongo indexes are all initialised in the same lifespan block; shutdown cleanly closes the Motor client.
- **Indexed referral codes** — `ref_code` field is now persisted on each coach's user document with a Mongo index. `GET /api/referral/summary` backfills the code on first read; `POST /api/referral/track` uses an O(1) indexed `find_one({ref_code, role:'coach'})`. A one-shot backfill path handles legacy coaches created before the index existed.
- **Coach-side tournament history verification** — new endpoints `GET /api/coach/history/pending` + `PATCH /api/coach/history/{id}` (approve or decline). Cross-coach 403 enforced. Frontend adds a **new tile** `Verify History` on the CoachDashboard and a full `/app/coach/verify-history` page with per-row approve/decline plus a certificate-preview modal (supports base64 image + PDF data URLs).
- **AthleteDashboard extracted** — the previously 410-line dashboard is now 288 lines. Three focused subcomponents live at `/app/frontend/src/pages/app/athlete/{UpcomingRSVPCard,FollowsCard,TournamentHistoryCard}.jsx`. Zero behavioural change.

Backend `7/7` Wave 4 pytest pass, frontend end-to-end 100% pass, all prior waves regression-clean.

## Explicitly deferred to Wave 5
- **`server.py` split into per-domain routers** — server.py is now **2,449 lines** across 12 domains (auth, teams, sessions, attendance, tasks, fees, tournaments, leaderboard, insights, community, push, pricing). A clean split needs a dedicated iteration with room to migrate shared dependencies (`db`, `get_current_user`, `require_role`, `VAPID_*`, `_send_push_to_user`, `hash_password`, `PRO_PRICING`) into a `deps.py` module first, then extract each router file. I intentionally skipped it here to keep the other 4 items well-tested rather than shipping a half-finished refactor.

## Known follow-ups (from tester feedback, all non-blocking)
- `coach_history_pending()` does N+1 lookups (teams → members → users.find_one per athlete). Acceptable at demo scale; convert to a single `$in` aggregation once teams grow.
- `referral/track` backfill path scans legacy coaches once. One-shot only; not repeated after ref_code is written.

## Test credentials (all repeatable)
- Coach: admin@caamp.app / Admin123!
- Athlete: athlete@caamp.app / Athlete123!
- Parent: parent@caamp.app / Parent123!
- Academy: academy@caamp.app / Academy123!
- Extra demo athletes (Athlete123!): aiden.demo, maya.demo, leo.demo, sofia.demo, noah.demo, emma.demo @caamp.app
