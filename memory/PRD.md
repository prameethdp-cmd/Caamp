# CAAMP — PWA Sports Team OS

## Problem Statement (verbatim)
A PWA (CAAMP) for sports teams — worldwide. Serves four roles: coaches, athletes, parents, and academy owners. Coaches manage teams, attendance, tasks, fees, tournaments, leaderboards, academies, assistants, insights. Athletes track attendance, tasks, streaks, follow other athletes, view leaderboards. Parents connect to child, view progress, message coach (paid). Academy owners manage coaches. Subscriptions (Stripe scaffolded), country-aware pricing, referral program, push notifications, walkthrough, first-time guide, and marketing website (Home/Features/Pricing/Privacy).

## v1 Scope (Delivered)
- Marketing site (Home, Features by role with jump-to-index, Pricing country-aware, Privacy Policy)
- PWA shell (manifest.json, service worker, install prompt, icons, robots.txt, sitemap.xml)
- Auth: JWT email/password + Google sign-in stub
- Roles: coach, athlete, parent, academy_owner (all can register/login)
- Coach dashboard with 12-tile grid (5 fully functional, 7 scaffolded "SOON")
- Coach tiles built end-to-end:
  - Teams (create, list, joining code, regenerate code, copy)
  - Roster (photo/name/attendance%)
  - Attendance (schedule sessions, mark present/late/absent/excused single or batch, session lock until start time)
  - Tasks (create, assign multiple, mark done, feedback)
  - Fees (create, list, mark paid, currency selectable, period)
- Athlete dashboard (attendance %, streak, best streak, teams count, join by code)
- Parent/Academy placeholder dashboards (accounts reserved for v2)
- Pricing engine (US, EU, 20+ countries with cost-of-living adjustment)
- Neo-brutalist sunlight-readable UI (2px black borders, hard 4px drop shadows, high contrast)
- Editorial dark marketing theme

## Deferred (Phase 2)
- Assistant coach flows
- Academies (search/join/approve)
- Practice matches & tournaments (8 scoring templates)
- Leaderboard (Team/City/State/National with age/sport filters)
- Insights & reports (CSV/PDF)
- Real Stripe integration (currently UI + endpoint placeholders)
- Real web push (VAPID keys, subscriptions)
- Parent connect flow (approve request) + paid restrictions
- Athlete follows, tournament pinning, notifications
- Age-verification & parental consent service integration
- First-time walkthrough overlay & Settings > Guide

## Test Credentials
- Coach: admin@caamp.app / Admin123!
- Athlete: athlete@caamp.app / Athlete123!
- Parent: parent@caamp.app / Parent123!
- Academy: academy@caamp.app / Academy123!
