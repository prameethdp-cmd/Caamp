import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ChevronLeft, Crown, Users as UsersIcon, ChevronDown, ChevronUp, Check,
  Sparkles, CircleDollarSign, Copy, Gift, X as XIcon, Share2, ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { useAuth } from "@/context/AuthContext";

const formatMoney = (symbol, currency, value) => {
  const n = typeof value === "number" ? value : parseFloat(value || 0);
  if (currency === "JPY" || currency === "INR") return `${symbol}${Math.round(n).toLocaleString()}`;
  return `${symbol}${n.toFixed(2)}`;
};

export default function SubscriptionPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [athletes, setAthletes] = useState(25);
  const [referral, setReferral] = useState(null);

  const isCoach = user?.role === "coach";
  const isParent = user?.role === "parent";
  const proKey = isCoach ? "coach_pro" : "parent_pro";
  const freeKey = isCoach ? "coach_free" : "parent_free";

  const load = async () => {
    try {
      const r = await api.get("/subscription");
      setData(r.data);
      if (r.data.current?.athletes_purchased) setAthletes(r.data.current.athletes_purchased);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    if (!user) return;
    if (!isCoach && !isParent) { nav("/app/profile"); return; }
    load();
    if (isCoach) {
      api.get("/referral/summary").then((r) => setReferral(r.data)).catch(() => setReferral(null));
    }
  }, [user, isCoach, isParent, nav]);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
        <AppHeader subtitle="Subscription" />
        <div className="container-app py-6"><div className="h-96 skeleton" /></div>
      </div>
    );
  }

  const cur = data.current || {};
  const proPlan = data.catalog[proKey];
  const freePlan = data.catalog[freeKey];
  const isPaid = cur.plan && cur.plan !== "free";
  const isCancelled = cur.status === "cancelled";
  const dynamicPro = isCoach && proPlan
    ? { ...proPlan, subtotal_ex_tax: proPlan.base_price + Math.max(0, athletes - proPlan.athletes_included) * proPlan.extra_per_athlete }
    : proPlan;

  const subscribe = async (plan, athletes_purchased) => {
    setBusy(true);
    try {
      await api.post("/subscription/subscribe", { plan, athletes_purchased });
      toast.success(plan === "free" ? "Downgraded to Free" : "Subscribed — 14-day free trial started");
      await load();
    } catch (e) { toast.error(e.response?.data?.detail || "Could not update subscription"); }
    setBusy(false);
  };

  const changeCapacity = async () => {
    setBusy(true);
    try {
      await api.post("/subscription/change-athletes", { athletes_purchased: athletes });
      toast.success(`Athlete capacity updated to ${athletes}`);
      await load();
    } catch (e) { toast.error(e.response?.data?.detail || "Could not change capacity"); }
    setBusy(false);
  };

  const cancel = async () => {
    if (!window.confirm("Cancel subscription? You keep access until the end of your current billing cycle.")) return;
    setBusy(true);
    try {
      await api.post("/subscription/cancel");
      toast.success("Subscription cancelled — you still have access until the cycle ends.");
      await load();
    } catch (e) { toast.error(e.response?.data?.detail || "Could not cancel"); }
    setBusy(false);
  };

  const copyRef = async () => {
    if (!referral?.link) return;
    try { await navigator.clipboard.writeText(referral.link); toast.success("Referral link copied"); }
    catch { toast.info(`Link: ${referral.link}`); }
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Subscription" />
      <div className="container-app py-6">
        <button type="button" onClick={() => nav("/app/profile")} className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="sub-back">
          <ChevronLeft size={16} /> Back to profile
        </button>

        <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Subscription.</h1>
        <p className="mt-2 max-w-2xl font-body text-base text-[#4B5866]">
          Manage your plan, scale athlete capacity, redeem referral credits and invite fellow coaches.
        </p>

        {/* CURRENT PLAN CARD */}
        <section className="mt-6 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid="sub-current-plan-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#2E7D6B]">
                <Crown size={14} /> Current plan
              </p>
              <h2 className="mt-1 font-display text-3xl leading-none">
                {isPaid ? (isCoach ? "Coach · Pro" : "Parent · Pro") : (isCoach ? "Coach · Free" : "Parent · Free")}
              </h2>
              {isPaid && cur.status === "trialing" && (
                <p className="mt-2 font-mono text-xs uppercase text-[#E58A4C]">Trial ends {cur.trial_ends_at ? new Date(cur.trial_ends_at).toLocaleDateString() : "—"}</p>
              )}
              {isCancelled && (
                <p className="mt-2 font-mono text-xs uppercase text-[#4B5866]" data-testid="sub-cancelled-badge">
                  Cancelled · access until {cur.renews_at ? new Date(cur.renews_at).toLocaleDateString() : "cycle end"}
                </p>
              )}
              {isCoach && isPaid && (
                <p className="mt-2 font-body text-sm text-[#4B5866]">
                  {cur.athletes_purchased} athletes on plan · renews {cur.renews_at ? new Date(cur.renews_at).toLocaleDateString() : "—"}
                </p>
              )}
            </div>
            {isPaid && !isCancelled && (
              <button type="button" onClick={cancel} disabled={busy} data-testid="sub-cancel" className="inline-flex items-center gap-2 rounded-full border border-[#4B5866] bg-white px-4 py-2 font-head text-xs font-bold uppercase text-[#4B5866] transition hover:border-red-400 hover:text-red-500">
                <XIcon size={14} /> Cancel subscription
              </button>
            )}
            {isCancelled && (
              <button type="button" onClick={() => subscribe(isCoach ? "pro" : "parent_pro", isCoach ? athletes : undefined)} disabled={busy} data-testid="sub-reactivate" className="btn-primary text-sm">
                <Crown size={14} /> Reactivate
              </button>
            )}
          </div>
        </section>

        {/* COACH — ATHLETE SLIDER */}
        {isCoach && isPaid && !isCancelled && (
          <section className="mt-4 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid="sub-capacity-card">
            <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#4B5866]">
              <UsersIcon size={14} /> Athlete capacity
            </p>
            <h3 className="mt-1 font-display text-2xl">Scale up or down any time</h3>
            <div className="mt-4 flex items-center gap-3">
              <button type="button" data-testid="sub-athletes-minus" disabled={athletes <= dynamicPro.athletes_included} onClick={() => setAthletes((a) => Math.max(dynamicPro.athletes_included, a - 5))} className="grid h-11 w-11 place-items-center rounded-xl border border-[#E1D9C6] bg-white disabled:opacity-40"><ChevronDown size={16} /></button>
              <input type="range" min={dynamicPro.athletes_included} max={500} step={5} value={athletes} onChange={(e) => setAthletes(parseInt(e.target.value, 10))} data-testid="sub-athletes-range" className="flex-1 accent-[#2E7D6B]" />
              <button type="button" data-testid="sub-athletes-plus" onClick={() => setAthletes((a) => Math.min(500, a + 5))} className="grid h-11 w-11 place-items-center rounded-xl border border-[#E1D9C6] bg-white"><ChevronUp size={16} /></button>
              <span className="min-w-[3ch] text-right font-display text-3xl" data-testid="sub-athletes-count">{athletes}</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-xs uppercase text-[#4B5866]">
                New monthly total{" "}
                <span className="font-display text-xl text-[#1A2530]" data-testid="sub-price-preview">
                  {formatMoney(dynamicPro.symbol, dynamicPro.currency, dynamicPro.subtotal_ex_tax)}
                </span>
                <span className="ml-1 lowercase">/ mo · {dynamicPro.tax_note}</span>
              </p>
              <button type="button" onClick={changeCapacity} disabled={busy || athletes === (cur.athletes_purchased || 25)} data-testid="sub-apply-capacity" className="btn-primary text-sm">
                {athletes > (cur.athletes_purchased || 25) ? "Upgrade capacity" : athletes < (cur.athletes_purchased || 25) ? "Downgrade capacity" : "Apply"}
              </button>
            </div>
          </section>
        )}

        {/* PLAN PICKER — always visible */}
        <section className="mt-4 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid="sub-plan-picker">
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#4B5866]">
            <Sparkles size={14} /> Available plans
          </p>
          <h3 className="mt-1 font-display text-2xl">Choose or switch plan</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <PlanCard
              testid="sub-plan-free"
              label={freePlan.label}
              price={0}
              symbol={freePlan.symbol || "$"}
              currency={freePlan.currency || "USD"}
              features={freePlan.features}
              active={cur.plan === "free"}
              onSelect={() => subscribe("free", isCoach ? freePlan.athletes_included : undefined)}
              busy={busy}
            />
            <PlanCard
              testid={isCoach ? "sub-plan-coach-pro" : "sub-plan-parent-pro"}
              label={proPlan.label}
              price={dynamicPro.subtotal_ex_tax ?? dynamicPro.price ?? proPlan.price}
              symbol={proPlan.symbol}
              currency={proPlan.currency}
              perAthlete={isCoach ? { extra: proPlan.extra_per_athlete, included: proPlan.athletes_included } : null}
              features={proPlan.features}
              highlight
              active={isPaid && !isCancelled}
              trialDays={14}
              onSelect={() => subscribe(isCoach ? "pro" : "parent_pro", isCoach ? Math.max(athletes, proPlan.athletes_included) : undefined)}
              busy={busy}
              taxNote={proPlan.tax_note}
            />
          </div>
        </section>

        {/* REFERRAL SUMMARY — coach only */}
        {isCoach && referral && (
          <section className="mt-4 rounded-2xl border-2 border-dashed border-[#E58A4C] bg-[#FDF3EA] p-6 shadow-soft" data-testid="sub-referral-card">
            <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#E58A4C]">
              <Gift size={14} /> Referral credits
            </p>
            <h3 className="mt-1 font-display text-2xl">Refer a coach, save on your plan</h3>
            <p className="mt-1 max-w-2xl font-body text-sm text-[#4B5866]">
              You earn <span className="font-bold">{referral.credit_pct}% credit</span> off every referred coach&apos;s first billed month. Credits automatically apply to your next invoice.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#E1D9C6] bg-white p-4">
                <p className="font-mono text-xs uppercase text-[#4B5866]">Coaches referred</p>
                <p className="mt-1 font-display text-3xl" data-testid="sub-referral-count">{referral.referred_count}</p>
              </div>
              <div className="rounded-xl border border-[#E1D9C6] bg-white p-4">
                <p className="font-mono text-xs uppercase text-[#4B5866]">Credit balance</p>
                <p className="mt-1 font-display text-3xl text-[#2E7D6B]" data-testid="sub-referral-balance">
                  {formatMoney(proPlan.symbol || "$", proPlan.currency || "USD", referral.credit_balance || 0)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E1D9C6] bg-white p-4">
                <p className="font-mono text-xs uppercase text-[#4B5866]">Your ref code</p>
                <p className="mt-1 font-display text-3xl tracking-widest" data-testid="sub-referral-code">{referral.code}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button type="button" onClick={copyRef} data-testid="sub-referral-copy" className="btn-primary text-sm">
                <Copy size={14} /> Copy referral link
              </button>
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Join me on CAAMP with my referral link: ${referral.link}`)}`}
                target="_blank" rel="noopener noreferrer" data-testid="sub-referral-share"
                className="btn-outline text-sm"
              >
                <Share2 size={14} /> Share on WhatsApp
              </a>
              <Link to="/register" data-testid="sub-referral-invite" className="btn-outline text-sm">
                Refer a coach directly
              </Link>
            </div>
            <p className="mt-3 font-mono text-[10px] uppercase text-[#4B5866]">
              {referral.link}
            </p>
          </section>
        )}

        <p className="mt-6 flex items-center gap-2 font-mono text-[10px] uppercase text-[#4B5866]">
          <ShieldCheck size={12} /> Real billing via Paddle activates at go-live — this page persists your plan for demo purposes.
        </p>
      </div>
    </div>
  );
}

function PlanCard({ testid, label, price, symbol, currency, features, active, highlight, onSelect, busy, trialDays, taxNote, perAthlete }) {
  return (
    <div
      data-testid={testid}
      className={`relative rounded-2xl border p-5 shadow-soft ${highlight ? "border-[#E58A4C] bg-[#FDF3EA]" : "border-[#E1D9C6] bg-white"}`}
    >
      {highlight && (
        <span className="absolute -top-3 right-3 rounded-full bg-[#E58A4C] px-3 py-0.5 font-mono text-[10px] uppercase text-white">Recommended</span>
      )}
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">{label}</p>
      <p className="mt-1 font-display text-4xl leading-none">
        {price === 0 ? "Free" : formatMoney(symbol || "$", currency || "USD", price)}
        {price !== 0 && <span className="ml-1 align-baseline font-mono text-xs uppercase text-[#4B5866]">/ mo</span>}
      </p>
      {perAthlete && (
        <p className="mt-1 font-mono text-[10px] uppercase text-[#4B5866]">
          Includes {perAthlete.included} athletes · {formatMoney(symbol, currency, perAthlete.extra)} per extra athlete
        </p>
      )}
      {trialDays && price !== 0 && (
        <p className="mt-1 inline-block rounded-full bg-[#DDEEE9] px-2 py-0.5 font-mono text-[10px] uppercase text-[#2E7D6B]">{trialDays}-day free trial</p>
      )}
      <ul className="mt-3 space-y-1">
        {features.map((f) => (
          <li key={f} className="flex gap-2 font-body text-xs text-[#4B5866]"><Check size={12} className="mt-0.5 shrink-0 text-[#2E7D6B]" />{f}</li>
        ))}
      </ul>
      <button type="button" disabled={busy || active} onClick={onSelect} data-testid={`${testid}-select`} className={`mt-4 w-full ${highlight ? "btn-primary" : "btn-outline"} text-sm`}>
        {active ? "Current plan" : price === 0 ? "Switch to Free" : <><CircleDollarSign size={14} /> Start free trial</>}
      </button>
      {taxNote && <p className="mt-2 font-mono text-[10px] uppercase text-[#4B5866]">{taxNote}</p>}
    </div>
  );
}
