# CAAMP — PWA Sports Team OS

## v1 delivered (initial)
Marketing site (Home/Features/Pricing/Privacy), PWA shell, JWT+Google-stub auth, coach dashboard with 12 tiles (5 functional: Teams/Roster/Attendance/Tasks/Fees, 7 SOON), athlete dashboard.

## v1.1 Wave 1 delivered (this iteration)
- **Theme overhaul** — new calm palette (cream `#F4F0E6` background, calm teal `#2E7D6B` brand, warm terracotta `#E58A4C` accent, deep slate ink), soft borders `#E1D9C6`, rounded 16-24px corners, softer elevations. All previous "brutal" black borders + hard drops swapped globally.
- **Marketing copy rewritten** — removed condescending "actually afford" phrasing; conversion-oriented rewrite across Home, Pricing, Features and Privacy.
- **Paddle-scaffolded pricing** — real country-aware prices for 13 countries (US, GB, DE, FR, IN, CA, AU, SG, AE, JP, BR, MX, ZA). Athlete counter (+/- buttons, number input, range slider) with **live subtotal math**. 14-day trial (was 45).
- **Terms & Conditions page** at `/terms` — global draft with clear plain-language sections and a launch-time legal-review disclaimer.
- **Privacy Policy rewritten** — no third-party age-verification/consent service; describes in-app parental sign-up for minors.
- **Mandatory-parent flow for minors** — athlete registration now takes a DOB. If the athlete is under the country's digital-consent age (13 US/UK/CA, 15 FR/AU, 16 DE/JP, 18 IN/SG/AE/BR/ZA/MX, etc.), the same form requires a parent account (name/email/password), and the parent–child link is created + auto-approved server-side.
- **Parent connect endpoints** — `/parent/request-connection`, `/parent/pending-child-requests`, `/athlete/approve-parent`, `/parent/children` — for adult-signed athletes to accept parent link requests later.

## v1.1 Wave 2 (deferred, next iteration)
- Real Emergent Google OAuth popup (playbook ready)
- Real Web Push (VAPID keys, /api/push/subscribe, notification-prefs UI, sub email push@caamp.app)
- Real Paddle checkout (waiting for vendor ID + client token)
- Tournaments + 8 sport-specific scoring templates
- Deterministic Leaderboard (Team → City → State → National, age & sport filters, minor privacy)
- Insights & Reports (CSV + PDF weekly/monthly)
- Assistant Coach / My Academies / Practice Matches tiles
- Coach & academy approval loop for adult-signed athletes

## Test credentials
- Coach: admin@caamp.app / Admin123!
- Athlete: athlete@caamp.app / Athlete123!
- Parent: parent@caamp.app / Parent123!
- Academy: academy@caamp.app / Academy123!
