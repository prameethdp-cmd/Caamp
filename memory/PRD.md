# CAAMP — Wave 3 Delivered

## Shipped this iteration
- **Server-driven push scheduler (APScheduler)** — job scans every 5 min, sends practice reminders (~T-60), tournament alerts (~T-30) to every subscribed device of coaches, team members and tournament participants. Auto-prunes 404/410 subscriptions.
- **Per-template tournament score entry** — new `ScoreEntryModal` renders template-specific fields (score / sets / time / distance / laps / points / runs+wickets+overs / goals+penalties). Coach opens it from a Record score button on each tournament card; results POST live and refresh the recorded-so-far list. Leaderboard picks them up on next fetch.
- **Referral program** — `/api/referral/summary` returns each coach's stable 8-char code + link + referred count + credit balance. `POST /api/referral/track` records the invite. CoachDashboard shows `ReferralCard` with Copy link + Web Share (falls back to copy).
- **Follows / RSVP / verified tournament history** — full athlete-side flow: search athletes, follow/unfollow chips; RSVP Going/Maybe/No for upcoming sessions; add own past tournaments with certificate upload (2 MB, image/PDF), marked "Pending verify" until a coach verifies.
- **Demo-friendly onboarding** — shared `DemoBanner` component on Login and Register with 4 clickable role cards (coach/athlete/parent/academy) that auto-fill credentials on click. Register page also tells testers how to walk the minor + parental consent flow.
- **Pre-seeded demo data** — on backend startup: 'Sunset Rovers U16' team with 7 athletes (joining code DEMO01), past session with attendance marks, upcoming session, a task, per-athlete fees, an academy ('Sunset Sports Academy'), a hosted tournament ('Spring Cup 2026'), plus an approved demo parent–athlete link.
- **Homepage chip** — "Progressive Web App · Global" → "Beta / Demo Version · Live version coming soon" (with terracotta accent dot).
- **Pricing page** — added a "final subscription build phase" beta notice above the plan cards.
- **Server-side cert size cap** — Pydantic `max_length=3,000,000` on `certificate_data_url` (~2 MB base64) prevents oversized uploads.

## Deferred (Wave 4)
- Split `server.py` into per-domain routers (still ~2,350 lines).
- Coach-side tournament history verification UI (backend `verified` flag exists).
- Real Paddle checkout when vendor keys are provided.
- Split AthleteDashboard.jsx into `<UpcomingRSVPCard>`, `<FollowsCard>`, `<TournamentHistoryCard>` for maintainability.
- Index referral codes on user document (currently O(n) scan on track).
- Migrate `@app.on_event` → FastAPI `lifespan` context manager.

## Test credentials (repeatable, share freely)
- Coach: admin@caamp.app / Admin123!
- Athlete: athlete@caamp.app / Athlete123!
- Parent: parent@caamp.app / Parent123!
- Academy: academy@caamp.app / Academy123!
- Extra demo athletes (all Athlete123!): aiden.demo, maya.demo, leo.demo, sofia.demo, noah.demo, emma.demo @caamp.app
