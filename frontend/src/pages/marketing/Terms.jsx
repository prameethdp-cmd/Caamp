import { useEffect } from "react";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";

const sections = [
  {
    id: "agreement",
    title: "1. Your agreement with CAAMP",
    body:
      "By creating a CAAMP account, or by using any part of the CAAMP Progressive Web App or its marketing website (together, the “Service”), you agree to these Terms. If you do not agree, please do not use the Service. If you are creating an account on behalf of a minor, you also agree to these Terms on their behalf.",
  },
  {
    id: "eligibility",
    title: "2. Who can use CAAMP",
    body:
      "Adults may sign up on their own. If you are under the digital-consent age of your country, a parent or legal guardian must complete the sign-up together with you, inside the same flow, and that parent will be linked to your account. This in-app parental sign-up is your household's record of consent to use CAAMP.",
  },
  {
    id: "accounts",
    title: "3. Accounts, security and honesty",
    body:
      "You are responsible for keeping your login credentials safe and for everything that happens under your account. Coaches, academy owners and parents in particular agree to enter accurate information about the athletes and teams they manage. Impersonating another person, using the Service to harass minors, or falsifying tournament results are prohibited.",
  },
  {
    id: "roles",
    title: "4. Roles and permissions",
    body:
      "CAAMP has four roles — coach, athlete, parent and academy owner. Each role can only view and edit the data allowed by the app's permission model. In particular, parents only see data for children who have accepted the parent link, coaches only see data for their own teams, and academy owners only see data for coaches who have joined their academy.",
  },
  {
    id: "subscriptions",
    title: "5. Subscriptions, trials and cancellation",
    body:
      "Athlete accounts are free forever. Coaches and parents may take out paid subscriptions. Coach Pro includes a 14-day free trial that requires no payment method up front. You can cancel any active subscription at any time from inside the app — after cancellation you keep access until the end of the current billing period.",
  },
  {
    id: "payments",
    title: "6. Payments, taxes and refunds",
    body:
      "Payments are processed by Paddle, our Merchant of Record. Paddle calculates and collects the correct VAT, GST or sales tax for your country and issues an invoice. Refund requests are handled per Paddle's refund policy and applicable local law. CAAMP does not store card or bank details.",
  },
  {
    id: "content",
    title: "7. User-generated content",
    body:
      "You retain ownership of everything you upload to CAAMP (photos, certificates, notes, scores). You grant CAAMP a limited licence to store and process that content only to run the Service. You confirm that you have the right to upload anything you share and that it does not infringe anyone else's rights.",
  },
  {
    id: "acceptable-use",
    title: "8. Acceptable use",
    body:
      "You agree not to (a) reverse-engineer the Service, (b) attempt to bypass the paywall or role restrictions, (c) scrape or bulk-download other users' data, (d) submit falsified tournament certificates, or (e) use CAAMP to harass, defame or endanger any person — especially any minor.",
  },
  {
    id: "termination",
    title: "9. Termination",
    body:
      "You can delete your account at any time from the Settings screen. We may suspend or terminate an account that materially breaches these Terms or applicable law. Upon termination we delete your personal data on the schedule described in the Privacy Policy.",
  },
  {
    id: "warranty",
    title: "10. No warranties",
    body:
      "The Service is provided “as is” and “as available” — we do our best to keep it running and accurate but do not warrant that it will be uninterrupted or error-free. You should not rely on CAAMP as the sole system of record for tax, legal or medical decisions.",
  },
  {
    id: "liability",
    title: "11. Limitation of liability",
    body:
      "To the maximum extent permitted by law, CAAMP is not liable for indirect, incidental, special or consequential damages. Our aggregate liability for any claim relating to the Service will not exceed the amount you paid us in the 12 months before the claim (which is zero for free accounts).",
  },
  {
    id: "changes",
    title: "12. Changes to these Terms",
    body:
      "We may update these Terms from time to time. If a change is material we'll notify you in-app before it takes effect. Continuing to use CAAMP after that means you accept the updated Terms.",
  },
  {
    id: "law",
    title: "13. Governing law",
    body:
      "These Terms are governed by the laws of the country where CAAMP is legally established. If mandatory consumer-protection laws in your own country give you additional rights, nothing in these Terms takes those rights away.",
  },
  {
    id: "disclaimer",
    title: "14. Legal note",
    body:
      "This document is written in plain language for the launch of CAAMP v1. Before public distribution in any specific jurisdiction you should have a qualified local lawyer review and adapt these Terms — especially the sections on taxes, refunds, minors and dispute resolution.",
  },
];

export default function Terms() {
  useEffect(() => {
    document.title = "Terms & Conditions — CAAMP";
  }, []);
  return (
    <div className="min-h-screen bg-[#F4F0E6] text-[#1A2530]">
      <MarketingNav />
      <section className="border-b border-[#E1D9C6] py-16">
        <div className="container-app">
          <p className="chip">Terms &amp; Conditions</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-7xl">
            The ground rules.
          </h1>
          <p className="mt-6 max-w-2xl font-body text-lg text-[#4B5866]">
            One global draft, written in plain language. If your country has stricter consumer or
            data-protection rules, those additional rights apply on top of these terms.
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
                  data-testid={`terms-jump-${s.id}`}
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </aside>
        <div className="space-y-10">
          {sections.map((s) => (
            <article key={s.id} id={s.id} className="scroll-mt-24" data-testid={`terms-section-${s.id}`}>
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
