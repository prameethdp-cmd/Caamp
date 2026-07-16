import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Share2, Copy, Users } from "lucide-react";

export default function ReferralCard() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get("/referral/summary").then((r) => setData(r.data)).catch(() => {}); }, []);
  if (!data) return null;

  const copyLink = () => {
    try { navigator.clipboard.writeText(data.link); toast.success("Referral link copied"); }
    catch { toast.info(data.link); }
  };

  const share = async () => {
    const shareData = {
      title: "CAAMP — Sports Team OS",
      text: "I coach with CAAMP — try it free. Every athlete feature is unlimited.",
      url: data.link,
    };
    if (navigator.share) {
      try { await navigator.share(shareData); return; } catch { /* fall through */ }
    }
    copyLink();
  };

  return (
    <div className="rounded-2xl border border-[#2E7D6B]/30 bg-[#DDEEE9] p-4 shadow-soft" data-testid="referral-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#2E7D6B]">Earn credits</p>
          <p className="mt-1 font-head text-lg font-bold text-[#1A2530]">
            Invite coaches — get {data.credit_pct}% credit
          </p>
          <p className="mt-1 font-body text-xs text-[#4B5866]">
            Your code: <span className="font-mono font-bold">{data.code}</span> · <Users size={12} className="inline" /> {data.referred_count} referred · Balance: {data.credit_balance}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={copyLink} data-testid="referral-copy" className="inline-flex items-center gap-1 rounded-xl border border-[#2E7D6B] bg-white px-3 py-2 font-head text-xs font-bold uppercase text-[#2E7D6B]">
            <Copy size={12} /> Copy link
          </button>
          <button type="button" onClick={share} data-testid="referral-share" className="inline-flex items-center gap-1 rounded-xl bg-[#2E7D6B] px-3 py-2 font-head text-xs font-bold uppercase text-white">
            <Share2 size={12} /> Share
          </button>
        </div>
      </div>
    </div>
  );
}
