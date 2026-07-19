import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { ChevronLeft, Check, X, ShieldCheck, ExternalLink } from "lucide-react";

export default function VerifyHistoryTile() {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/coach/history/pending");
      setPending(data);
    } catch (e) { toast.error("Could not load pending entries"); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const decide = async (id, approve) => {
    try {
      await api.patch(`/coach/history/${id}`, { approve });
      toast.success(approve ? "Verified" : "Declined");
      load();
    } catch (e) { toast.error(e.response?.data?.detail || "Could not update"); }
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Coach · Verify tournament history" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="verify-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <h1 className="mt-4 flex items-center gap-2 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">
          <ShieldCheck size={40} className="text-[#2E7D6B]" /> Verify.
        </h1>
        <p className="mt-2 max-w-2xl font-body text-base text-[#4B5866]">
          Athletes on your teams have self-added past tournaments. Approve entries whose certificate you recognize — approved rows count toward the competitive leaderboard.
        </p>

        {loading ? (
          <div className="mt-6 h-64 skeleton" />
        ) : pending.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#E1D9C6] p-8 text-center">
            <p className="font-head text-lg">Nothing to verify right now.</p>
            <p className="mt-1 font-body text-sm text-[#4B5866]">
              Athletes' self-added tournaments show up here as soon as they submit a certificate.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {pending.map((h) => (
              <div key={h.id} className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid={`verify-row-${h.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs uppercase text-[#4B5866]">{h.sport} · {new Date(h.date).toLocaleDateString()}</p>
                    <h3 className="mt-1 font-display text-2xl leading-none">#{h.placement || "?"} · {h.tournament_name}</h3>
                    <p className="mt-2 font-body text-sm text-[#1A2530]">Submitted by <b>{h.athlete_name}</b></p>
                    {h.note && <p className="mt-1 font-body text-xs text-[#4B5866]">“{h.note}”</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {h.certificate_data_url && (
                      <button type="button" onClick={() => setPreview(h.certificate_data_url)} data-testid={`verify-preview-${h.id}`} className="btn-outline text-sm">
                        <ExternalLink size={14} /> View cert
                      </button>
                    )}
                    <button type="button" onClick={() => decide(h.id, true)} data-testid={`verify-approve-${h.id}`} className="inline-flex items-center gap-1 rounded-xl bg-[#2E7D6B] px-4 py-2 font-head text-sm font-bold uppercase text-white">
                      <Check size={14} /> Approve
                    </button>
                    <button type="button" onClick={() => decide(h.id, false)} data-testid={`verify-decline-${h.id}`} className="inline-flex items-center gap-1 rounded-xl border border-[#E1D9C6] bg-white px-4 py-2 font-head text-sm font-bold uppercase">
                      <X size={14} /> Decline
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {preview && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setPreview(null)}>
            <div className="max-h-[85vh] max-w-3xl overflow-hidden rounded-2xl border border-white bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-[#E1D9C6] p-3">
                <p className="font-head text-sm font-bold">Certificate preview</p>
                <button type="button" onClick={() => setPreview(null)} className="grid h-8 w-8 place-items-center rounded-full border border-[#E1D9C6]"><X size={14} /></button>
              </div>
              {preview.startsWith("data:image") ? (
                <img src={preview} alt="Certificate" className="max-h-[75vh] w-auto" />
              ) : preview.startsWith("data:application/pdf") ? (
                <iframe src={preview} className="h-[75vh] w-[80vw] max-w-3xl" title="Certificate PDF" />
              ) : (
                <div className="p-6 font-body text-sm">Unsupported certificate format.</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
