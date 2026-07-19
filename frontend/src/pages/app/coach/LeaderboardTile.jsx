import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { ChevronLeft, Medal, Trophy, Lock } from "lucide-react";

const SPORTS = ["", "Football", "Basketball", "Tennis", "Cricket", "Athletics (Track)", "Swimming", "Badminton", "Hockey", "Volleyball", "Rugby"];
const AGE_BANDS = [
  { key: "", label: "All ages" },
  { key: "u12", label: "Under 12" },
  { key: "u16", label: "Under 16" },
  { key: "u18", label: "Under 18" },
  { key: "adult", label: "Adult" },
];
const SCOPES = [
  { key: "national", label: "National" },
  { key: "state", label: "State" },
  { key: "city", label: "City" },
  { key: "team", label: "Team" },
];

export default function LeaderboardTile() {
  const nav = useNavigate();
  const [scope, setScope] = useState("national");
  const [sport, setSport] = useState("");
  const [ageBand, setAgeBand] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const openAthlete = async (athleteId, displayName) => {
    try {
      const { data: p } = await api.get(`/users/${athleteId}`);
      if (p.is_private && !p._viewer_is_coach) {
        toast.message(`${displayName} has set their profile to private`, {
          description: "Only they and their coach can see the full details.",
          icon: <Lock size={14} />,
        });
        return;
      }
      nav(`/app/u/${athleteId}`);
    } catch (e) {
      toast.error("Could not open profile");
    }
  };

  useEffect(() => {
    setLoading(true);
    const params = { scope };
    if (sport) params.sport = sport;
    if (ageBand) params.age_band = ageBand;
    api.get("/leaderboard", { params }).then((r) => setData(r.data)).catch(() => setData(null)).finally(() => setLoading(false));
  }, [scope, sport, ageBand]);

  const statCols = data?.stat_columns || [];
  const sportBlurb = sport
    ? `${sport} rankings — matches played, wins${statCols.length ? " and " + statCols.map((c) => c.label.toLowerCase()).join(" / ") : ""}.`
    : "Pick a sport for real match stats — runs & wickets for Cricket, goals & assists for Football, points for Basketball.";

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Leaderboard" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="lb-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Leaderboard.</h1>
        <p className="mt-2 font-body text-base text-[#4B5866]" data-testid="lb-blurb">{sportBlurb} Minors show as first name + last initial for non-coaches.</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {SCOPES.map((s) => (
            <button key={s.key} type="button" onClick={() => setScope(s.key)} data-testid={`lb-scope-${s.key}`}
              className={`rounded-full border px-4 py-2 font-head text-sm font-bold ${scope === s.key ? "border-[#2E7D6B] bg-[#2E7D6B] text-white" : "border-[#E1D9C6] bg-white"}`}>
              {s.label}
            </button>
          ))}
          <select value={sport} onChange={(e) => setSport(e.target.value)} data-testid="lb-sport" className="input-field !w-auto text-sm">
            <option value="">All sports</option>
            {SPORTS.slice(1).map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={ageBand} onChange={(e) => setAgeBand(e.target.value)} data-testid="lb-age" className="input-field !w-auto text-sm">
            {AGE_BANDS.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="mt-6 h-96 skeleton" />
        ) : !data || data.entries.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#E1D9C6] p-8 text-center">
            <p className="font-head text-lg">No results yet for that filter.</p>
            <p className="mt-1 font-body text-sm text-[#4B5866]">Once tournaments record placements, they&apos;ll appear here.</p>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#E1D9C6] bg-white shadow-soft">
            <div className="hidden border-b border-[#E1D9C6] bg-[#EFEADF] px-4 py-2 font-mono text-xs uppercase tracking-widest text-[#4B5866] md:grid md:grid-cols-[64px_1fr_repeat(4,minmax(0,80px))] md:gap-3">
              <span>Rank</span>
              <span>Athlete</span>
              <span className="text-right">Played</span>
              <span className="text-right">Won</span>
              {statCols[0] && <span className="text-right" data-testid="lb-col-a">{statCols[0].label}</span>}
              {statCols[1] ? (
                <span className="text-right" data-testid="lb-col-b">{statCols[1].label}</span>
              ) : (
                <span className="text-right">Points</span>
              )}
            </div>
            {data.entries.map((e, i) => (
              <button
                type="button"
                onClick={() => openAthlete(e.athlete_id, e.name)}
                key={e.athlete_id}
                className={`grid w-full grid-cols-[52px_1fr_auto] items-center gap-3 border-b border-[#E1D9C6] p-4 text-left transition last:border-b-0 hover:bg-[#FAFAF3] md:grid-cols-[64px_1fr_repeat(4,minmax(0,80px))] ${i < 3 ? "bg-[#EFEADF]" : ""}`}
                data-testid={`lb-row-${e.rank}`}
              >
                <span className={`grid h-10 w-10 place-items-center rounded-xl font-display text-xl ${i === 0 ? "bg-[#E58A4C] text-white" : i === 1 ? "bg-[#DDEEE9] text-[#2E7D6B]" : i === 2 ? "bg-[#EFEADF] text-[#1A2530]" : "bg-white text-[#4B5866] border border-[#E1D9C6]"}`}>
                  {e.rank}
                </span>
                <div>
                  <p className="font-head text-lg font-bold">{e.name}</p>
                  <p className="font-mono text-xs uppercase text-[#4B5866]">
                    <span className="md:hidden">
                      {e.matches_played} played · {e.matches_won} won
                      {statCols.map((c) => ` · ${c.label} ${e[c.key] ?? 0}`).join("")}
                    </span>
                    <span className="hidden md:inline">Athlete</span>
                  </p>
                </div>
                <div className="hidden text-right font-display text-lg md:block" data-testid={`lb-played-${e.rank}`}>{e.matches_played}</div>
                <div className="hidden text-right font-display text-lg text-[#2E7D6B] md:block" data-testid={`lb-won-${e.rank}`}>
                  <Trophy size={12} className="mr-1 inline text-[#E58A4C]" />{e.matches_won}
                </div>
                {statCols[0] && (
                  <div className="hidden text-right font-display text-lg md:block" data-testid={`lb-stat-a-${e.rank}`}>{e[statCols[0].key] ?? 0}</div>
                )}
                {statCols[1] ? (
                  <div className="hidden text-right font-display text-lg md:block" data-testid={`lb-stat-b-${e.rank}`}>{e[statCols[1].key] ?? 0}</div>
                ) : (
                  <div className="hidden text-right font-display text-lg md:block">
                    <Medal size={12} className="mr-1 inline text-[#E58A4C]" />{e.points}
                  </div>
                )}
                <div className="flex items-center gap-2 rounded-xl border border-[#E1D9C6] bg-white px-3 py-2 md:hidden">
                  <Medal size={14} className="text-[#E58A4C]" />
                  <span className="font-display text-xl">{e.points}</span>
                  <span className="font-mono text-xs uppercase text-[#4B5866]">pts</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
