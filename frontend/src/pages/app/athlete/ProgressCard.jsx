import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar,
} from "recharts";
import {
  TrendingUp, Calendar, Trophy, Sparkles, Activity, ChevronDown, ChevronUp,
} from "lucide-react";

const shortMonth = (ym) => {
  if (!ym) return "";
  const [y, m] = ym.split("-");
  const d = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
  return d.toLocaleString(undefined, { month: "short" });
};

const STAT_COLORS = {
  runs: "#2E7D6B",
  wickets: "#E58A4C",
  goals: "#2E7D6B",
  assists: "#E58A4C",
  points_scored: "#2E7D6B",
};

/**
 * Athlete progress dashboard. Attendance %, matches / wins,
 * and sport-specific stat trends over the last N months.
 * Accepts `athleteId` to view another athlete (coach-of-athlete view).
 */
export default function ProgressCard({ athleteId, defaultMonths = 6 }) {
  const [data, setData] = useState(null);
  const [months, setMonths] = useState(defaultMonths);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get("/athlete/progress", { params: { months, ...(athleteId ? { athlete_id: athleteId } : {}) } })
      .then((r) => { if (!cancelled) setData(r.data); })
      .catch(() => { if (!cancelled) setData(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [months, athleteId]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="progress-card-loading">
        <div className="h-64 skeleton" />
      </div>
    );
  }
  if (!data) return null;

  const { attendance, tournaments, stat_series } = data;
  const attTrend = attendance.trend.map((r) => ({ ...r, monthLabel: shortMonth(r.month) }));
  const tourTrend = tournaments.trend.map((r) => ({ ...r, monthLabel: shortMonth(r.month) }));

  return (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-5 shadow-soft" data-testid="progress-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#2E7D6B]">
            <TrendingUp size={14} /> Progress dashboard
          </p>
          <h2 className="mt-1 font-display text-3xl leading-none">Your performance gains</h2>
          <p className="mt-1 font-mono text-xs uppercase text-[#4B5866]">Last {months} months · {data.athlete_name}</p>
        </div>
        <div className="flex items-center gap-2" data-testid="progress-range">
          {[3, 6, 12].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonths(m)}
              data-testid={`progress-range-${m}`}
              className={`rounded-full border px-3 py-1 font-head text-xs font-bold uppercase ${months === m ? "border-[#2E7D6B] bg-[#2E7D6B] text-white" : "border-[#E1D9C6] bg-white text-[#4B5866]"}`}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          testid="progress-kpi-attendance"
          icon={Calendar}
          label="Attendance"
          value={`${attendance.overall_pct}%`}
          sub={`${attendance.grand_present}/${attendance.grand_total} sessions`}
        />
        <KpiTile
          testid="progress-kpi-matches"
          icon={Activity}
          label="Matches"
          value={tournaments.matches_played}
          sub={`${tournaments.matches_won} won`}
        />
        <KpiTile
          testid="progress-kpi-win-rate"
          icon={Trophy}
          label="Win rate"
          value={
            tournaments.matches_played > 0
              ? `${Math.round((tournaments.matches_won / tournaments.matches_played) * 100)}%`
              : "—"
          }
          sub={tournaments.matches_played > 0 ? `over ${tournaments.matches_played} matches` : "no matches yet"}
        />
        <KpiTile
          testid="progress-kpi-hot-streak"
          icon={Sparkles}
          label="Best stat"
          value={
            stat_series.length
              ? Math.max(...stat_series.flatMap((s) => s.points.map((p) => p.value)))
              : "—"
          }
          sub={
            stat_series.length
              ? stat_series.reduce((best, s) => (s.best > (best?.best ?? -1) ? s : best), null).label + " peak"
              : "add tournament results"
          }
        />
      </div>

      {/* ATTENDANCE TREND */}
      <div className="mt-6" data-testid="progress-attendance-chart">
        <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Attendance %</p>
        <div className="mt-2 h-40 rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={attTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(75, 88, 102, 0.15)" />
              <XAxis dataKey="monthLabel" stroke="#4B5866" fontSize={11} />
              <YAxis stroke="#4B5866" fontSize={11} unit="%" domain={[0, 100]} width={38} />
              <Tooltip
                contentStyle={{ background: "#1A2530", color: "#F4F0E6", border: "none", borderRadius: 10, fontSize: 12 }}
                formatter={(v, _n, item) => [`${v}% (${item.payload.present}/${item.payload.total})`, "Attendance"]}
              />
              <Line type="monotone" dataKey="pct" stroke="#2E7D6B" strokeWidth={3} dot={{ fill: "#2E7D6B", r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* MATCHES PER MONTH */}
      <div className="mt-6" data-testid="progress-matches-chart">
        <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Tournaments per month</p>
        <div className="mt-2 h-40 rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={tourTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(75, 88, 102, 0.15)" />
              <XAxis dataKey="monthLabel" stroke="#4B5866" fontSize={11} />
              <YAxis stroke="#4B5866" fontSize={11} allowDecimals={false} width={30} />
              <Tooltip contentStyle={{ background: "#1A2530", color: "#F4F0E6", border: "none", borderRadius: 10, fontSize: 12 }} />
              <Bar dataKey="count" fill="#E58A4C" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SPORT STAT TRENDS */}
      {stat_series.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#E1D9C6] bg-[#FAFAF3] p-6 text-center">
          <p className="font-head text-sm">No verified match stats yet.</p>
          <p className="mt-1 font-body text-xs text-[#4B5866]">Once your coach records a tournament result, your sport-specific gains show up here.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4" data-testid="progress-stat-trends">
          {stat_series.map((s) => (
            <StatTrend key={s.key} series={s} color={STAT_COLORS[s.key] || "#2E7D6B"} />
          ))}
        </div>
      )}
    </div>
  );
}

function KpiTile({ testid, icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3" data-testid={testid}>
      <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-[#4B5866]">
        <Icon size={11} /> {label}
      </p>
      <p className="mt-1 font-display text-3xl leading-none">{value}</p>
      <p className="mt-1 font-mono text-[10px] uppercase text-[#4B5866]">{sub}</p>
    </div>
  );
}

function StatTrend({ series, color }) {
  const data = series.points.map((p) => ({ ...p, monthLabel: shortMonth(p.month) }));
  const delta = series.latest - (data.length > 1 ? data[data.length - 2].value : 0);
  return (
    <div className="rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3" data-testid={`progress-stat-${series.key}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-head text-sm font-bold uppercase" style={{ color }}>{series.label}</p>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase text-[#4B5866]">
          <span>Total <span className="font-display text-lg text-[#1A2530]" data-testid={`progress-stat-${series.key}-total`}>{series.total}</span></span>
          <span>· Best <span className="font-display text-lg text-[#1A2530]">{series.best}</span></span>
          <span className={`ml-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${delta >= 0 ? "bg-[#DDEEE9] text-[#2E7D6B]" : "bg-[#FDECDC] text-[#E58A4C]"}`}>
            {delta >= 0 ? <ChevronUp size={10} /> : <ChevronDown size={10} />} {Math.abs(delta)} vs last mo
          </span>
        </div>
      </div>
      <div className="mt-2 h-24">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <XAxis dataKey="monthLabel" stroke="#4B5866" fontSize={10} tick={{ fontSize: 10 }} />
            <YAxis hide />
            <Tooltip
              contentStyle={{ background: "#1A2530", color: "#F4F0E6", border: "none", borderRadius: 8, fontSize: 11 }}
              formatter={(v) => [v, series.label]}
            />
            <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={{ fill: color, r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
