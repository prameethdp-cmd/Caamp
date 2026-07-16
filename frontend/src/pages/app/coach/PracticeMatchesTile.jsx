import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { ChevronLeft, Plus, Swords } from "lucide-react";

export default function PracticeMatchesTile() {
  const [params] = useSearchParams();
  const teamId = params.get("team");
  const [matches, setMatches] = useState([]);
  const [creating, setCreating] = useState(false);
  const [opponent, setOpponent] = useState("");
  const [when, setWhen] = useState("");
  const [score, setScore] = useState({ home: 0, away: 0 });

  const load = async () => {
    if (!teamId) return;
    try { const r = await api.get("/practice-matches", { params: { team_id: teamId } }); setMatches(r.data); } catch (e) { /* ignore */ }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [teamId]);

  const create = async (e) => {
    e.preventDefault();
    try {
      const iso = new Date(when || Date.now()).toISOString();
      await api.post("/practice-matches", { team_id: teamId, opponent: opponent.trim(), scheduled_at: iso, home_score: score.home, away_score: score.away });
      toast.success("Match added");
      setCreating(false); setOpponent(""); setWhen(""); setScore({ home: 0, away: 0 });
      load();
    } catch (e) { toast.error(e.response?.data?.detail || "Could not create"); }
  };

  const setScoreFor = async (id, home, away) => {
    try { await api.patch(`/practice-matches/${id}`, { home_score: home, away_score: away }); load(); } catch (e) { toast.error("Could not save"); }
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Coach · Practice Matches" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="pm-back"><ChevronLeft size={16} /> Dashboard</Link>
        <div className="mt-4 flex items-center justify-between gap-3">
          <h1 className="font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Practice Matches.</h1>
          <button type="button" onClick={() => setCreating((v) => !v)} data-testid="pm-new" className="btn-primary text-sm"><Plus size={16} /> New match</button>
        </div>

        {!teamId ? <p className="mt-6">Select a team from the dashboard first.</p> : (
          <>
            {creating && (
              <form onSubmit={create} className="mt-6 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft">
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Opponent</span>
                    <input required value={opponent} onChange={(e) => setOpponent(e.target.value)} data-testid="pm-opponent" className="input-field mt-1" /></label>
                  <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Date & time</span>
                    <input required type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} data-testid="pm-when" className="input-field mt-1" /></label>
                  <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Home score</span>
                    <input type="number" value={score.home} onChange={(e) => setScore((s) => ({ ...s, home: Number(e.target.value) }))} data-testid="pm-home" className="input-field mt-1" /></label>
                  <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Away score</span>
                    <input type="number" value={score.away} onChange={(e) => setScore((s) => ({ ...s, away: Number(e.target.value) }))} data-testid="pm-away" className="input-field mt-1" /></label>
                </div>
                <button type="submit" data-testid="pm-submit" className="btn-primary mt-4">Save match</button>
              </form>
            )}

            <div className="mt-6 space-y-3">
              {matches.length === 0 && !creating && (
                <div className="rounded-2xl border border-dashed border-[#E1D9C6] p-8 text-center">
                  <p className="font-head text-lg">No matches yet.</p>
                </div>
              )}
              {matches.map((m) => (
                <div key={m.id} className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid={`pm-row-${m.id}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs uppercase text-[#4B5866]">{new Date(m.scheduled_at).toLocaleString()}</p>
                      <h3 className="mt-1 flex items-center gap-2 font-display text-2xl leading-none">
                        <Swords size={20} className="text-[#E58A4C]" /> vs {m.opponent}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="number" defaultValue={m.home_score ?? 0} onBlur={(e) => setScoreFor(m.id, Number(e.target.value), m.away_score ?? 0)} className="w-20 rounded-lg border border-[#E1D9C6] bg-white px-2 py-2 text-center font-display text-2xl" />
                      <span className="font-display text-2xl">·</span>
                      <input type="number" defaultValue={m.away_score ?? 0} onBlur={(e) => setScoreFor(m.id, m.home_score ?? 0, Number(e.target.value))} className="w-20 rounded-lg border border-[#E1D9C6] bg-white px-2 py-2 text-center font-display text-2xl" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
