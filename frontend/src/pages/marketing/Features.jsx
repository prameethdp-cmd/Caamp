import { Link } from "react-router-dom";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";
import useSEO from "@/hooks/useSEO";
import {
  ArrowRight, ClipboardList, Trophy, Baby, School, ShieldCheck, Bell,
  Users, LineChart, Search, MapPin, Moon, Lock, Instagram, Facebook, Youtube,
  CalendarClock, MessageSquare, CircleDollarSign, Crown, MailCheck, Award,
  Sparkles, Zap, Globe2, Star, Volleyball, Dumbbell, TrendingUp, Activity, BarChart3,
} from "lucide-react";

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const ROLES = [
  {
    key: "coach",
    icon: ClipboardList,
    title: "Coaches",
    tagline: "Run every practice, tournament and fee cycle from a single 12-tile dashboard.",
    features: [
      { icon: Zap, title: "One-tap attendance", body: "Mark 25 athletes present or absent in a single sweep. Streak counters and missed-session reminders update in real time." },
      { icon: Users, title: "Multi-team roster", body: "Unlimited teams on Pro. Athletes can belong to multiple squads (U16 + Senior + Club) without duplicate accounts." },
      { icon: Trophy, title: "Sport-specific tournaments", body: "Purpose-built scoring templates: runs & wickets for cricket, goals + penalty shootouts + assists for football, points/rebounds/assists for basketball, sets for tennis, splits for athletics, and 5 more." },
      { icon: LineChart, title: "Leaderboards Team → City → State → National", body: "Filter by sport, age band and scope. Rank by matches won, sport-specific stats and CAAMP points." },
      { icon: TrendingUp, title: "Athlete progress view", body: "Open any athlete you coach to see their progress dashboard — attendance %, matches played, wins, sport-specific stat trends over 3 / 6 / 12 months. Great for parent-teacher-style check-ins." },
      { icon: ShieldCheck, title: "Verify History queue", body: "Sign-off on athlete-submitted tournament results before they hit public leaderboards. Approve, decline or bulk-verify." },
      { icon: Award, title: "Assistant coach delegation", body: "Delegate whole teams or individual athletes. Every action is visible in your audit log." },
      { icon: MessageSquare, title: "Fees & tasks", body: "Assign fees with due dates, send tasks with photo-response requirements, and get flagged when parents haven't paid." },
      { icon: MapPin, title: "Get-directions link", body: "Attach a Google Maps link to your profile. Every athlete and parent gets a Get directions button that opens Maps directly." },
      { icon: Crown, title: "Coach Pro subscription", body: "14-day free trial. Scale from 25 to 500 athletes any time — upgrade or downgrade capacity in your profile with real-time monthly total preview." },
      { icon: MailCheck, title: "Push notifications with VAPID", body: "Per-channel toggles for practice, tasks, tournaments and fees. Test push straight from Settings." },
    ],
  },
  {
    key: "athlete",
    icon: Trophy,
    title: "Athletes",
    tagline: "Free forever. Track streaks, run tournaments and climb from your team all the way to the national leaderboard.",
    features: [
      { icon: CalendarClock, title: "RSVP + upcoming schedule", body: "See every practice and tournament across every team you belong to. RSVP with one tap; coach sees it instantly." },
      { icon: TrendingUp, title: "Progress dashboard", body: "Your own performance-over-time view on the athlete home screen — attendance %, matches played, matches won, win rate and a best-stat highlight. Toggle 3, 6 or 12-month windows." },
      { icon: Activity, title: "Attendance trend chart", body: "Month-by-month line chart of your attendance % across every team you belong to. Hover any point for the raw present-vs-total split." },
      { icon: BarChart3, title: "Sport-specific stat trends", body: "Separate month-by-month line charts for runs & wickets (Cricket), goals & assists (Football), points (Basketball) etc. Delta badge vs last month so you can see if you're trending up." },
      { icon: Users, title: "Follows + social graph", body: "Follow other athletes to see their upcoming events and history. Follower counts + private/public profile." },
      { icon: Trophy, title: "Verified tournament history", body: "Coach-signed results with placement, sport-specific stats and a Verified badge. Never lose your medals." },
      { icon: Star, title: "Streaks & attendance %", body: "Current + best streak, attendance across every squad. Coach sees the same numbers." },
      { icon: LineChart, title: "National leaderboards", body: "Filter by sport (Cricket, Football, Basketball…), age band (U12 / U16 / U18 / Adult) and scope (Team / City / State / National). Real sport stats — not vague points." },
      { icon: Lock, title: "Privacy on your terms", body: "Master public/private switch plus 8 per-field toggles: bio, DOB, blood group, city/state, followers, schedule, history and contact." },
      { icon: Search, title: "Discoverable in global search", body: "Coaches, parents and academies can find you by name, city or role — unless you go private (only coaches who manage you can then see the details)." },
      { icon: Instagram, title: "Attach socials", body: "Instagram, Facebook and YouTube links on your profile. Domain-validated so bad actors can't hijack the buttons." },
      { icon: Moon, title: "Day & night mode", body: "One-tap theme toggle on the dashboard — because Sunday-morning practice and Friday-night notes shouldn't glow the same way." },
      { icon: Sparkles, title: "Referral tracking", body: "Every athlete has an indexed referral code. Bring your squad in and CAAMP tracks the growth so you can share it." },
    ],
  },
  {
    key: "parent",
    icon: Baby,
    title: "Parents",
    tagline: "See everything the coach tracks for your child, across every team and every sport.",
    features: [
      { icon: Users, title: "Multi-child dashboard", body: "Parent Pro links unlimited children. Cross-child schedule + fee dashboard in one view." },
      { icon: ShieldCheck, title: "Parental consent for minors", body: "In-app dual-approval when your child is below the legal age in your country. COPPA / GDPR-K third-party service wires in at go-live." },
      { icon: CalendarClock, title: "Combined schedule", body: "Every practice and tournament across every child in one calendar strip on your profile." },
      { icon: Bell, title: "Priority push alerts", body: "Practice reminders 30/5/0 minutes before start. Tournament-day pings. Fee due warnings." },
      { icon: CircleDollarSign, title: "Fee visibility", body: "Every open fee, due date and payment history for every child in one place." },
      { icon: MessageSquare, title: "Message coaches", body: "Message the coach for each child without swapping WhatsApp numbers every season." },
      { icon: Crown, title: "Parent Pro subscription", body: "14-day free trial. Unlink and re-link children any time. Cancel from your profile in one tap." },
      { icon: MapPin, title: "Directions to every venue", body: "Every coach or academy that added a Google Maps link surfaces a Get directions button on their profile." },
    ],
  },
  {
    key: "academy",
    icon: School,
    title: "Academies",
    tagline: "Oversee every coach, team and athlete under one branded roof.",
    features: [
      { icon: Users, title: "Coach approvals", body: "Approve or decline coaches applying to run teams under your academy banner." },
      { icon: LineChart, title: "Combined reports", body: "Roll-up attendance, fees, tournaments and leaderboard placements across every coach in your academy." },
      { icon: Instagram, title: "Public academy page", body: "Cover photo, logo, contact details and directions link — plus social icons for IG / FB / YouTube." },
      { icon: MapPin, title: "Google Maps directions", body: "Parents and athletes tap Get directions on your academy profile to navigate to your facility." },
      { icon: MessageSquare, title: "Bulk announcements", body: "Push an announcement to every team, coach or parent under your academy — one screen." },
      { icon: Trophy, title: "Academy leaderboard", body: "See how your athletes rank city, state and nationally. Every trophy has your academy's name on it." },
    ],
  },
];

const SPORTS = [
  {
    name: "Cricket",
    icon: Volleyball,
    stats: ["Runs", "Wickets", "Overs bowled"],
    tournaments: "T20 · ODI · Test · Custom overs",
    example: "Aiden made 78 runs and 2 wickets in 12 overs → coach approves → shows on National U16 Cricket leaderboard.",
  },
  {
    name: "Football / Soccer",
    icon: Trophy,
    stats: ["Goals (regulation)", "Penalty shootout", "Assists"],
    tournaments: "League · Knockout · Youth cup",
    example: "Leo scored 3 in regulation + 1 in penalties + 2 assists → sport-aware Score Entry modal → verified for public leaderboard.",
  },
  {
    name: "Basketball",
    icon: Trophy,
    stats: ["Points", "Rebounds", "Assists", "Blocks"],
    tournaments: "Quarter-by-quarter · Half-court",
    example: "Sofia dropped 31 points → placement 1 in Metro Basketball Classic → jumps to top of state leaderboard.",
  },
  {
    name: "Athletics (Track & Field)",
    icon: Award,
    stats: ["Finish time", "Distance", "Laps", "Personal best"],
    tournaments: "Sprint · Distance · Field event",
    example: "PB alert fires when Maya beats her own 400m time — auto-attaches to her verified history.",
  },
  {
    name: "Swimming",
    icon: Award,
    stats: ["Finish time", "Stroke", "Lap splits"],
    tournaments: "Individual · Relay · Age-band national quals",
  },
  {
    name: "Tennis",
    icon: Dumbbell,
    stats: ["Sets won", "Sets lost", "Aces"],
    tournaments: "Best-of-3 · Best-of-5 · Head-to-head history",
  },
  {
    name: "Badminton",
    icon: Dumbbell,
    stats: ["Sets won", "Sets lost", "Rally length"],
    tournaments: "Singles · Doubles",
  },
  {
    name: "Hockey (Field & Ice)",
    icon: Trophy,
    stats: ["Goals", "Assists", "Short-corner conversions", "Card discipline"],
    tournaments: "League · Knockout",
  },
  {
    name: "Volleyball",
    icon: Volleyball,
    stats: ["Match score", "Aces", "Digs", "Blocks"],
    tournaments: "6-position rotation · Set-by-set",
  },
  {
    name: "Rugby",
    icon: Trophy,
    stats: ["Tries", "Conversions", "Penalty kicks", "Cards"],
    tournaments: "League · Knockout · Sevens",
  },
];

const CROSS_CUTTING = [
  { icon: TrendingUp, title: "Progress dashboard", body: "Athletes see their own attendance % trend, matches / wins KPIs and sport-specific stat trends (runs, wickets, goals, assists, points) across 3, 6 or 12-month windows on their /app home screen. Coaches see the same view for every athlete they manage." },
  { icon: Search, title: "Global user search", body: "Bottom-center search FAB on every dashboard. Query by name / city / email. Filter by role (Coach / Athlete / Parent / Academy). Private profiles surface with a lock icon and don't leak details." },
  { icon: Lock, title: "Privacy engine", body: "Master is_private toggle + 8 per-field visibility switches (bio, DOB, blood group, city/state, contact, followers, schedule, history). Coaches-of-athletes bypass privacy so they can keep coaching." },
  { icon: Instagram, title: "Social links", body: "Instagram, Facebook and YouTube on every profile. Domain-locked (only these three) so nobody sneaks Twitter or TikTok in. Auto-prefixes https:// for you." },
  { icon: MapPin, title: "Get directions", body: "Coach & academy profiles can attach a Google Maps link (google.com/maps, maps.app.goo.gl or goo.gl). Anyone viewing the profile taps to open Maps." },
  { icon: MailCheck, title: "Email re-verification", body: "Change your email? We stash the new address, send a 6-digit code, and only swap once you verify. 15-minute expiry. Real email delivery flips on at go-live." },
  { icon: Moon, title: "Day / Night mode", body: "One-tap toggle on every dashboard. localStorage persistence + prefers-color-scheme fallback. Pre-hydration script prevents the light-flash on refresh." },
  { icon: Bell, title: "Web push (VAPID)", body: "Real Web Push, not fake in-app. Per-channel toggles for practice, tasks, tournaments and fees. Test push from Settings." },
  { icon: Globe2, title: "13-country local pricing", body: "USD, GBP, EUR, INR, AUD, CAD, SGD, AED, JPY, BRL, MXN, ZAR, NZD. Paddle handles VAT / GST / sales tax at checkout." },
  { icon: ShieldCheck, title: "PWA & installable", body: "Add-to-home-screen on iOS / Android / desktop. Offline-safe attendance queue (coming next wave). Service worker + VAPID push out of the box." },
  { icon: CircleDollarSign, title: "Subscriptions with cancel", body: "Coach Pro (scale 25→500 athletes) and Parent Pro (link unlimited children) — both cancellable from your profile with one tap. Access continues until the end of the billing cycle." },
];

export default function Features() {
  useSEO({
    title: "Features — CAAMP Sports Team OS | Coach, Athlete, Parent & Academy",
    description: "Every CAAMP feature by role and by sport: one-tap attendance, sport-specific tournaments (cricket, football, basketball, tennis, athletics, swimming, badminton, hockey, volleyball, rugby), national leaderboards, athlete progress dashboard with sport-specific stat trends, push notifications, privacy controls, day/night mode, subscriptions with cancel, and more.",
    keywords: "CAAMP features, sports team app features, coach dashboard features, cricket scoring, football scoring, basketball leaderboard, sports academy platform, sports PWA features, athlete profile, athlete progress dashboard, sport performance tracking, parental consent, sports subscription",
    path: "/features",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "name": "CAAMP",
      "applicationCategory": "SportsApplication",
      "featureList": ROLES.flatMap((r) => r.features.map((f) => f.title)).join(", "),
    },
  });

  return (
    <div className="min-h-screen bg-[#F4F0E6] text-[#1A2530]">
      <MarketingNav />

      {/* HERO */}
      <section className="border-b border-[#E1D9C6] py-20">
        <div className="container-app max-w-4xl">
          <p className="chip"><Sparkles size={12} /> Every feature, by role and by sport</p>
          <h1 className="mt-4 font-display text-6xl leading-[0.98] tracking-tight sm:text-7xl">Every CAAMP feature, laid out honestly.</h1>
          <p className="mt-6 max-w-2xl font-body text-lg text-[#4B5866] sm:text-xl">
            No hand-wavy &ldquo;AI-powered&rdquo; claims. Below is a complete list of what CAAMP does for coaches, athletes,
            parents and academies — plus a full sport-by-sport breakdown of what the tournament scoring engine
            actually records for cricket, football, basketball, athletics, swimming, tennis, badminton, hockey,
            volleyball and rugby.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary" data-testid="features-hero-cta">
              Start free <ArrowRight size={16} />
            </Link>
            <Link to="/pricing" className="btn-outline" data-testid="features-pricing-cta">See pricing</Link>
            <a href="#sports" className="btn-outline">Jump to sport-specific</a>
            <a href="#cross-cutting" className="btn-outline">Jump to cross-cutting</a>
          </div>
        </div>
      </section>

      {/* PER-ROLE */}
      {ROLES.map((role, roleIdx) => (
        <section
          key={role.key}
          id={`role-${role.key}`}
          className={`border-b border-[#E1D9C6] py-20 ${roleIdx % 2 === 0 ? "bg-white" : "bg-[#EFEADF]"}`}
        >
          <div className="container-app">
            <div className="flex flex-wrap items-start gap-4">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#DDEEE9] text-[#2E7D6B]">
                <role.icon size={26} strokeWidth={2.25} />
              </div>
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#2E7D6B]">For {role.title}</p>
                <h2 className="mt-1 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">{role.title}.</h2>
                <p className="mt-3 max-w-2xl font-body text-lg text-[#4B5866]">{role.tagline}</p>
              </div>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {role.features.map((f) => (
                <article
                  key={f.title}
                  className="tile bg-white p-6"
                  data-testid={`feature-${role.key}-${slug(f.title).slice(0, 40)}`}
                >
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#DDEEE9] text-[#2E7D6B]">
                    <f.icon size={18} strokeWidth={2.25} />
                  </div>
                  <h3 className="mt-4 font-head text-lg">{f.title}</h3>
                  <p className="mt-2 font-body text-sm text-[#4B5866]">{f.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* PER-SPORT */}
      <section id="sports" className="border-b border-[#E1D9C6] bg-[#F4F0E6] py-20">
        <div className="container-app">
          <p className="chip">Sport-specific scoring</p>
          <h2 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Real stats. Ten sports. No fake &ldquo;points&rdquo;.</h2>
          <p className="mt-6 max-w-3xl font-body text-lg text-[#4B5866]">
            Every sport below has a purpose-built scoring template. Coaches pick the sport when creating a
            tournament, and CAAMP shows the correct fields (runs / wickets / overs for cricket, goals + penalty
            shootout + assists for football, etc.). Leaderboards then rank by those same real-world stats — not
            an abstract &ldquo;points&rdquo; column.
          </p>
          <div className="mt-14 grid gap-5 md:grid-cols-2">
            {SPORTS.map((s) => (
              <article
                key={s.name}
                className="tile bg-white p-6"
                data-testid={`sport-detail-${slug(s.name)}`}
              >
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#DDEEE9] text-[#2E7D6B]">
                    <s.icon size={22} strokeWidth={2.25} />
                  </div>
                  <h3 className="font-head text-2xl">{s.name}</h3>
                </div>
                <p className="mt-4 font-mono text-xs uppercase tracking-widest text-[#4B5866]">Stats we record</p>
                <ul className="mt-2 grid grid-cols-2 gap-2">
                  {s.stats.map((st) => (
                    <li key={st} className="rounded-xl bg-[#FAFAF3] px-3 py-2 font-mono text-xs uppercase text-[#1A2530]">{st}</li>
                  ))}
                </ul>
                <p className="mt-4 font-mono text-xs uppercase tracking-widest text-[#4B5866]">Tournament formats</p>
                <p className="mt-1 font-body text-sm text-[#1A2530]">{s.tournaments}</p>
                {s.example && (
                  <p className="mt-4 rounded-xl border border-dashed border-[#E58A4C] bg-[#FDF3EA] p-3 font-body text-xs italic text-[#4B5866]">
                    Example: {s.example}
                  </p>
                )}
              </article>
            ))}
          </div>
          <p className="mt-10 max-w-3xl font-body text-sm text-[#4B5866]">
            Coach a sport not listed? Every tournament can fall back to a generic <span className="font-mono">single_score</span> template with
            custom notes — no feature gate.
          </p>
        </div>
      </section>

      {/* CROSS-CUTTING */}
      <section id="cross-cutting" className="border-b border-[#E1D9C6] bg-white py-20">
        <div className="container-app">
          <p className="chip">Cross-cutting features</p>
          <h2 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Everywhere in the app.</h2>
          <p className="mt-6 max-w-3xl font-body text-lg text-[#4B5866]">
            These aren&apos;t buried on a settings tab — they show up in every screen so the app feels like one
            product, not four.
          </p>
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CROSS_CUTTING.map((f) => (
              <article
                key={f.title}
                className="tile bg-[#FAFAF3] p-6"
                data-testid={`cross-feature-${slug(f.title)}`}
              >
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#DDEEE9] text-[#2E7D6B]">
                  <f.icon size={18} strokeWidth={2.25} />
                </div>
                <h3 className="mt-4 font-head text-lg">{f.title}</h3>
                <p className="mt-2 font-body text-sm text-[#4B5866]">{f.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-[#1A2530] py-20 text-white">
        <div className="container-app text-center">
          <h2 className="font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Ready in one signup.</h2>
          <p className="mx-auto mt-6 max-w-2xl font-body text-lg text-white/85">
            Explore every screen with the four demo accounts — no card required — or start your own team in under
            60 seconds.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn-primary" data-testid="features-cta-register">Start free <ArrowRight size={16} /></Link>
            <Link to="/login" className="btn-outline" data-testid="features-cta-demo">Try demo accounts</Link>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
