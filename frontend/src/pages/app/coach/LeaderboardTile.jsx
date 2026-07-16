import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { ChevronLeft, Medal } from "lucide-react";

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
  const [scope, setScope] = useState("national");
  const [sport, setSport] = useState("");
  const [ageBand, setAgeBand] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = { scope };
    if (sport) params.sport = sport;
    if (ageBand) params.age_band = ageBand;
    api.get("/leaderboard", { params }).then((r) => setData(r.data)).catch(() => setData(null)).finally(() => setLoading(false));
  }, [scope, sport, ageBand]);

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Leaderboard" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="lb-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Leaderboard.</h1>
        <p className="mt-2 font-body text-base text-[#4B5866]">Points come from tournament placements. Minors' names show as first name + last initial for non-coaches.</p>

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
            <p className="mt-1 font-body text-sm text-[#4B5866]">Once tournaments record placements, they'll appear here.</p>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#E1D9C6] bg-white shadow-soft">
            {data.entries.map((e, i) => (
              <div key={e.athlete_id} className={`flex items-center justify-between gap-3 border-b border-[#E1D9C6] p-4 last:border-b-0 ${i < 3 ? "bg-[#EFEADF]" : ""}`} data-testid={`lb-row-${e.rank}`}>
                <div className="flex items-center gap-4">
                  <span className={`grid h-10 w-10 place-items-center rounded-xl font-display text-xl ${i === 0 ? "bg-[#E58A4C] text-white" : i === 1 ? "bg-[#DDEEE9] text-[#2E7D6B]" : i === 2 ? "bg-[#EFEADF] text-[#1A2530]" : "bg-white text-[#4B5866] border border-[#E1D9C6]"}`}>
                    {e.rank}
                  </span>
                  <div>
                    <p className="font-head text-lg font-bold">{e.name}</p>
                    <p className="font-mono text-xs uppercase text-[#4B5866]">Athlete</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-[#E1D9C6] bg-white px-3 py-2">
                  <Medal size={14} className="text-[#E58A4C]" />
                  <span className="font-display text-xl">{e.points}</span>
                  <span className="font-mono text-xs uppercase text-[#4B5866]">pts</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
