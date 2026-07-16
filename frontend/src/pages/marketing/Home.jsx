import { Link } from "react-router-dom";
import { useEffect } from "react";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";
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
} from "lucide-react";

const HERO_IMG =
  "https://images.unsplash.com/photo-1546717003-caee5f93a9db?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxNzV8MHwxfHNlYXJjaHwyfHxjb2FjaCUyMHNwb3J0cyUyMGZpZWxkfGVufDB8fHx8MTc4MzAwODMyOHww&ixlib=rb-4.1.0&q=85";
const ATHLETE_IMG =
  "https://images.unsplash.com/photo-1526676317768-d9b14f15615a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NDh8MHwxfHNlYXJjaHwxfHxhdGhsZXRlJTIwdHJhaW5pbmclMjBzcHJpbnRpbmd8ZW58MHx8fHwxNzgyNzEwNDU1fDA&ixlib=rb-4.1.0&q=85";
const YOUTH_IMG = "https://images.pexels.com/photos/34970425/pexels-photo-34970425.jpeg";
const STADIUM_IMG = "https://images.pexels.com/photos/14658685/pexels-photo-14658685.jpeg";

const roles = [
  {
    key: "coach",
    icon: ClipboardList,
    title: "Coaches",
    tagline: "Run teams, attendance, tasks, fees, tournaments — all from one dashboard.",
    bullets: ["12-tile command center", "Attendance in one tap", "Global leaderboard scoring"],
  },
  {
    key: "athlete",
    icon: Trophy,
    title: "Athletes",
    tagline: "Free forever. Track streaks, tasks, tournaments & climb national leaderboards.",
    bullets: ["Follow other athletes", "RSVP practice", "Certificated tournament history"],
  },
  {
    key: "parent",
    icon: Baby,
    title: "Parents",
    tagline: "Stay in the loop with everything your child's coach tracks.",
    bullets: ["Attendance & progress", "Direct message coach", "Real-time notifications"],
  },
  {
    key: "academy",
    icon: School,
    title: "Academies",
    tagline: "Oversee every coach, team & athlete in one branded roster.",
    bullets: ["Coach approvals", "Combined PDF reports", "Public academy page"],
  },
];

const features = [
  { icon: Zap, title: "Instant attendance", body: "Batch-mark 20 athletes present in a single sweep — or one at a time." },
  { icon: Trophy, title: "Real scoring", body: "Eight flexible scoring templates cover every Olympic sport." },
  { icon: Users, title: "Assistant coaches", body: "Delegate teams or individual athletes — visibility stays with the head coach." },
  { icon: Bell, title: "Live tournament alerts", body: "Follow athletes and get pinned reminders 30, 5 & 0 minutes before start." },
  { icon: Globe2, title: "Worldwide pricing", body: "Cost-of-living-adjusted subscriptions in every country — not raw currency conversion." },
  { icon: ShieldCheck, title: "Minor-safe", body: "Age-verification, parental consent flows & guarded leaderboards for young athletes." },
];

export default function Home() {
  useEffect(() => {
    document.title = "CAAMP — Sports Team OS for coaches, athletes, parents & academies";
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <MarketingNav />

      {/* HERO */}
      <section className="relative overflow-hidden border-b-2 border-black">
        <div className="grain absolute inset-0">
          <img
            src={HERO_IMG}
            alt="Aerial view of a striking green sports field"
            className="h-full w-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/60 to-black" />
        </div>
        <div className="container-app relative py-20 md:py-32">
          <div className="max-w-4xl">
            <div className="mb-6 inline-flex items-center gap-2 border-2 border-white/40 bg-white/5 px-3 py-1 font-mono text-xs uppercase tracking-widest text-[#CCFF00]">
              <span className="h-2 w-2 rounded-full bg-[#CCFF00]" /> Progressive Web App · Global
            </div>
            <h1 className="font-display text-6xl leading-[0.9] sm:text-7xl lg:text-[128px]">
              THE SPORTS<br />
              TEAM OS <span className="text-[#CCFF00]">•</span><br />
              FOR THE FIELD.
            </h1>
            <p className="mt-8 max-w-2xl font-body text-lg text-zinc-200 sm:text-xl">
              CAAMP unifies coaches, athletes, parents & academies in one installable PWA — with
              attendance, tasks, fees, tournaments and a truly deterministic global leaderboard.
              Sunlight-readable. No app store required.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 border-2 border-black bg-[#CCFF00] px-6 py-4 font-head text-base font-bold uppercase text-black shadow-brutal-lime transition active:translate-x-1 active:translate-y-1 active:shadow-none"
                data-testid="hero-cta-primary"
              >
                Get started free <ArrowRight size={18} />
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center gap-2 border-2 border-white bg-transparent px-6 py-4 font-head text-base font-bold uppercase text-white hover:bg-white hover:text-black"
                data-testid="hero-cta-secondary"
              >
                See features
              </Link>
            </div>
            <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { k: "45-day", v: "Coach Pro trial" },
                { k: "0", v: "Athlete pays" },
                { k: "8", v: "Sport scoring templates" },
                { k: "4", v: "User roles" },
              ].map((s) => (
                <div key={s.v} className="border-2 border-white/20 p-4">
                  <p className="font-display text-3xl text-[#CCFF00]">{s.k}</p>
                  <p className="mt-1 font-body text-xs uppercase tracking-widest text-zinc-400">{s.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <section className="overflow-hidden border-b-2 border-black bg-[#CCFF00] py-4 text-black">
        <div className="flex w-max animate-marquee whitespace-nowrap font-display text-3xl uppercase">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center">
              {["Attendance", "Tasks", "Fees", "Roster", "Tournaments", "Leaderboards", "Academies", "Parents"].map(
                (t) => (
                  <span key={t + i} className="mx-8 inline-flex items-center gap-8">
                    {t} <span className="text-[#050505]">◆</span>
                  </span>
                ),
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ROLES */}
      <section className="border-b-2 border-black bg-[#050505] py-24">
        <div className="container-app">
          <div className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-widest text-[#CCFF00]">01 · Four roles, one app</p>
            <h2 className="mt-4 font-display text-5xl leading-none sm:text-7xl">
              BUILT FOR EVERYONE ON THE PITCH.
            </h2>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {roles.map((r) => (
              <div
                key={r.key}
                className="group flex flex-col justify-between border-2 border-white/20 bg-[#0A0A0B] p-6 transition hover:border-[#CCFF00]"
                data-testid={`role-card-${r.key}`}
              >
                <div>
                  <div className="grid h-12 w-12 place-items-center border-2 border-white/40 bg-white/5">
                    <r.icon size={22} className="text-[#CCFF00]" />
                  </div>
                  <h3 className="mt-6 font-head text-2xl font-bold">{r.title}</h3>
                  <p className="mt-3 font-body text-sm text-zinc-400">{r.tagline}</p>
                  <ul className="mt-5 space-y-2">
                    {r.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2 font-body text-sm text-zinc-300">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#CCFF00]" /> {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/features"
                  className="mt-6 inline-flex items-center gap-2 font-head text-sm font-bold uppercase tracking-wider text-[#CCFF00]"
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
      <section className="border-b-2 border-black bg-white py-24 text-black">
        <div className="container-app">
          <div className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-widest text-black/60">02 · What's inside</p>
            <h2 className="mt-4 font-display text-5xl leading-none sm:text-7xl">
              REAL FEATURES.<br />NO PLACEHOLDERS.
            </h2>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {features.map((f, i) => (
              <div
                key={f.title}
                className={`border-2 border-black bg-white p-6 shadow-brutal ${
                  i === 0 ? "md:col-span-2 md:bg-[#CCFF00]" : ""
                }`}
                data-testid={`feature-card-${i}`}
              >
                <f.icon size={28} strokeWidth={2.5} />
                <h3 className="mt-4 font-head text-xl font-bold">{f.title}</h3>
                <p className="mt-2 font-body text-sm text-black/70">{f.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-12">
            <Link
              to="/features"
              className="inline-flex items-center gap-2 border-2 border-black bg-black px-6 py-4 font-head text-base font-bold uppercase text-white shadow-brutal transition active:translate-x-1 active:translate-y-1 active:shadow-none"
              data-testid="features-full-cta"
            >
              See every feature <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ATHLETE STRIP */}
      <section className="border-b-2 border-black bg-[#050505] py-24">
        <div className="container-app grid items-center gap-12 md:grid-cols-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#CCFF00]">03 · Free for athletes, forever</p>
            <h2 className="mt-4 font-display text-5xl leading-none sm:text-6xl">
              ATHLETES NEVER PAY.
            </h2>
            <p className="mt-6 max-w-md font-body text-lg text-zinc-300">
              Every athlete feature — including full national leaderboards, follows, tournament
              history &amp; badges — is free forever. Only coaches and parents subscribe.
            </p>
            <Link
              to="/register"
              className="mt-8 inline-flex items-center gap-2 border-2 border-white bg-[#CCFF00] px-6 py-4 font-head text-base font-bold uppercase text-black shadow-brutal-lime transition active:translate-x-1 active:translate-y-1 active:shadow-none"
              data-testid="athlete-cta"
            >
              Create athlete account <ArrowRight size={18} />
            </Link>
          </div>
          <div className="relative border-2 border-white/20">
            <img src={ATHLETE_IMG} alt="Athlete sprinting" className="h-full w-full object-cover" />
            <div className="absolute -bottom-4 -right-4 border-2 border-white bg-[#CCFF00] px-4 py-2 font-display text-xl text-black">
              0.00 / mo
            </div>
          </div>
        </div>
      </section>

      {/* CTA FOOTER */}
      <section className="relative overflow-hidden border-b-2 border-black">
        <img
          src={STADIUM_IMG}
          alt="Daylight stadium field"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="relative container-app py-24 text-center">
          <h2 className="font-display text-6xl leading-none sm:text-8xl">
            READY TO<br />COACH SMARTER?
          </h2>
          <p className="mx-auto mt-6 max-w-xl font-body text-lg text-zinc-200">
            45 days of Coach Pro on the house. No credit card. Install to home
            screen in one tap after sign-up.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="border-2 border-black bg-[#CCFF00] px-8 py-5 font-head text-lg font-bold uppercase text-black shadow-brutal-lime"
              data-testid="footer-cta-primary"
            >
              Start free trial
            </Link>
            <Link
              to="/pricing"
              className="border-2 border-white bg-transparent px-8 py-5 font-head text-lg font-bold uppercase text-white hover:bg-white hover:text-black"
              data-testid="footer-cta-pricing"
            >
              See pricing
            </Link>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
