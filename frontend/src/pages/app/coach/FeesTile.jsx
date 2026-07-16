import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import InfoTip from "@/components/InfoTip";
import { toast } from "sonner";
import { ChevronLeft, Plus, Check, X } from "lucide-react";

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "BRL", "CAD", "AUD", "JPY", "ZAR", "MXN", "AED", "SGD", "PLN"];

function currentPeriod() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function FeesTile() {
  const [params] = useSearchParams();
  const teamId = params.get("team");
  const [fees, setFees] = useState([]);
  const [roster, setRoster] = useState([]);
  const [creating, setCreating] = useState(false);
  const [athleteId, setAthleteId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [period, setPeriod] = useState(currentPeriod());

  const load = async () => {
    if (!teamId) return;
    try {
      const [f, r] = await Promise.all([
        api.get("/fees", { params: { team_id: teamId } }),
        api.get(`/teams/${teamId}/roster`),
      ]);
      setFees(f.data);
      setRoster(r.data.members);
      if (r.data.members[0]) setAthleteId((prev) => prev || r.data.members[0].id);
    } catch (e) {
      toast.error("Could not load fees");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId]);

  const create = async (e) => {
    e.preventDefault();
    if (!athleteId || !amount) return;
    try {
      await api.post("/fees", {
        team_id: teamId,
        athlete_id: athleteId,
        amount: Number(amount),
        currency,
        period,
      });
      toast.success("Fee recorded");
      setAmount("");
      setCreating(false);
      await load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not add fee");
    }
  };

  const togglePaid = async (fee) => {
    try {
      await api.patch(`/fees/${fee.id}`, { paid: !fee.paid, paid_at: null });
      await load();
    } catch (e) {
      toast.error("Could not update fee");
    }
  };

  const nameOf = (aid) => roster.find((m) => m.id === aid)?.name || aid.slice(0, 6);

  return (
    <div className="min-h-screen bg-white pb-safe">
      <AppHeader subtitle="Coach · Fees" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold uppercase" data-testid="fees-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-5xl leading-none sm:text-7xl">FEES.</h1>
            <InfoTip label="Track who has paid, how much and when — in whatever currency is standard for you." testid="fees-heading-info" />
          </div>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            data-testid="fees-new"
            className="inline-flex items-center gap-2 border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white px-4 py-3 font-head text-sm font-bold uppercase shadow-soft"
          >
            <Plus size={16} /> Record fee
          </button>
        </div>

        {!teamId ? (
          <p className="mt-6">Select a team from the dashboard first.</p>
        ) : (
          <>
            {creating && (
              <form onSubmit={create} className="mt-6 border border-[#E1D9C6] rounded-2xl p-6 shadow-soft">
                <div className="grid gap-3 md:grid-cols-4">
                  <label className="block md:col-span-2">
                    <span className="font-head text-xs font-bold uppercase tracking-widest">Athlete</span>
                    <select
                      value={athleteId}
                      onChange={(e) => setAthleteId(e.target.value)}
                      data-testid="fees-athlete"
                      className="mt-1 w-full border border-[#E1D9C6] px-3 py-3"
                    >
                      {roster.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="font-head text-xs font-bold uppercase tracking-widest">Amount</span>
                    <input
                      required
                      type="number"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      data-testid="fees-amount"
                      className="mt-1 w-full border border-[#E1D9C6] px-3 py-3"
                    />
                  </label>
                  <label className="block">
                    <span className="font-head text-xs font-bold uppercase tracking-widest">Currency</span>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      data-testid="fees-currency"
                      className="mt-1 w-full border border-[#E1D9C6] px-3 py-3"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="font-head text-xs font-bold uppercase tracking-widest">Period (YYYY-MM)</span>
                    <input
                      required
                      value={period}
                      onChange={(e) => setPeriod(e.target.value)}
                      data-testid="fees-period"
                      className="mt-1 w-full border border-[#E1D9C6] px-3 py-3 font-mono"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  data-testid="fees-submit"
                  className="mt-4 border border-[#1A2530] rounded-xl bg-[#1A2530] px-6 py-3 font-head text-sm font-bold uppercase text-white shadow-soft"
                >
                  Record fee
                </button>
              </form>
            )}

            <div className="mt-6 space-y-2">
              {fees.length === 0 && !creating && (
                <div className="border-2 border-dashed border-[#E1D9C6]/40 p-8 text-center">
                  <p className="font-head text-lg">No fees recorded yet.</p>
                </div>
              )}
              {fees.map((f) => (
                <div
                  key={f.id}
                  className="flex flex-wrap items-center justify-between gap-3 border border-[#E1D9C6] rounded-xl bg-white p-4 shadow-soft"
                  data-testid={`fee-row-${f.id}`}
                >
                  <div>
                    <p className="font-head text-lg font-bold">{nameOf(f.athlete_id)}</p>
                    <p className="font-mono text-xs uppercase text-black/60">Period {f.period}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-3xl leading-none">
                      {f.currency} {f.amount.toFixed(2)}
                    </p>
                    <p className="font-mono text-[10px] uppercase text-black/60">
                      {f.paid ? `Paid ${f.paid_at ? new Date(f.paid_at).toLocaleDateString() : ""}` : "Outstanding"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePaid(f)}
                    data-testid={`fee-toggle-${f.id}`}
                    className={`inline-flex items-center gap-1 border border-[#E1D9C6] rounded-full px-3 py-2 font-head text-xs font-bold uppercase ${
                      f.paid ? "bg-[#2E7D6B] text-white" : "bg-white"
                    }`}
                  >
                    {f.paid ? <Check size={14} /> : <X size={14} />} {f.paid ? "Paid" : "Mark paid"}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
