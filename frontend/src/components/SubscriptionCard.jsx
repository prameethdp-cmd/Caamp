import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import {
  Crown, CircleDollarSign, Users as UsersIcon, Sparkles,
  ChevronDown, ChevronUp, X as XIcon, Check, ExternalLink, ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api";

const formatMoney = (symbol, currency, value) => {
  const n = typeof value === "number" ? value : parseFloat(value || 0);
  if (currency === "JPY" || currency === "INR") return `${symbol}${Math.round(n).toLocaleString()}`;
  return `${symbol}${n.toFixed(2)}`;
};

export default function SubscriptionCard({ role, onCurrentChange }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showPlans, setShowPlans] = useState(false);
  const [athletes, setAthletes] = useState(25);

  const load = async () => {
    try {
      const r = await api.get("/subscription");
      setData(r.data);
      if (r.data.current?.athletes_purchased) setAthletes(r.data.current.athletes_purchased);
      if (onCurrentChange) onCurrentChange(r.data.current);
    } catch (e) { /* ignore */ }
  };
  useEffect(() => { load(); }, []);

  if (!data) return null;
  const cur = data.current || {};
  const isPaid = cur.plan && cur.plan !== "free";
  const isCancelled = cur.status === "cancelled";
  const isCoach = role === "coach";
  const isParent = role === "parent";
  if (!isCoach && !isParent) return null;

  const proKey = isCoach ? "coach_pro" : "parent_pro";
  const freeKey = isCoach ? "coach_free" : "parent_free";
  const proPlan = data.catalog[proKey];
  const freePlan = data.catalog[freeKey];
  const dynamicPro = isCoach && proPlan
    ? { ...proPlan, subtotal_ex_tax: proPlan.base_price + Math.max(0, athletes - proPlan.athletes_included) * proPlan.extra_per_athlete }
    : proPlan;

  const subscribe = async (plan, athletes_purchased) => {
    setBusy(true);
    try {
      await api.post("/subscription/subscribe", { plan, athletes_purchased });
      toast.success(plan === "free" ? "Downgraded to Free" : "Subscribed — 14-day free trial started");
      await load();
      setShowPlans(false);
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

  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="subscription-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#2E7D6B]">
            <Crown size={14} /> Subscription
          </p>
          <h3 className="mt-1 font-display text-2xl leading-none" data-testid="subscription-current-plan">
            {isPaid ? (isCoach ? "Coach · Pro" : "Parent · Pro") : (isCoach ? "Coach · Free" : "Parent · Free")}
          </h3>
          {isPaid && cur.status === "trialing" && (
            <p className="mt-1 font-mono text-xs uppercase text-[#E58A4C]" data-testid="subscription-trial-badge">
              Trial ends {cur.trial_ends_at ? new Date(cur.trial_ends_at).toLocaleDateString() : "—"}
            </p>
          )}
          {isCancelled && (
            <p className="mt-1 font-mono text-xs uppercase text-[#4B5866]" data-testid="subscription-cancelled-badge">
              Cancelled · access until {cur.renews_at ? new Date(cur.renews_at).toLocaleDateString() : "cycle end"}
            </p>
          )}
        </div>
        <Link to="/pricing" data-testid="subscription-pricing-link" className="inline-flex items-center gap-1 rounded-full border border-[#E1D9C6] px-3 py-1 font-mono text-[10px] uppercase text-[#4B5866] hover:border-[#2E7D6B]">
          <ExternalLink size={12} /> Pricing
        </Link>
      </div>

      {/* Coach — capacity control (only on Pro, not cancelled) */}
      {isCoach && isPaid && !isCancelled && dynamicPro && (
        <div className="mt-4 rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-4" data-testid="subscription-capacity-card">
          <div className="flex items-center justify-between">
            <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#4B5866]">
              <UsersIcon size={14} /> Athletes included
            </p>
            <p className="font-display text-xl" data-testid="subscription-athletes-count">{athletes}</p>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button type="button" data-testid="subscription-athletes-minus" disabled={athletes <= dynamicPro.athletes_included} onClick={() => setAthletes((a) => Math.max(dynamicPro.athletes_included, a - 5))} className="grid h-9 w-9 place-items-center rounded-xl border border-[#E1D9C6] bg-white disabled:opacity-40"><ChevronDown size={14} /></button>
            <input
              type="range"
              min={dynamicPro.athletes_included}
              max={500}
              step={5}
              value={athletes}
              onChange={(e) => setAthletes(parseInt(e.target.value, 10))}
              data-testid="subscription-athletes-range"
              className="flex-1 accent-[#2E7D6B]"
            />
            <button type="button" data-testid="subscription-athletes-plus" onClick={() => setAthletes((a) => Math.min(500, a + 5))} className="grid h-9 w-9 place-items-center rounded-xl border border-[#E1D9C6] bg-white"><ChevronUp size={14} /></button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs uppercase text-[#4B5866]">
              New monthly total{" "}
              <span className="font-display text-lg text-[#1A2530]" data-testid="subscription-price-preview">
                {formatMoney(dynamicPro.symbol, dynamicPro.currency, dynamicPro.subtotal_ex_tax)}
              </span>
              <span className="ml-1 lowercase">/ mo · {dynamicPro.tax_note}</span>
            </p>
            <button
              type="button"
              onClick={changeCapacity}
              disabled={busy || athletes === (cur.athletes_purchased || 25)}
              data-testid="subscription-apply-capacity"
              className="btn-primary text-xs"
            >
              {athletes > (cur.athletes_purchased || 25) ? "Upgrade capacity" : athletes < (cur.athletes_purchased || 25) ? "Downgrade capacity" : "Apply"}
            </button>
          </div>
        </div>
      )}

      {/* Free-tier CTA */}
      {!isPaid && (
        <div className="mt-4 rounded-xl border border-dashed border-[#E58A4C] bg-[#FDF3EA] p-4" data-testid="subscription-upsell-card">
          <p className="font-head text-sm font-bold uppercase text-[#E58A4C]">
            <Sparkles size={14} className="mr-1 inline" /> Get {isCoach ? "Coach Pro" : "Parent Pro"} — 14-day free trial
          </p>
          <p className="mt-1 font-body text-sm text-[#4B5866]">
            {isCoach
              ? "Unlock unlimited teams, custom scoring templates and priority support. Scale from 25 to 500 athletes any time."
              : "Link unlimited children, see cross-child schedules and get sport-specific insights across every child's progress."}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowPlans((v) => !v)} data-testid="subscription-choose-plan" className="btn-primary text-sm">
              {showPlans ? "Hide plans" : "Choose a plan"}
            </button>
            <Link to="/pricing" className="btn-outline text-sm"><ExternalLink size={14} /> See full pricing</Link>
          </div>
        </div>
      )}

      {/* Cancel button */}
      {isPaid && !isCancelled && (
        <button
          type="button"
          onClick={cancel}
          disabled={busy}
          data-testid="subscription-cancel"
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#4B5866] bg-white px-4 py-2 font-head text-xs font-bold uppercase text-[#4B5866] transition hover:border-red-400 hover:text-red-500"
        >
          <XIcon size={14} /> Cancel subscription
        </button>
      )}

      {/* Reactivate (subscribed then cancelled) */}
      {isCancelled && (
        <button
          type="button"
          onClick={() => subscribe(isCoach ? "pro" : "parent_pro", isCoach ? athletes : undefined)}
          disabled={busy}
          data-testid="subscription-reactivate"
          className="mt-4 btn-primary text-sm"
        >
          <Crown size={14} /> Reactivate {isCoach ? "Coach Pro" : "Parent Pro"}
        </button>
      )}

      {/* Plan cards (upgrade flow) */}
      {showPlans && (
        <div className="mt-4 grid gap-3 border-t border-[#E1D9C6] pt-4 md:grid-cols-2" data-testid="subscription-plan-picker">
          <PlanCard
            testid="plan-free"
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
            testid={isCoach ? "plan-coach-pro" : "plan-parent-pro"}
            label={proPlan.label}
            price={proPlan.subtotal_ex_tax ?? proPlan.price}
            symbol={proPlan.symbol}
            currency={proPlan.currency}
            perAthlete={isCoach ? { extra: proPlan.extra_per_athlete, included: proPlan.athletes_included } : null}
            features={proPlan.features}
            highlight
            active={isPaid}
            trialDays={14}
            onSelect={() => subscribe(isCoach ? "pro" : "parent_pro", isCoach ? Math.max(athletes, proPlan.athletes_included) : undefined)}
            busy={busy}
            taxNote={proPlan.tax_note}
          />
        </div>
      )}

      <p className="mt-4 flex items-center gap-2 font-mono text-[10px] uppercase text-[#4B5866]">
        <ShieldCheck size={12} /> Real billing via Paddle activates at go-live — this screen persists your plan for demo purposes.
      </p>
    </div>
  );
}

function PlanCard({ testid, label, price, symbol, currency, features, active, highlight, onSelect, busy, trialDays, taxNote, perAthlete }) {
  return (
    <div
      data-testid={testid}
      className={`relative rounded-2xl border p-4 shadow-soft ${highlight ? "border-[#E58A4C] bg-[#FDF3EA]" : "border-[#E1D9C6] bg-white"}`}
    >
      {highlight && (
        <span className="absolute -top-3 right-3 rounded-full bg-[#E58A4C] px-2 py-0.5 font-mono text-[10px] uppercase text-white">Recommended</span>
      )}
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">{label}</p>
      <p className="mt-1 font-display text-3xl leading-none">
        {price === 0 ? "Free" : `${formatMoney(symbol || "$", currency || "USD", price)}`}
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
      <button
        type="button"
        disabled={busy || active}
        onClick={onSelect}
        data-testid={`${testid}-select`}
        className={`mt-3 w-full ${highlight ? "btn-primary" : "btn-outline"} text-sm`}
      >
        {active ? "Current plan" : price === 0 ? "Switch to Free" : <><CircleDollarSign size={14} /> Start free trial</>}
      </button>
      {taxNote && <p className="mt-2 font-mono text-[10px] uppercase text-[#4B5866]">{taxNote}</p>}
    </div>
  );
}
