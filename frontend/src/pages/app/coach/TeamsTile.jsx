import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import InfoTip from "@/components/InfoTip";
import { toast } from "sonner";
import { ChevronLeft, Copy, RefreshCw, Users } from "lucide-react";

const SPORTS = ["Football", "Basketball", "Tennis", "Swimming", "Athletics", "Cricket", "Hockey", "Volleyball", "Rugby", "Badminton"];

export default function TeamsTile() {
  const [teams, setTeams] = useState([]);
  const [name, setName] = useState("");
  const [sport, setSport] = useState(SPORTS[0]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/teams");
      setTeams(data);
    } catch (e) {
      toast.error("Could not load teams");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await api.post("/teams", { name: name.trim(), sport });
      toast.success(`Team "${name}" created`);
      setName("");
      await load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not create team");
    }
    setBusy(false);
  };

  const regen = async (id) => {
    try {
      const { data } = await api.post(`/teams/${id}/regenerate-code`);
      toast.success(`New code: ${data.joining_code}`);
      // optimistic: patch local state so UI updates immediately
      setTeams((ts) => ts.map((t) => (t.id === id ? { ...t, joining_code: data.joining_code } : t)));
    } catch {
      toast.error("Could not regenerate code");
    }
  };

  const copy = (code) => {
    try {
      navigator.clipboard.writeText(code);
      toast.success("Code copied");
    } catch {
      toast.info(`Code: ${code}`);
    }
  };

  return (
    <div className="min-h-screen bg-white pb-safe">
      <AppHeader subtitle="Coach · Teams" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold uppercase" data-testid="teams-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <div className="mt-4 flex items-center gap-3">
          <h1 className="font-display text-5xl leading-none sm:text-7xl">TEAMS.</h1>
          <InfoTip label="Create a team to get a unique joining code. Share it with athletes so they can join." testid="teams-heading-info" />
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-[380px_1fr]">
          {/* Create form */}
          <form onSubmit={create} className="border border-[#E1D9C6] rounded-2xl p-6 shadow-soft">
            <p className="font-mono text-xs uppercase tracking-widest text-black/60">New team</p>
            <h2 className="mt-1 font-display text-3xl">CREATE.</h2>
            <label className="mt-4 block">
              <span className="font-head text-xs font-bold uppercase tracking-widest">Team name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="U16 Falcons"
                data-testid="teams-create-name"
                className="mt-1 w-full border border-[#E1D9C6] rounded-xl bg-white px-3 py-3 font-body text-base"
              />
            </label>
            <label className="mt-3 block">
              <span className="font-head text-xs font-bold uppercase tracking-widest">Sport</span>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                data-testid="teams-create-sport"
                className="mt-1 w-full border border-[#E1D9C6] rounded-xl bg-white px-3 py-3 font-body text-base"
              >
                {SPORTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={busy}
              data-testid="teams-create-submit"
              className="mt-4 w-full border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white px-4 py-3 font-head text-base font-bold uppercase shadow-soft transition active:translate-x-1 active:translate-y-1 active:shadow-none disabled:opacity-50"
            >
              {busy ? "Creating…" : "Create team"}
            </button>
          </form>

          {/* Team list */}
          <div className="space-y-4">
            {teams.length === 0 ? (
              <div className="border-2 border-dashed border-[#E1D9C6]/40 p-8 text-center">
                <p className="font-head text-lg">No teams yet — create one to get a joining code.</p>
              </div>
            ) : (
              teams.map((t) => (
                <div
                  key={t.id}
                  className="border border-[#E1D9C6] rounded-2xl p-5 shadow-soft"
                  data-testid={`team-card-${t.id}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs uppercase text-black/60">{t.sport}</p>
                      <h3 className="font-display text-3xl leading-none">{t.name.toUpperCase()}</h3>
                      <p className="mt-1 flex items-center gap-1 font-body text-sm text-black/70">
                        <Users size={14} /> {t.athlete_count} athletes
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xs uppercase text-black/60">Joining code</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="border-2 border-dashed border-[#E1D9C6] bg-zinc-100 px-3 py-2 font-mono text-2xl font-black tracking-widest">
                          {t.joining_code}
                        </span>
                        <button
                          type="button"
                          aria-label="Copy code"
                          onClick={() => copy(t.joining_code)}
                          data-testid={`team-copy-${t.id}`}
                          className="grid h-11 w-11 place-items-center rounded-2xl border border-[#E1D9C6] rounded-xl bg-white shadow-soft hover:bg-zinc-50"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Regenerate code"
                          onClick={() => regen(t.id)}
                          data-testid={`team-regen-${t.id}`}
                          className="grid h-11 w-11 place-items-center rounded-2xl border border-[#E1D9C6] rounded-xl bg-white shadow-soft hover:bg-zinc-50"
                        >
                          <RefreshCw size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
