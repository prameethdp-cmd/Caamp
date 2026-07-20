import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Crown, ExternalLink, ArrowRight, Lock } from "lucide-react";
import { api } from "@/lib/api";

/**
 * Slim summary card on the profile. Shows the CURRENT plan + a single
 * "Upgrade" / "Manage subscription" CTA that deep-links to /app/subscription
 * where all controls (athlete slider, plan picker, referral credits,
 * refer-a-coach link, cancel) live.
 */
export default function SubscriptionCard({ role }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      try { const r = await api.get("/subscription"); setData(r.data); } catch (e) { /* ignore */ }
    })();
  }, []);

  if (!data) return null;
  const cur = data.current || {};
  const isCoach = role === "coach";
  const isParent = role === "parent";
  if (!isCoach && !isParent) return null;

  const isPaid = cur.plan && cur.plan !== "free";
  const isCancelled = cur.status === "cancelled";

  const planLabel = isPaid
    ? (isCoach ? "Coach · Pro" : "Parent · Pro")
    : (isCoach ? "Coach · Free" : "Parent · Free");

  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="subscription-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#2E7D6B]">
            <Crown size={14} /> Subscription
          </p>
          <h3 className="mt-1 font-display text-2xl leading-none" data-testid="subscription-current-plan">
            {planLabel}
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
          {isCoach && isPaid && cur.athletes_purchased && (
            <p className="mt-2 font-mono text-xs uppercase text-[#4B5866]" data-testid="subscription-current-athletes">
              {cur.athletes_purchased} athletes on your plan
            </p>
          )}
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#DDEEE9] px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-[#2E7D6B]">
          <Lock size={10} /> Only you see this
        </span>
      </div>

      <Link
        to="/app/subscription"
        data-testid={isPaid ? "subscription-manage-cta" : "subscription-upgrade-cta"}
        className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 font-head text-sm font-bold uppercase shadow-soft transition ${
          isPaid
            ? "border-[#E1D9C6] bg-[#FAFAF3] text-[#1A2530] hover:border-[#2E7D6B]"
            : "border-[#2E7D6B] bg-[#2E7D6B] text-white hover:bg-[#256257]"
        }`}
      >
        {isPaid ? <>Manage subscription <ArrowRight size={16} /></> : <><Crown size={16} /> Upgrade to Pro</>}
      </Link>
      <Link to="/pricing" data-testid="subscription-pricing-link" className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-[#4B5866] hover:text-[#2E7D6B]">
        <ExternalLink size={11} /> See public pricing
      </Link>
    </div>
  );
}
