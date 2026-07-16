import { useEffect } from "react";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";

const sections = [
  {
    id: "who",
    title: "Who this policy is for",
    body:
      "This policy explains how CAAMP collects, uses and protects information for coaches, athletes, parents and academy owners worldwide. CAAMP is offered as a Progressive Web App (PWA) — it is not distributed via the Apple App Store or Google Play.",
  },
  {
    id: "children",
    title: "Children & minors",
    body:
      "Because some of our users are minors (including in some cases children under 13), CAAMP applies age-based sign-up controls. In jurisdictions requiring verifiable parental consent (such as COPPA in the United States, and country-specific minimum digital consent ages in Europe ranging from 13–16), we collect real parental permission before enabling data collection on a minor. Age verification and parental consent are handled through an established third-party service — not custom logic.",
  },
  {
    id: "leaderboards",
    title: "Leaderboards & minors' visibility",
    body:
      "For any athlete marked as a minor, city, state and national leaderboards display first name and last initial only by default. Full-name display can only be enabled by an adult (the athlete themselves once of age, or a connected parent).",
  },
  {
    id: "health",
    title: "Health & sensitive data",
    body:
      "Blood type, height, weight and any medical conditions or allergies are treated as sensitive personal data. They are never included in downloaded reports or spreadsheets, and never shown on any screen other than the athlete's own private profile.",
  },
  {
    id: "photos",
    title: "Profile photos",
    body:
      "A profile photo is treated with the same privacy scope as the rest of the profile. If a user marks their profile private, the raw photo file is not publicly retrievable — access is gated on the same permission check as other profile fields.",
  },
  {
    id: "payments",
    title: "Payments",
    body:
      "CAAMP never handles card or bank details directly. Subscriptions are processed by an established third-party payment processor (Stripe) which manages storage, currency conversion and local tax collection. Card details are never sent to CAAMP servers.",
  },
  {
    id: "invites",
    title: "Team codes, academy codes & referral links",
    body:
      "Joining codes and referral links are non-guessable and are only shown to their owner. They are never exposed on public pages or in search results.",
  },
  {
    id: "paywall",
    title: "Real restrictions, not just UI hiding",
    body:
      "Paywalled information (for example, a parent viewing their child's detailed metrics) is enforced server-side. It is never sent to the client and hidden by CSS — if the subscription is inactive, the data simply is not returned by the API.",
  },
  {
    id: "leaderboard-integrity",
    title: "Leaderboard integrity",
    body:
      "Self-reported tournament history requires a certificate upload and is not counted toward the competitive leaderboard unless verified by a coach.",
  },
  {
    id: "notifications",
    title: "Push notifications & permissions",
    body:
      "When CAAMP asks for permission to send notifications or access the camera, we explain why before the browser prompt appears. You can revoke either permission at any time in your device settings.",
  },
  {
    id: "contact",
    title: "Contact",
    body:
      "For any privacy question, data access request or complaint, contact privacy@caamp.app. We aim to respond within 14 days as required by most jurisdictions.",
  },
];

export default function Privacy() {
  useEffect(() => {
    document.title = "Privacy Policy — CAAMP";
  }, []);
  return (
    <div className="min-h-screen bg-white text-black">
      <MarketingNav />
      <section className="border-b-2 border-black bg-[#050505] py-16 text-white">
        <div className="container-app">
          <p className="font-mono text-xs uppercase tracking-widest text-[#CCFF00]">Privacy Policy</p>
          <h1 className="mt-4 font-display text-6xl leading-none sm:text-7xl">HOW WE HANDLE<br />YOUR DATA.</h1>
          <p className="mt-6 max-w-2xl font-body text-lg text-zinc-300">
            Written in plain language. Please read it carefully — this policy applies to everyone
            using CAAMP, everywhere.
          </p>
        </div>
      </section>
      <section className="container-app grid gap-10 py-16 md:grid-cols-[240px_1fr]">
        <aside className="md:sticky md:top-24 md:h-fit md:self-start">
          <p className="font-mono text-xs uppercase tracking-widest text-black/60">Jump to</p>
          <ul className="mt-4 border-2 border-black">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="block border-b border-black/10 px-4 py-3 font-head text-sm font-bold uppercase last:border-b-0 hover:bg-zinc-100"
                  data-testid={`privacy-jump-${s.id}`}
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </aside>
        <div className="space-y-10">
          {sections.map((s) => (
            <article key={s.id} id={s.id} className="scroll-mt-24" data-testid={`privacy-section-${s.id}`}>
              <h2 className="font-display text-3xl">{s.title}</h2>
              <p className="mt-3 font-body text-base text-black/80">{s.body}</p>
            </article>
          ))}
        </div>
      </section>
      <MarketingFooter />
    </div>
  );
}
