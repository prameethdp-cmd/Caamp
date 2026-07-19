import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { X, Trophy } from "lucide-react";

const FIELD_LABELS = {
  score: "Score",
  sets_won: "Sets won",
  sets_lost: "Sets lost",
  time_seconds: "Time (seconds)",
  distance_m: "Distance (metres)",
  laps: "Laps",
  points: "Points",
  runs: "Runs scored",
  wickets: "Wickets taken",
  overs: "Overs bowled",
  goals_regular: "Goals (regulation)",
  goals_penalties: "Goals (penalties)",
  assists: "Assists",
};

const SPORT_HEADLINE = {
  Cricket: "Record runs, wickets & overs",
  Football: "Record goals, penalties & assists",
  Basketball: "Record points scored",
  Tennis: "Record sets won / lost",
  Badminton: "Record sets won / lost",
  "Athletics (Track)": "Record finish time",
  Swimming: "Record finish time",
  Hockey: "Record goals & penalties",
  Volleyball: "Record match score",
  Rugby: "Record match score",
};

export default function ScoreEntryModal({ tournament, template, onClose, onSaved }) {
  const [roster, setRoster] = useState([]);
  const [athlete, setAthlete] = useState("");
  const [placement, setPlacement] = useState(1);
  const [score, setScore] = useState({});
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState([]);

  useEffect(() => {
    // pull the coach's team rosters — allow picking any athlete they coach
    (async () => {
      try {
        const { data: teams } = await api.get("/teams");
        const acc = [];
        for (const t of teams) {
          try {
            const r = await api.get(`/teams/${t.id}/roster`);
            r.data.members.forEach((m) => acc.push({ ...m, team_id: t.id, team_name: t.name }));
          } catch (e) { /* skip */ }
        }
        setRoster(acc);
        if (acc[0]) setAthlete(acc[0].id);
      } catch (e) { /* ignore */ }
      loadResults();
    })();
    // eslint-disable-next-line
  }, []);

  const loadResults = async () => {
    try { const { data } = await api.get(`/tournaments/${tournament.id}/results`); setResults(data); } catch (e) { /* ignore */ }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!athlete) return toast.error("Pick an athlete");
    setBusy(true);
    try {
      const team = roster.find((r) => r.id === athlete)?.team_id;
      await api.post(`/tournaments/${tournament.id}/results`, {
        athlete_id: athlete,
        team_id: team,
        score,
        placement: Number(placement) || null,
      });
      toast.success("Result saved");
      setScore({});
      loadResults();
      if (onSaved) onSaved();
    } catch (e) { toast.error(e.response?.data?.detail || "Could not save"); }
    setBusy(false);
  };

  const fields = template?.fields || [];

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E1D9C6] bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-[#E1D9C6] bg-[#DDEEE9] p-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#2E7D6B]" data-testid="score-headline">
              {SPORT_HEADLINE[tournament.sport] || `Record ${tournament.sport || "match"} result`}
            </p>
            <h3 className="mt-1 font-display text-2xl leading-none">{tournament.name}</h3>
            <p className="mt-1 font-mono text-xs uppercase text-[#4B5866]">{tournament.sport} · {template?.label}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" data-testid="score-close" className="grid h-9 w-9 place-items-center rounded-xl border border-[#E1D9C6] bg-white"><X size={16} /></button>
        </div>
        <form onSubmit={submit} className="space-y-4 p-5">
          <label className="block">
            <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Athlete</span>
            <select value={athlete} onChange={(e) => setAthlete(e.target.value)} data-testid="score-athlete" className="input-field mt-1">
              {roster.map((r, idx) => <option key={`${r.team_id}:${r.id}:${idx}`} value={r.id}>{r.name} · {r.team_name}</option>)}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <label key={f} className="block">
                <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">{FIELD_LABELS[f] || f}</span>
                <input type="number" step="0.01" required value={score[f] ?? ""}
                  onChange={(e) => setScore((s) => ({ ...s, [f]: Number(e.target.value) }))}
                  data-testid={`score-field-${f}`} className="input-field mt-1" />
              </label>
            ))}
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Placement</span>
              <input type="number" min={1} max={100} value={placement} onChange={(e) => setPlacement(e.target.value)} data-testid="score-placement" className="input-field mt-1" />
            </label>
          </div>
          <button type="submit" disabled={busy} data-testid="score-submit" className="btn-primary w-full">
            <Trophy size={16} /> {busy ? "Saving…" : "Save result"}
          </button>
        </form>

        {results.length > 0 && (
          <div className="border-t border-[#E1D9C6] p-5">
            <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Recorded so far</p>
            <div className="mt-2 space-y-1">
              {results.slice(0, 8).map((r) => (
                <div key={r.athlete_id} className="flex items-center justify-between rounded-lg bg-[#EFEADF] px-3 py-2 text-sm">
                  <span className="font-head font-bold">#{r.placement || "?"} · {r.name}</span>
                  <span className="font-mono text-xs text-[#4B5866]">{Object.entries(r.score).map(([k, v]) => `${k}=${v}`).join(", ")}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
