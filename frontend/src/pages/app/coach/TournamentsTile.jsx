import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { ChevronLeft, Plus, Trophy, Copy } from "lucide-react";
import ScoreEntryModal from "@/pages/app/coach/ScoreEntryModal";

const SPORTS = ["Football", "Basketball", "Tennis", "Cricket", "Athletics (Track)", "Swimming", "Badminton", "Hockey", "Volleyball", "Rugby"];

const RECORD_LABEL = {
  Cricket: "Record runs / wickets",
  Football: "Record goals",
  Basketball: "Record points",
  Tennis: "Record sets",
  Badminton: "Record sets",
  "Athletics (Track)": "Record time",
  Swimming: "Record time",
  Hockey: "Record goals",
  Volleyball: "Record score",
  Rugby: "Record score",
};

export default function TournamentsTile() {
  const [params] = useSearchParams();
  const teamId = params.get("team");
  const [templates, setTemplates] = useState({});
  const [tournaments, setTournaments] = useState([]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [sport, setSport] = useState(SPORTS[0]);
  const [template, setTemplate] = useState("single_score");
  const [when, setWhen] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [scoringFor, setScoringFor] = useState(null); // {tournament, template}

  useEffect(() => {
    api.get("/tournaments/scoring-templates").then((r) => setTemplates(r.data));
    api.get("/tournaments").then((r) => setTournaments(r.data)).catch(() => {});
  }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      const iso = new Date(when || Date.now()).toISOString();
      await api.post("/tournaments", { name: name.trim(), sport, scoring_template: template, start_date: iso });
      toast.success("Tournament created");
      setCreating(false); setName(""); setWhen("");
      const r = await api.get("/tournaments"); setTournaments(r.data);
    } catch (e) { toast.error(e.response?.data?.detail || "Could not create"); }
  };

  const join = async () => {
    if (!joinCode.trim() || !teamId) return toast.error("Pick a team from the dashboard and enter a code.");
    try {
      await api.post("/tournaments/join", { code: joinCode.trim().toUpperCase(), team_id: teamId });
      toast.success("Joined tournament");
      setJoinCode("");
      const r = await api.get("/tournaments"); setTournaments(r.data);
    } catch (e) { toast.error(e.response?.data?.detail || "Invalid code"); }
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Coach · Tournaments" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="tournaments-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <div className="mt-4 flex items-center justify-between gap-3">
          <h1 className="font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Tournaments.</h1>
          <button type="button" onClick={() => setCreating((v) => !v)} data-testid="tournaments-new" className="btn-primary text-sm">
            <Plus size={16} /> New
          </button>
        </div>

        {creating && (
          <form onSubmit={create} className="mt-6 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Name</span>
                <input required value={name} onChange={(e) => setName(e.target.value)} data-testid="tournaments-name" className="input-field mt-1" /></label>
              <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Sport</span>
                <select value={sport} onChange={(e) => setSport(e.target.value)} data-testid="tournaments-sport" className="input-field mt-1">
                  {SPORTS.map((s) => <option key={s}>{s}</option>)}
                </select></label>
              <label className="block md:col-span-2"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Scoring template</span>
                <select value={template} onChange={(e) => setTemplate(e.target.value)} data-testid="tournaments-template" className="input-field mt-1">
                  {Object.entries(templates).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select></label>
              <label className="block md:col-span-2"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Start</span>
                <input required type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} data-testid="tournaments-when" className="input-field mt-1" /></label>
            </div>
            <button type="submit" data-testid="tournaments-submit" className="btn-primary mt-4">Create tournament</button>
          </form>
        )}

        {/* Join */}
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-[#E1D9C6] bg-white p-4 shadow-soft">
          <p className="font-head text-sm font-bold text-[#4B5866]">Joining a tournament? Enter its code:</p>
          <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="ABC123" maxLength={6}
                 data-testid="tournaments-join-code" className="input-field w-40 font-mono text-lg font-bold uppercase tracking-widest" />
          <button type="button" onClick={join} data-testid="tournaments-join-btn" className="btn-outline text-sm">Join</button>
        </div>

        <div className="mt-6 space-y-3">
          {tournaments.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#E1D9C6] p-8 text-center">
              <p className="font-head text-lg">No tournaments yet — create one or join with a code.</p>
            </div>
          )}
          {tournaments.map((t) => (
            <div key={t.id} className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid={`tournament-card-${t.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase text-[#4B5866]">{t.sport} · {templates[t.scoring_template]?.label || t.scoring_template}</p>
                  <h3 className="mt-1 font-display text-3xl leading-none">{t.name}</h3>
                  <p className="mt-1 font-body text-sm text-[#4B5866]">
                    Starts {new Date(t.start_date).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-xs uppercase text-[#4B5866]">Join code</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="rounded-lg border border-dashed border-[#2E7D6B] bg-[#DDEEE9] px-3 py-2 font-mono text-2xl font-black tracking-widest text-[#2E7D6B]">{t.join_code}</span>
                    <button type="button" onClick={() => { navigator.clipboard.writeText(t.join_code); toast.success("Copied"); }} aria-label="Copy" className="grid h-11 w-11 place-items-center rounded-xl border border-[#E1D9C6] bg-white shadow-soft hover:bg-[#EFEADF]"><Copy size={14} /></button>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#EFEADF] px-3 py-1 font-mono text-xs uppercase text-[#4B5866]">
                  <Trophy size={12} /> Host enters results
                </div>
                <button
                  type="button"
                  onClick={() => setScoringFor({ tournament: t, template: templates[t.scoring_template] })}
                  data-testid={`tournament-record-${t.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-[#2E7D6B] bg-[#2E7D6B] px-3 py-1 font-head text-xs font-bold uppercase text-white"
                >
                  {RECORD_LABEL[t.sport] || "Record result"}
                </button>
              </div>
            </div>
          ))}
        </div>

        {scoringFor && (
          <ScoreEntryModal
            tournament={scoringFor.tournament}
            template={scoringFor.template}
            onClose={() => setScoringFor(null)}
          />
        )}
      </div>
    </div>
  );
}
