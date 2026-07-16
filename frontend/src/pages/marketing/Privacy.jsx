import { useEffect } from "react";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";

const sections = [
  {
    id: "who",
    title: "Who this policy is for",
    body:
      "This policy explains how CAAMP collects, uses and protects information for coaches, athletes, parents and academy owners worldwide. CAAMP is distributed as a Progressive Web App (PWA) — not through the Apple App Store or Google Play.",
  },
  {
    id: "children",
    title: "Children & minors — in-app parental sign-up",
    body:
      "CAAMP does not use a third-party age-verification or parental-consent service. Instead, when an athlete signs up whose age is below the digital-consent age of their country, the sign-up flow requires a parent to create an account at the same time and inside the same flow. The parent's account is linked to the child's account immediately, and this in-app parental sign-up is the record of consent for that child's use of the app. Country-specific consent ages are used to decide when a parent is required (for example: 13 in the US, UK & Canada; 15 in France; 16 in Germany; 18 in India, UAE, Singapore and South Africa).",
  },
  {
    id: "linking",
    title: "Parent–child linking (adult-signed athletes)",
    body:
      "When a parent is not required at sign-up (because the athlete is over the country's digital-consent age), a parent can still request to link to the child's account from inside the app. That request appears on the child's device and only takes effect after the child approves it. Coaches and academy owners can also request to link to teams and rosters — again, the athlete or their parent approves before any data is shared.",
  },
  {
    id: "leaderboards",
    title: "Leaderboards & minors' visibility",
    body:
      "For any athlete flagged as a minor, city, state and national leaderboards display first name and last initial only, by default. Full-name display can only be enabled by an adult — either the athlete themselves once they are of age, or the connected parent.",
  },
  {
    id: "health",
    title: "Health & sensitive data",
    body:
      "Blood type, height, weight, medical conditions and allergies are treated as sensitive personal data. They are never included in downloaded reports or spreadsheets, and never shown on any screen other than the athlete's own private profile.",
  },
  {
    id: "photos",
    title: "Profile photos",
    body:
      "A profile photo carries the same privacy scope as the rest of the profile. If a user marks their profile private, the raw photo file is not publicly retrievable — access is gated behind the same permission check as every other profile field.",
  },
  {
    id: "payments",
    title: "Payments",
    body:
      "CAAMP never handles card or bank details directly. Subscriptions are processed by Paddle, which handles VAT, GST and sales tax for you at checkout. Card details are never sent to CAAMP servers.",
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
      "Paywalled information (for example, a parent viewing their child's detailed metrics) is enforced server-side. It is never sent to the client and then hidden by CSS — if the subscription is inactive, the data simply is not returned by the API.",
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
      "For any privacy question, data access request or complaint, write to privacy@caamp.app. We aim to respond within 14 days, as required by most jurisdictions.",
  },
];

export default function Privacy() {
  useEffect(() => {
    document.title = "Privacy Policy — CAAMP";
  }, []);
  return (
    <div className="min-h-screen bg-[#F4F0E6] text-[#1A2530]">
      <MarketingNav />
      <section className="border-b border-[#E1D9C6] py-16">
        <div className="container-app">
          <p className="chip">Privacy Policy</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-7xl">
            How we handle your data.
          </h1>
          <p className="mt-6 max-w-2xl font-body text-lg text-[#4B5866]">
            Plain language. Applies to everyone who uses CAAMP, everywhere.
          </p>
        </div>
      </section>
      <section className="container-app grid gap-10 py-16 md:grid-cols-[260px_1fr]">
        <aside className="md:sticky md:top-24 md:h-fit md:self-start">
          <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Jump to</p>
          <ul className="mt-4 overflow-hidden rounded-2xl border border-[#E1D9C6] bg-white">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="block border-b border-[#E1D9C6] px-4 py-3 font-head text-sm font-semibold text-[#1A2530] last:border-b-0 hover:bg-[#EFEADF]"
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
              <p className="mt-3 font-body text-base text-[#4B5866]">{s.body}</p>
            </article>
          ))}
        </div>
      </section>
      <MarketingFooter />
    </div>
  );
}
