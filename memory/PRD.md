# CAAMP — PWA Sports Team OS

## Wave 2 delivered (this iteration — all 7 items requested)
- **Real Emergent Google OAuth** — `POST /api/auth/emergent-session` verifies Emergent session-id and issues our JWT; frontend `/auth/callback` route consumes the session_id fragment. Login/Register buttons now redirect to `https://auth.emergentagent.com/?redirect=…/auth/callback` (no window.prompt).
- **Web Push (VAPID)** — key pair generated, subject `mailto:push@caamp.app`. Endpoints: `GET /api/push/public-key`, `POST /api/push/subscribe`, `POST /api/push/unsubscribe`, `POST /api/push/test`, `GET|POST /api/notifications/prefs`. Frontend `SettingsTile` with permission-aware toggle + 4 pref checkboxes + test-send button.
- **Tournaments + 8 scoring templates** — `single_score`, `sets`, `time_lower`, `distance_higher`, `laps`, `points`, `wickets_runs`, `goals_pens`. `POST /api/tournaments`, `join`, `/results`, host-only result entry, join-code invite. Frontend `TournamentsTile` with create form + join-by-code + list view.
- **Deterministic Leaderboard** — `GET /api/leaderboard?scope=national|state|city|team&sport=…&age_band=u12|u16|u18|adult`. Points 10/7/5/3 for top-4, 1 for 5–10th. Minor names display as first + last-initial for non-coaches. Frontend `LeaderboardTile` with scope pills + sport/age selectors and podium styling.
- **Insights & Reports (CSV + PDF)** — `GET /api/insights/team/{id}` summary + `export.csv` + `export.pdf` (reportlab-rendered branded PDF with per-athlete table). Frontend `InsightsTile` with 4 stat cards + CSV/PDF download buttons.
- **Assistant Coach / My Academies / Practice Matches tiles** — three new fully-functional pages. Coach code = last 6 chars of MongoDB id; academies searchable + join-by-code + owner approval; practice matches with per-match live score editing.
- **Adult-signed-athlete parent link approval UI** — AthleteDashboard shows a `athlete-parent-requests` block when `GET /api/parent/pending-child-requests` returns any, with approve/decline buttons wired to `POST /api/athlete/approve-parent`.

### Verification
- Backend: 19/19 Wave 2 pytest pass (`/app/backend/tests/test_wave2.py`) + prior 42/42 still green
- Frontend: all 12 coach tiles navigate to real pages (no more "SOON" pills); every new page renders correct data-testids
- Real E2E flows tested: tournament create → shows join code, assistant code stable, leaderboard filters, insights CSV/PDF endpoints return proper media types.

## Deferred (v1.3 next up)
- Real Paddle checkout (waiting for vendor ID + client token)
- Server-driven push broadcasts (practice reminder scheduler, tournament T-30/T-5/T-0)
- Tournament result-entry UI (backend is ready, need per-template score-entry form)
- Follows, RSVP, athlete tournament history verification workflow
- Referral program (coach share sheet + 10% credit ledger)

## Test credentials
- Coach: admin@caamp.app / Admin123!
- Athlete: athlete@caamp.app / Athlete123!
- Parent: parent@caamp.app / Parent123!
- Academy: academy@caamp.app / Academy123!
