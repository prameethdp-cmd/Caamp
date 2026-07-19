import { Link } from "react-router-dom";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";
import useSEO from "@/hooks/useSEO";
import {
  ClipboardList,
  Trophy,
  Users,
  Baby,
  School,
  ArrowRight,
  Zap,
  Bell,
  Globe2,
  ShieldCheck,
  LineChart,
  Search,
  MapPin,
  Moon,
  CalendarClock,
  MessageSquare,
  Instagram,
  Lock,
  Award,
  Volleyball,
  Dumbbell,
} from "lucide-react";

const HERO_IMG =
  "https://images.unsplash.com/photo-1546717003-caee5f93a9db?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxNzV8MHwxfHNlYXJjaHwyfHxjb2FjaCUyMHNwb3J0cyUyMGZpZWxkfGVufDB8fHx8MTc4MzAwODMyOHww&ixlib=rb-4.1.0&q=85";
const ATHLETE_IMG =
  "https://images.unsplash.com/photo-1526676317768-d9b14f15615a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NDh8MHwxfHNlYXJjaHwxfHxhdGhsZXRlJTIwdHJhaW5pbmclMjBzcHJpbnRpbmd8ZW58MHx8fHwxNzgyNzEwNDU1fDA&ixlib=rb-4.1.0&q=85";
const STADIUM_IMG = "https://images.pexels.com/photos/14658685/pexels-photo-14658685.jpeg";

const roles = [
  {
    key: "coach",
    icon: ClipboardList,
    title: "Coaches",
    tagline: "Run teams, attendance, tasks, fees and tournaments — from one dashboard.",
    bullets: ["12-tile command center", "Attendance in a single tap", "Tournament scoring built in"],
  },
  {
    key: "athlete",
    icon: Trophy,
    title: "Athletes",
    tagline: "Free forever. Track streaks, tasks, tournaments and climb national leaderboards.",
    bullets: ["Follow other athletes", "RSVP to practice", "Verified tournament history"],
  },
  {
    key: "parent",
    icon: Baby,
    title: "Parents",
    tagline: "Stay in the loop on everything the coach tracks for your child.",
    bullets: ["Attendance & progress", "Message the coach directly", "Real-time notifications"],
  },
  {
    key: "academy",
    icon: School,
    title: "Academies",
    tagline: "Oversee every coach, team and athlete under one roof.",
    bullets: ["Approve coaches", "Combined PDF reports", "Public academy page"],
  },
];

const features = [
  { icon: Zap, title: "One-tap attendance", body: "Mark 20 athletes present in a single sweep, or one at a time. Sync across devices instantly." },
  { icon: Trophy, title: "Sport-specific tournaments", body: "Score cricket by runs & wickets, football by goals & assists, basketball by points — with sport-aware modals and demo data seeded per sport." },
  { icon: LineChart, title: "Leaderboards Team → National", body: "Filter by sport, age band and location. Rank by matches won, real sport stats and CAAMP points." },
  { icon: Users, title: "Assistant coaches", body: "Delegate whole teams or individual athletes — visibility flows back to you with a verify-history queue." },
  { icon: Bell, title: "Push notifications with VAPID", body: "Follow athletes and get pinned reminders 30, 5 and 0 minutes before start. Per-channel toggles (practice, tasks, tournaments, fees)." },
  { icon: Globe2, title: "Local pricing in 13 countries", body: "Prices set in your currency, with VAT / GST handled by Paddle at checkout. USD, GBP, EUR, INR, AUD, CAD, SGD, AED, JPY, BRL, MXN, ZAR, NZD." },
  { icon: ShieldCheck, title: "Safe for young athletes", body: "In-app parental approval keeps minors protected. COPPA / GDPR-K third-party verification wires in at go-live." },
  { icon: Search, title: "Global user search", body: "Bottom-center search FAB from any dashboard: find coaches, athletes, parents or academies by name, city or email. Filter by role." },
  { icon: MapPin, title: "Get-directions link", body: "Coaches and academies attach a Google Maps link. Any user — parent, athlete, visiting coach — taps to navigate." },
  { icon: Instagram, title: "Instagram, Facebook & YouTube", body: "Only these three networks on every profile — validated server-side, ready for share-back campaigns." },
  { icon: Moon, title: "Day & night mode", body: "Persistent light/dark theme across the entire app. Respects your system preference on first load — no flash on refresh." },
  { icon: Lock, title: "Privacy on every profile", body: "Master public/private toggle plus 8 per-field switches (bio, DOB, blood group, city, followers, schedule, history, contact)." },
  { icon: CalendarClock, title: "Practice + tournament calendar", body: "Every athlete profile shows upcoming sessions, RSVP status and a full verified history side by side." },
  { icon: MessageSquare, title: "Fees, tasks & coach messages", body: "Assign fees with due dates, send tasks with photo feedback, and message parents when attendance dips." },
  { icon: Award, title: "Verify history + referral tracking", body: "Coach-signed match results plus indexed referral codes so growth is measurable from day one." },
];

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const SPORTS = [
  {
    name: "Cricket",
    icon: Volleyball,
    stats: "Runs · Wickets · Overs · Duckworth-Lewis-ready",
    features: [
      "Batting & bowling stat lines per innings",
      "Per-athlete strike rate & economy over time",
      "Multi-format templates (T20 / ODI / Test)",
    ],
  },
  {
    name: "Football / Soccer",
    icon: Trophy,
    stats: "Goals (regulation) · Penalty shootouts · Assists · Yellow / Red cards",
    features: [
      "Match reports with goal + assist attribution",
      "League table with goal difference tie-breaker",
      "Youth position tagging (LW / ST / CB / GK …)",
    ],
  },
  {
    name: "Basketball",
    icon: Trophy,
    stats: "Points · Rebounds · Assists · Steals · Blocks",
    features: [
      "Per-quarter scoring + shot chart notes",
      "Bench rotation reminders",
      "Season leaderboards by MPG / PPG / EFF",
    ],
  },
  {
    name: "Athletics (Track & Field)",
    icon: Award,
    stats: "Time · Distance · Laps · Personal best flag",
    features: [
      "Sprint / distance / field event splits",
      "PB alerts with historical comparison",
      "Meet-day roster & lane assignments",
    ],
  },
  {
    name: "Swimming",
    icon: Award,
    stats: "Finish time · Stroke · Lap splits",
    features: [
      "Freestyle / backstroke / breaststroke / butterfly",
      "Relay leg tracking",
      "Age-band national qualifying standards",
    ],
  },
  {
    name: "Tennis",
    icon: Dumbbell,
    stats: "Sets won / lost · Aces · Break points",
    features: [
      "Best-of-3 / best-of-5 templates",
      "Head-to-head history within academy",
      "Court booking hooks",
    ],
  },
  {
    name: "Badminton",
    icon: Dumbbell,
    stats: "Sets won / lost · Rally length · Smashes",
    features: [
      "Singles / doubles templates",
      "Draw builder for club tournaments",
    ],
  },
  {
    name: "Hockey (Field & Ice)",
    icon: Trophy,
    stats: "Goals · Assists · Short-corner conversions",
    features: [
      "Card discipline tracking",
      "Sub rotation reminders",
      "Team-attack heatmap notes",
    ],
  },
  {
    name: "Volleyball",
    icon: Volleyball,
    stats: "Match score · Aces · Digs · Blocks",
    features: [
      "6-position rotation logging",
      "Set-by-set scoring template",
    ],
  },
  {
    name: "Rugby",
    icon: Trophy,
    stats: "Tries · Conversions · Penalty kicks",
    features: [
      "Front / back-row position tracking",
      "Card / injury log",
    ],
  },
];

export default function Home() {
  useSEO({
    title: "CAAMP — Sports Team OS for coaches, athletes, parents & academies",
    description: "CAAMP is an installable PWA for cricket, football, basketball, athletics, swimming, tennis, badminton, hockey, volleyball & rugby teams. One-tap attendance, sport-specific tournament scoring, national leaderboards, push notifications and parental consent for minors — free for athletes, forever.",
    keywords: "sports team app, coach app, cricket scoring app, football team management, basketball leaderboard, sports academy software, sports team OS, PWA sports, tournament scoring, athlete attendance, sports parent app, sports coach dashboard, sports team management PWA, sports app for coaches",
    path: "/",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "name": "CAAMP",
      "operatingSystem": "Web, iOS, Android (PWA)",
      "applicationCategory": "SportsApplication",
      "offers": [
        { "@type": "Offer", "name": "Athlete", "price": "0", "priceCurrency": "USD" },
        { "@type": "Offer", "name": "Coach Free", "price": "0", "priceCurrency": "USD" },
        { "@type": "Offer", "name": "Coach Pro", "price": "49.99", "priceCurrency": "USD" },
        { "@type": "Offer", "name": "Parent Pro", "price": "4.99", "priceCurrency": "USD" },
      ],
      "description": "Sports team management PWA for coaches, athletes, parents and academies with sport-specific scoring for cricket, football, basketball, tennis, athletics, swimming and more.",
    },
  });

  return (
    <div className="min-h-screen bg-[#F4F0E6] text-[#1A2530]">
      <MarketingNav />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-[#E1D9C6]">
        <div className="grain absolute inset-0">
          <img src={HERO_IMG} alt="Aerial view of a green sports field" className="h-full w-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#F4F0E6]/70 via-[#F4F0E6]/85 to-[#F4F0E6]" />
        </div>
        <div className="container-app relative py-20 md:py-32">
          <div className="max-w-4xl">
            <div className="chip mb-6">
              <span className="h-2 w-2 rounded-full bg-[#E58A4C]" /> Beta / Demo Version · Live version coming soon
            </div>
            <h1 className="font-display text-6xl leading-[0.95] tracking-tight sm:text-7xl lg:text-[112px]">
              The sports team OS<br />
              built for the field.
            </h1>
            <p className="mt-8 max-w-2xl font-body text-lg text-[#4B5866] sm:text-xl">
              CAAMP brings coaches, athletes, parents and academies into a single, installable app.
              Track attendance, tasks and fees, run tournaments, and see how you rank — from your team
              all the way to national leaderboards.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/register" className="btn-primary" data-testid="hero-cta-primary">
                Start free — 14-day Pro trial <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn-outline" data-testid="hero-cta-secondary">
                Try Demo
              </Link>
            </div>
            <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { k: "14-day", v: "Pro trial, no card" },
                { k: "0", v: "Athletes ever pay" },
                { k: "12", v: "Tiles in your dashboard" },
                { k: "4", v: "Roles in one app" },
              ].map((s) => (
                <div key={s.v} className="rounded-2xl border border-[#E1D9C6] bg-white/70 p-4">
                  <p className="font-display text-3xl text-[#2E7D6B]">{s.k}</p>
                  <p className="mt-1 font-body text-xs uppercase tracking-widest text-[#4B5866]">{s.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <section className="overflow-hidden border-y border-[#E1D9C6] bg-[#2E7D6B] py-4 text-white">
        <div className="flex w-max animate-marquee whitespace-nowrap font-display text-3xl tracking-tight">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center">
              {["Attendance", "Tasks", "Fees", "Roster", "Tournaments", "Leaderboards", "Academies", "Parents"].map(
                (t) => (
                  <span key={t + i} className="mx-8 inline-flex items-center gap-8">
                    {t} <span className="text-[#E58A4C]">●</span>
                  </span>
                ),
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ROLES */}
      <section className="border-b border-[#E1D9C6] bg-[#F4F0E6] py-24">
        <div className="container-app">
          <div className="max-w-3xl">
            <p className="chip">Built for four roles</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">
              Everyone on the pitch, in one place.
            </h2>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {roles.map((r) => (
              <div
                key={r.key}
                className="tile group flex flex-col justify-between bg-white p-6 transition hover:border-[#2E7D6B]"
                data-testid={`role-card-${r.key}`}
              >
                <div>
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#DDEEE9] text-[#2E7D6B]">
                    <r.icon size={22} strokeWidth={2.25} />
                  </div>
                  <h3 className="mt-6 font-head text-2xl">{r.title}</h3>
                  <p className="mt-3 font-body text-sm text-[#4B5866]">{r.tagline}</p>
                  <ul className="mt-5 space-y-2">
                    {r.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2 font-body text-sm text-[#1A2530]">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2E7D6B]" /> {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/features"
                  className="mt-6 inline-flex items-center gap-2 font-head text-sm font-bold text-[#2E7D6B]"
                  data-testid={`role-learnmore-${r.key}`}
                >
                  Learn more <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES BENTO */}
      <section className="border-b border-[#E1D9C6] bg-[#EFEADF] py-24">
        <div className="container-app">
          <div className="max-w-3xl">
            <p className="chip">What&apos;s inside</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">
              Every tile does real work.
            </h2>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <div
                key={f.title}
                className={`tile p-6 ${i === 0 ? "bg-[#2E7D6B] text-white" : "bg-white"}`}
                data-testid={`feature-card-${i}`}
              >
                <div className={`grid h-11 w-11 place-items-center rounded-xl ${i === 0 ? "bg-white/15 text-white" : "bg-[#DDEEE9] text-[#2E7D6B]"}`}>
                  <f.icon size={22} strokeWidth={2.25} />
                </div>
                <h3 className="mt-5 font-head text-xl">{f.title}</h3>
                <p className={`mt-2 font-body text-sm ${i === 0 ? "text-white/85" : "text-[#4B5866]"}`}>{f.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-12">
            <Link to="/features" className="btn-primary" data-testid="features-full-cta">
              See every feature <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* SPORTS SUPPORTED */}
      <section className="border-b border-[#E1D9C6] bg-[#F4F0E6] py-24" id="sports">
        <div className="container-app">
          <div className="max-w-3xl">
            <p className="chip">Sports we support</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">
              10 sports. Real scoring for each.
            </h2>
            <p className="mt-6 max-w-2xl font-body text-lg text-[#4B5866]">
              Generic apps score everything as &ldquo;points.&rdquo; CAAMP records the metrics that actually matter for
              each sport — so leaderboards, verify history and parent reports look like the sport your kid plays,
              not a spreadsheet.
            </p>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SPORTS.map((s, i) => (
              <article
                key={s.name}
                className={`tile p-6 ${i === 0 ? "bg-[#2E7D6B] text-white lg:col-span-1" : "bg-white"}`}
                data-testid={`sport-card-${slugify(s.name)}`}
              >
                <div className={`grid h-11 w-11 place-items-center rounded-xl ${i === 0 ? "bg-white/15 text-white" : "bg-[#DDEEE9] text-[#2E7D6B]"}`}>
                  <s.icon size={22} strokeWidth={2.25} />
                </div>
                <h3 className="mt-5 font-head text-xl">{s.name}</h3>
                <p className={`mt-1 font-mono text-xs uppercase tracking-widest ${i === 0 ? "text-white/85" : "text-[#4B5866]"}`}>{s.stats}</p>
                <ul className="mt-4 space-y-2">
                  {s.features.map((f) => (
                    <li key={f} className={`flex items-start gap-2 font-body text-sm ${i === 0 ? "text-white/90" : "text-[#1A2530]"}`}>
                      <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${i === 0 ? "bg-white" : "bg-[#2E7D6B]"}`} /> {f}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="mt-10 max-w-2xl font-body text-sm text-[#4B5866]">
            Coaching a sport we haven&apos;t listed?{" "}
            <Link to="/register" className="font-bold text-[#2E7D6B]">Register a coach account</Link>{" "}
            — the generic <span className="font-mono">single_score</span> template plus custom fields cover almost anything.
          </p>
        </div>
      </section>

      {/* ATHLETE STRIP */}
      <section className="border-b border-[#E1D9C6] bg-[#F4F0E6] py-24">
        <div className="container-app grid items-center gap-12 md:grid-cols-2">
          <div>
            <p className="chip">Free for athletes, forever</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">
              Athletes get every feature. No charge.
            </h2>
            <p className="mt-6 max-w-md font-body text-lg text-[#4B5866]">
              Streaks, tournament history, follows, national leaderboards — completely free. Coaches
              and parents subscribe; athletes never do.
            </p>
            <Link to="/register" className="btn-primary mt-8" data-testid="athlete-cta">
              Create an athlete account <ArrowRight size={18} />
            </Link>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-[#E1D9C6] shadow-soft-lg">
            <img src={ATHLETE_IMG} alt="Athlete sprinting" className="h-full w-full object-cover" />
            <div className="absolute bottom-4 left-4 rounded-2xl bg-white/95 px-4 py-2 font-display text-xl text-[#2E7D6B] shadow-soft">
              Free · 0.00
            </div>
          </div>
        </div>
      </section>

      {/* CTA FOOTER */}
      <section className="relative overflow-hidden border-b border-[#E1D9C6]">
        <img src={STADIUM_IMG} alt="Daylight stadium field" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F4F0E6]/70 to-[#F4F0E6]" />
        <div className="relative container-app py-24 text-center">
          <h2 className="font-display text-5xl leading-[1.05] tracking-tight sm:text-7xl">
            Bring your teams into CAAMP today.
          </h2>
          <p className="mx-auto mt-6 max-w-xl font-body text-lg text-[#4B5866]">
            14 days of Pro on the house. No card required. Install to home screen in one tap after sign-up.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link to="/register" className="btn-primary" data-testid="footer-cta-primary">
              Start your free trial
            </Link>
            <Link to="/pricing" className="btn-outline" data-testid="footer-cta-pricing">
              See pricing
            </Link>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
