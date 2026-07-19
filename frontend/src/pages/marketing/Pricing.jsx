import { useMemo, useState } from "react";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";
import { api } from "@/lib/api";
import useSEO from "@/hooks/useSEO";
import { useEffect } from "react";
import { Check, Minus, Plus, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

const COUNTRIES = [
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "DE", label: "Germany" },
  { code: "FR", label: "France" },
  { code: "IN", label: "India" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
  { code: "SG", label: "Singapore" },
  { code: "AE", label: "United Arab Emirates" },
  { code: "JP", label: "Japan" },
  { code: "BR", label: "Brazil" },
  { code: "MX", label: "Mexico" },
  { code: "ZA", label: "South Africa" },
];

const PARENT_PRICE = {
  US: 9.99, GB: 7.99, DE: 8.99, FR: 8.99, IN: 199,
  CA: 12.99, AU: 13.99, SG: 11.99, AE: 29,
  JP: 1180, BR: 29, MX: 179, ZA: 139,
};

function money(sym, cur, amount) {
  const noDecimals = ["JPY"];
  const decimals = noDecimals.includes(cur) ? 0 : 2;
  return `${sym}${amount.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

export default function Pricing() {
  const [country, setCountry] = useState("US");
  const [athletes, setAthletes] = useState(25);
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(true);

  useSEO({
    title: "Pricing — CAAMP Sports Team OS | Free forever for athletes",
    description: "CAAMP pricing in 13 currencies (USD, GBP, EUR, INR, AUD, CAD, SGD, AED, JPY, BRL, MXN, ZAR, NZD). Athletes free forever, Coach Free up to 5 athletes, Coach Pro from 25 athletes with 14-day free trial, Parent Pro to link unlimited children. VAT / GST / sales tax handled by Paddle.",
    keywords: "CAAMP pricing, sports team app pricing, coach subscription, parent subscription, sports academy pricing, Paddle billing, cricket coach pricing, football team subscription",
    path: "/pricing",
  });
  useEffect(() => {
    setLoading(true);
    api
      .get("/pricing", { params: { country, athletes } })
      .then((r) => setPricing(r.data.pricing))
      .catch(() => setPricing(null))
      .finally(() => setLoading(false));
  }, [country, athletes]);

  const clampAthletes = (v) => {
    const n = Number(v);
    if (Number.isNaN(n)) return athletes;
    return Math.max(1, Math.min(500, Math.round(n)));
  };

  const totalStr = useMemo(() => {
    if (!pricing) return "—";
    return money(pricing.symbol, pricing.currency, pricing.subtotal_ex_tax);
  }, [pricing]);

  const startCheckout = () => {
    // Paddle placeholder — real vendor ID / client token slots in here at go-live.
    toast.info("Paddle checkout is scaffolded — real transaction will be enabled once the Paddle vendor is live.");
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] text-[#1A2530]">
      <MarketingNav />

      <section className="border-b border-[#E1D9C6] bg-[#F4F0E6] py-16">
        <div className="container-app">
          <p className="chip">Pricing</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-7xl">
            Simple, local pricing.
          </h1>
          <p className="mt-6 max-w-2xl font-body text-lg text-[#4B5866]">
            One plan per role. Athletes are always free. Coaches pay a monthly fee that scales with team size — with local tax handled by Paddle at checkout.
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#E58A4C]/50 bg-[#FDF3EA] px-4 py-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E58A4C] text-white font-mono text-xs font-bold">β</span>
            <p className="max-w-xl font-body text-sm text-[#1A2530]">
              CAAMP is in its <b>final subscription build phase</b>. You can explore every screen with the demo accounts on the Sign in / Register page — no card required. Paid plans go live shortly.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <label htmlFor="country-select" className="font-head text-sm text-[#4B5866]">
              I&apos;m in
            </label>
            <select
              id="country-select"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              data-testid="pricing-country-select"
              className="input-field !w-auto"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="container-app py-16">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Free plan */}
          <PlanCard
            testid="plan-coach-free"
            badge="Coaches"
            name="Free"
            price="0"
            symbol={pricing?.symbol || "$"}
            currency={pricing?.currency || "USD"}
            period="Forever"
            features={[
              `Up to ${pricing?.free_athletes ?? 5} athletes`,
              "Every tile included",
              "Assistant coaches",
              "Global leaderboard access",
              "No credit card required",
            ]}
            ctaText="Start free"
            ctaTo="/register"
          />

          {/* Pro plan — interactive slider */}
          <div
            data-testid="plan-coach-pro"
            className="tile relative flex flex-col overflow-hidden bg-[#2E7D6B] p-6 text-white lg:col-span-1"
          >
            <div className="absolute right-4 top-4 rounded-full bg-white/15 px-3 py-1 font-mono text-[10px] uppercase tracking-widest">
              Most popular
            </div>
            <span className="w-fit rounded-full border border-white/40 px-3 py-1 font-mono text-xs uppercase tracking-widest text-white/90">
              Coaches
            </span>
            <h3 className="mt-6 font-head text-3xl font-bold">Pro</h3>
            <div className="mt-4">
              {loading || !pricing ? (
                <div className="h-12 w-40 skeleton" />
              ) : (
                <div className="flex items-end gap-2">
                  <span className="font-display text-5xl">{totalStr}</span>
                  <span className="pb-2 font-body text-sm text-white/80">
                    /month · {athletes} athlete{athletes === 1 ? "" : "s"}
                  </span>
                </div>
              )}
              {pricing && (
                <p className="mt-2 font-body text-xs text-white/80">
                  {pricing.tax_note}. 14-day free trial · cancel anytime.
                </p>
              )}
            </div>

            {/* Athlete counter */}
            <div className="mt-6 rounded-2xl bg-white/10 p-4">
              <div className="flex items-center justify-between">
                <p className="font-head text-sm font-bold uppercase tracking-widest text-white/85">
                  Number of athletes
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAthletes((a) => clampAthletes(a - 1))}
                    aria-label="Fewer athletes"
                    data-testid="pricing-athletes-minus"
                    className="grid h-9 w-9 place-items-center rounded-full bg-white/20 hover:bg-white/30"
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={athletes}
                    onChange={(e) => setAthletes(clampAthletes(e.target.value))}
                    data-testid="pricing-athletes-input"
                    className="w-16 rounded-lg bg-white/15 px-2 py-1 text-center font-head text-lg text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={() => setAthletes((a) => clampAthletes(a + 1))}
                    aria-label="More athletes"
                    data-testid="pricing-athletes-plus"
                    className="grid h-9 w-9 place-items-center rounded-full bg-white/20 hover:bg-white/30"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={200}
                value={Math.min(athletes, 200)}
                onChange={(e) => setAthletes(clampAthletes(e.target.value))}
                data-testid="pricing-athletes-slider"
                className="mt-4 w-full accent-white"
              />
              {pricing && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-body text-xs text-white/85">
                  <span>
                    Base ({pricing.athletes_included}):{" "}
                    <b>{money(pricing.symbol, pricing.currency, pricing.base_price)}</b>
                  </span>
                  <span>
                    Extra: <b>{pricing.extra_athletes}</b> × {money(pricing.symbol, pricing.currency, pricing.extra_per_athlete)}
                  </span>
                </div>
              )}
            </div>

            <ul className="mt-6 flex-1 space-y-3">
              {[
                "14-day free trial, no card",
                "Everything in Free",
                "Referral credits (10%)",
                "Insights & PDF/CSV reports",
                "Tournaments & scoring templates",
                "Assistant coaches",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2 font-body text-sm">
                  <Check size={16} className="text-[#E58A4C]" strokeWidth={3} />
                  {f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={startCheckout}
              data-testid="plan-coach-pro-cta"
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-[#E58A4C] px-4 py-3 font-head text-sm font-bold uppercase tracking-wide text-white shadow-soft transition hover:bg-[#D67735]"
            >
              Start 14-day trial <ArrowRight size={16} />
            </button>
            <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-widest text-white/70">
              Checkout by Paddle · placeholder mode
            </p>
          </div>

          {/* Parent plan (fixed for now — placeholder while Paddle isn't live) */}
          <PlanCard
            testid="plan-parent"
            badge="Parents"
            name="Parent"
            price={String(PARENT_PRICE[country] ?? 9.99)}
            symbol={pricing?.symbol || "$"}
            currency={pricing?.currency || "USD"}
            period="/month per parent"
            note={`+ ${pricing?.tax_label || "local tax"} at checkout`}
            features={[
              "Full child progress view",
              "Direct message the coach",
              "Live push notifications",
              "Multiple children",
            ]}
            ctaText="Subscribe"
            ctaTo="/register"
          />
        </div>

        <div className="mt-16 rounded-3xl border border-[#E1D9C6] bg-[#DDEEE9] p-8">
          <h3 className="font-display text-3xl text-[#2E7D6B]">Athletes are always free.</h3>
          <p className="mt-2 max-w-2xl font-body text-base text-[#1A2530]">
            No paid tier. Every athlete feature — including national leaderboards, follows and
            verified tournament history — is unlocked from day one.
          </p>
        </div>

        <div className="mt-10 grid gap-4 text-sm text-[#4B5866] md:grid-cols-2">
          <p>
            Prices are shown per your country. VAT, GST and sales tax are added at checkout by
            Paddle, so what you see here is the pre-tax subtotal.
          </p>
          <p>
            The Pro plan includes {pricing?.athletes_included ?? 25} athletes. Beyond that, each additional
            athlete is priced at {pricing ? money(pricing.symbol, pricing.currency, pricing.extra_per_athlete) : "—"} per
            month, updated live as you move the slider.
          </p>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}

function PlanCard({ badge, name, price, symbol, currency, period, note, features, ctaText, ctaTo, testid }) {
  const formatted = price === "0" ? "0" : `${symbol}${Number(price).toLocaleString(undefined, {minimumFractionDigits: currency === "JPY" ? 0 : 2, maximumFractionDigits: currency === "JPY" ? 0 : 2})}`;
  return (
    <div data-testid={testid} className="tile flex flex-col bg-white p-6 text-[#1A2530]">
      <span className="w-fit rounded-full border border-[#E1D9C6] bg-[#EFEADF] px-3 py-1 font-mono text-xs uppercase tracking-widest text-[#4B5866]">
        {badge}
      </span>
      <h3 className="mt-6 font-head text-3xl font-bold">{name}</h3>
      <div className="mt-4 flex items-end gap-2">
        <span className="font-display text-5xl">{formatted}</span>
        <span className="pb-2 font-body text-sm text-[#4B5866]">{period}</span>
      </div>
      {note && <p className="mt-1 font-body text-xs text-[#4B5866]">{note}</p>}
      <ul className="mt-6 flex-1 space-y-3">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 font-body text-sm">
            <Check size={16} className="text-[#2E7D6B]" strokeWidth={3} /> {f}
          </li>
        ))}
      </ul>
      <Link
        to={ctaTo}
        data-testid={`${testid}-cta`}
        className="btn-outline mt-8 justify-center border-[#2E7D6B] text-[#2E7D6B] hover:bg-[#2E7D6B] hover:text-white"
      >
        {ctaText}
      </Link>
    </div>
  );
}
