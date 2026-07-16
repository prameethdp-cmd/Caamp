import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import InfoTip from "@/components/InfoTip";
import { toast } from "sonner";
import { ChevronLeft, Plus, Clock } from "lucide-react";

const STATUS = [
  { key: "present", label: "Present", color: "bg-[#2E7D6B] text-white" },
  { key: "late", label: "Late", color: "bg-amber-300" },
  { key: "absent", label: "Absent", color: "bg-red-400 text-white" },
  { key: "excused", label: "Excused", color: "bg-sky-300" },
];

export default function AttendanceTile() {
  const [params] = useSearchParams();
  const teamId = params.get("team");
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [roster, setRoster] = useState([]);
  const [marks, setMarks] = useState({}); // athlete_id -> status
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [when, setWhen] = useState("");

  const loadSessions = async () => {
    if (!teamId) return;
    try {
      const { data } = await api.get("/sessions", { params: { team_id: teamId } });
      setSessions(data);
      // pick most recent active session
      const active = data.find((s) => s.is_active);
      if (active && !selected) setSelected(active);
    } catch (e) {
      toast.error("Could not load sessions");
    }
  };

  const loadRoster = async () => {
    if (!teamId) return;
    try {
      const { data } = await api.get(`/teams/${teamId}/roster`);
      setRoster(data.members);
    } catch (e) {
      toast.error("Could not load roster");
    }
  };

  useEffect(() => {
    loadSessions();
    loadRoster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId]);

  useEffect(() => {
    // load existing marks for selected session
    const fetchMarks = async () => {
      if (!selected) return;
      try {
        const { data } = await api.get(`/attendance/session/${selected.id}`);
        const m = {};
        data.forEach((r) => (m[r.athlete_id] = r.status));
        setMarks(m);
      } catch (e) {
        setMarks({});
      }
    };
    fetchMarks();
  }, [selected]);

  const createSession = async (e) => {
    e.preventDefault();
    if (!teamId) return;
    try {
      const iso = new Date(when).toISOString();
      const { data } = await api.post("/sessions", { team_id: teamId, scheduled_at: iso, duration_minutes: 60 });
      toast.success("Session scheduled");
      setCreating(false);
      setWhen("");
      await loadSessions();
      // if scheduled_at is now-or-past, auto-select
      if (new Date(iso) <= new Date()) setSelected({ ...data, is_active: true });
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not schedule session");
    }
  };

  const saveOne = async (athleteId, status) => {
    if (!selected) return toast.error("Pick or start a session first.");
    if (!selected.is_active) return toast.error("Session hasn't started yet.");
    setMarks((m) => ({ ...m, [athleteId]: status }));
    try {
      await api.post("/attendance/batch", {
        session_id: selected.id,
        marks: [{ athlete_id: athleteId, status }],
      });
      toast.success(`Saved ${status}`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not save");
    }
  };

  const saveAll = async () => {
    if (!selected) return toast.error("Pick or start a session first.");
    if (!selected.is_active) return toast.error("Session hasn't started yet.");
    const marksArr = Object.entries(marks).map(([athlete_id, status]) => ({ athlete_id, status }));
    if (!marksArr.length) return toast.error("Mark at least one athlete before saving.");
    setBusy(true);
    try {
      await api.post("/attendance/batch", { session_id: selected.id, marks: marksArr });
      toast.success(`Saved ${marksArr.length} marks`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not save");
    }
    setBusy(false);
  };

  const isLocked = selected && !selected.is_active;

  return (
    <div className="min-h-screen bg-white pb-safe">
      <AppHeader subtitle="Coach · Attendance" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold uppercase" data-testid="attendance-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-5xl leading-none sm:text-7xl">ATTENDANCE.</h1>
          <InfoTip label="This tile stays locked until a scheduled practice has started. Then mark athletes present/late/absent/excused — one at a time or in bulk." testid="attendance-heading-info" />
        </div>

        {!teamId ? (
          <p className="mt-6">Select a team from the dashboard first.</p>
        ) : (
          <>
            {/* Session strip */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex flex-1 flex-wrap gap-2">
                {sessions.slice(0, 6).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelected(s)}
                    data-testid={`attendance-session-${s.id}`}
                    className={`inline-flex items-center gap-2 border border-[#E1D9C6] rounded-full px-3 py-2 font-mono text-xs uppercase ${
                      selected?.id === s.id ? "bg-black text-white" : "bg-white"
                    }`}
                  >
                    <Clock size={14} />
                    {new Date(s.scheduled_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    {!s.is_active && <span className="ml-1 rounded bg-amber-200 px-1 text-black">upcoming</span>}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCreating((v) => !v)}
                  data-testid="attendance-new-session"
                  className="inline-flex items-center gap-2 border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white px-3 py-2 font-mono text-xs uppercase shadow-soft"
                >
                  <Plus size={14} /> New session
                </button>
              </div>
              <button
                type="button"
                onClick={saveAll}
                disabled={busy || !selected || isLocked}
                data-testid="attendance-save-all"
                className="border border-[#1A2530] rounded-xl bg-[#1A2530] px-4 py-3 font-head text-sm font-bold uppercase text-white shadow-soft disabled:opacity-50"
              >
                {busy ? "Saving…" : "Save all"}
              </button>
            </div>

            {creating && (
              <form onSubmit={createSession} className="mt-4 flex flex-wrap items-end gap-3 border-2 border-dashed border-[#E1D9C6]/40 p-4">
                <label className="block">
                  <span className="font-head text-xs font-bold uppercase tracking-widest">Scheduled at</span>
                  <input
                    type="datetime-local"
                    required
                    value={when}
                    onChange={(e) => setWhen(e.target.value)}
                    data-testid="attendance-when"
                    className="mt-1 border border-[#E1D9C6] rounded-full px-3 py-2 font-body"
                  />
                </label>
                <button
                  type="submit"
                  data-testid="attendance-schedule"
                  className="border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white px-4 py-2 font-head text-sm font-bold uppercase shadow-soft"
                >
                  Schedule
                </button>
              </form>
            )}

            {isLocked && (
              <div className="mt-4 border-2 border-amber-500 bg-amber-50 p-3 font-body text-sm">
                This session hasn&apos;t started yet — attendance opens the moment its start time arrives.
              </div>
            )}

            {/* Roster */}
            <div className="mt-6 space-y-3">
              {roster.length === 0 && (
                <p className="font-body text-sm text-black/60">No athletes on this team yet.</p>
              )}
              {roster.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col gap-3 border border-[#E1D9C6] rounded-xl bg-white p-3 shadow-soft md:flex-row md:items-center md:justify-between"
                  data-testid={`attendance-row-${m.id}`}
                >
                  <div>
                    <p className="font-head text-base font-bold">{m.name}</p>
                    <p className="font-mono text-xs uppercase text-black/60">
                      {marks[m.id] ? `Marked ${marks[m.id]}` : "Not marked"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {STATUS.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        disabled={!selected || isLocked}
                        onClick={() => saveOne(m.id, s.key)}
                        data-testid={`attendance-mark-${m.id}-${s.key}`}
                        className={`border border-[#E1D9C6] rounded-full px-3 py-2 font-head text-xs font-bold uppercase ${
                          marks[m.id] === s.key ? s.color : "bg-white"
                        } disabled:opacity-40`}
                      >
                        {s.label}
                      </button>
                    ))}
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
