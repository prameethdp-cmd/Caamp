import { useEffect, useState } from "react";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";
import { api } from "@/lib/api";
import { Check } from "lucide-react";

const COUNTRIES = [
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "DE", label: "Germany" },
  { code: "FR", label: "France" },
  { code: "IN", label: "India" },
  { code: "BR", label: "Brazil" },
  { code: "AU", label: "Australia" },
  { code: "CA", label: "Canada" },
  { code: "JP", label: "Japan" },
  { code: "ZA", label: "South Africa" },
  { code: "MX", label: "Mexico" },
  { code: "AE", label: "UAE" },
  { code: "SG", label: "Singapore" },
];

export default function Pricing() {
  const [country, setCountry] = useState("US");
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Pricing — CAAMP";
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get("/pricing", { params: { country } })
      .then((r) => setPricing(r.data))
      .catch(() => setPricing(null))
      .finally(() => setLoading(false));
  }, [country]);

  return (
    <div className="min-h-screen bg-white text-black">
      <MarketingNav />
      <section className="border-b-2 border-black bg-[#050505] py-16 text-white">
        <div className="container-app">
            <p className="font-mono text-xs uppercase tracking-widest text-[#CCFF00]">Pricing</p>
            <h1 className="mt-4 font-display text-6xl leading-none sm:text-8xl">FAIR EVERYWHERE.</h1>
            <p className="mt-6 max-w-2xl font-body text-lg text-zinc-300">
              Not a straight currency conversion — CAAMP prices are cost-of-living
              adjusted so coaches everywhere can actually afford them.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <label htmlFor="country-select" className="font-head text-sm uppercase tracking-widest text-zinc-300">
                I&apos;m in
              </label>
            <select
              id="country-select"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              data-testid="pricing-country-select"
              className="border-2 border-white bg-transparent px-4 py-2 font-head text-sm font-bold uppercase text-white"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code} className="text-black">
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="container-app py-16">
        {loading || !pricing ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 border-2 border-black bg-zinc-100 skeleton" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            <PlanCard
              testid="plan-coach-free"
              badge="Coaches"
              name="Free"
              price={`${pricing.symbol}0`}
              period="Forever"
              features={[
                "Up to 5 athletes total",
                "Every tile included",
                "Assistant coaches",
                "Global leaderboard access",
              ]}
              cta="Start free"
            />
            <PlanCard
              testid="plan-coach-pro"
              highlight
              badge="Coaches"
              name="Pro"
              price={`${pricing.symbol}${pricing.coach.base_price.toFixed(2)}`}
              period={`/month · up to ${pricing.coach.base_athletes} athletes`}
              extra={`+ ${pricing.symbol}${pricing.coach.extra_per_athlete.toFixed(2)}/athlete beyond ${pricing.coach.base_athletes}`}
              features={[
                `${pricing.coach.trial_days}-day free trial`,
                "Everything in Free",
                "Referral credits (10%)",
                "Insights & reports (CSV + PDF)",
                "Tournaments & scoring templates",
              ]}
              cta="Start 45-day trial"
            />
            <PlanCard
              testid="plan-parent"
              badge="Parents"
              name="Parent"
              price={`${pricing.symbol}${pricing.parent.price.toFixed(2)}`}
              period="/month per parent"
              features={[
                "Full child progress view",
                "Direct message coach",
                "Live push notifications",
                "Multiple children",
              ]}
              cta="Subscribe"
            />
          </div>
        )}
        {pricing?.note && (
          <p className="mt-8 max-w-3xl font-body text-sm text-black/60">{pricing.note}</p>
        )}
        <div className="mt-16 border-2 border-black bg-[#CCFF00] p-8 shadow-brutal">
          <h3 className="font-display text-3xl">ATHLETES ARE ALWAYS FREE.</h3>
          <p className="mt-2 max-w-2xl font-body text-base">
            No paid tier, no hidden lock-outs. Every athlete feature — including full national
            leaderboards — is unrestricted.
          </p>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}

function PlanCard({ badge, name, price, period, extra, features, cta, highlight, testid }) {
  return (
    <div
      data-testid={testid}
      className={`flex flex-col border-2 border-black p-6 shadow-brutal ${
        highlight ? "bg-black text-white" : "bg-white text-black"
      }`}
    >
      <span
        className={`inline-flex w-fit border-2 px-3 py-1 font-mono text-xs uppercase tracking-widest ${
          highlight ? "border-[#CCFF00] text-[#CCFF00]" : "border-black text-black"
        }`}
      >
        {badge}
      </span>
      <h3 className="mt-6 font-head text-3xl font-bold">{name}</h3>
      <div className="mt-4 flex items-end gap-2">
        <span className="font-display text-5xl">{price}</span>
        <span className={`pb-2 font-body text-sm ${highlight ? "text-zinc-400" : "text-black/60"}`}>{period}</span>
      </div>
      {extra && (
        <p className={`mt-2 font-body text-xs ${highlight ? "text-zinc-400" : "text-black/60"}`}>{extra}</p>
      )}
      <ul className="mt-6 flex-1 space-y-3">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 font-body text-sm">
            <Check size={16} className={highlight ? "text-[#CCFF00]" : "text-black"} strokeWidth={3} />
            {f}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className={`mt-8 border-2 px-4 py-3 font-head text-sm font-bold uppercase transition ${
          highlight
            ? "border-[#CCFF00] bg-[#CCFF00] text-black shadow-brutal-lime active:translate-x-1 active:translate-y-1 active:shadow-none"
            : "border-black bg-white text-black hover:bg-black hover:text-white"
        }`}
        onClick={() => (window.location.href = "/register")}
        data-testid={`${testid}-cta`}
      >
        {cta}
      </button>
    </div>
  );
}
