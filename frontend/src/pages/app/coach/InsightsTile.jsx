import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, API_BASE } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { ChevronLeft, Download, FileSpreadsheet, FileText, BarChart3 } from "lucide-react";

export default function InsightsTile() {
  const [params] = useSearchParams();
  const teamId = params.get("team");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!teamId) return setLoading(false);
    api.get(`/insights/team/${teamId}`).then((r) => setData(r.data)).catch(() => setData(null)).finally(() => setLoading(false));
  }, [teamId]);

  const download = async (fmt) => {
    try {
      const token = localStorage.getItem("caamp_token");
      const url = `${API_BASE}/insights/team/${teamId}/export.${fmt}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("download failed");
      const blob = await res.blob();
      const dl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = dl;
      a.download = `caamp_report.${fmt}`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(dl);
    } catch (e) { toast.error("Download failed"); }
  };

  const Stat = ({ label, value, hint }) => (
    <div className="rounded-2xl border border-[#E1D9C6] bg-white p-4 shadow-soft">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">{label}</p>
      <p className="mt-2 font-display text-4xl leading-none">{value}</p>
      {hint && <p className="mt-1 font-body text-xs text-[#4B5866]">{hint}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Insights & Reports" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="insights-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <div className="mt-4 flex items-center justify-between gap-3">
          <h1 className="font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Insights.</h1>
          <div className="flex gap-2">
            <button type="button" onClick={() => download("csv")} disabled={!teamId} data-testid="insights-csv" className="btn-outline text-sm"><FileSpreadsheet size={16} /> CSV</button>
            <button type="button" onClick={() => download("pdf")} disabled={!teamId} data-testid="insights-pdf" className="btn-primary text-sm"><FileText size={16} /> PDF</button>
          </div>
        </div>

        {!teamId ? (
          <p className="mt-6">Select a team from the dashboard first.</p>
        ) : loading ? (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[1,2,3,4].map((i) => <div key={i} className="h-28 skeleton" />)}
          </div>
        ) : !data ? (
          <p className="mt-6">Could not load insights.</p>
        ) : (
          <>
            <div className="mt-6 flex items-center gap-2 font-head text-lg font-bold">
              <BarChart3 size={18} /> {data.team_name}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
              <Stat label="Attendance" value={`${data.attendance_pct}%`} hint={`${data.present} present · ${data.absent} absent`} />
              <Stat label="Sessions" value={data.total_sessions} hint="scheduled" />
              <Stat label="Tasks" value={`${data.tasks_done}/${data.tasks_created}`} hint="completed / total" />
              <Stat label="Excused" value={data.excused} hint="attendance marks" />
            </div>
            <div className="mt-8 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft">
              <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Weekly / monthly digest</p>
              <p className="mt-2 font-body text-base">
                Use the <b>CSV</b> button for a per-athlete attendance breakdown, or the <b>PDF</b> button for a
                one-page report you can email to parents or academy owners.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
