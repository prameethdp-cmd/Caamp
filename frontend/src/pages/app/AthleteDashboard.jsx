import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import AppHeader from "@/components/AppHeader";
import InstallPrompt from "@/components/InstallPrompt";
import InfoTip from "@/components/InfoTip";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Flame, ListChecks, Users, Trophy, Baby, Check, X, Calendar, UserPlus, Award, Search, Plus, ShieldCheck } from "lucide-react";

export default function AthleteDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [teams, setTeams] = useState([]);
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [parentReqs, setParentReqs] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [follows, setFollows] = useState([]);
  const [followSearch, setFollowSearch] = useState("");
  const [followResults, setFollowResults] = useState([]);
  const [history, setHistory] = useState([]);
  const [addingHistory, setAddingHistory] = useState(false);
  const [hName, setHName] = useState("");
  const [hSport, setHSport] = useState("Football");
  const [hPlacement, setHPlacement] = useState(1);
  const [hDate, setHDate] = useState("");
  const [hCert, setHCert] = useState("");
  const [hNote, setHNote] = useState("");

  const loadAll = async () => {
    try {
      const [s, t, p, u, f, h] = await Promise.all([
        api.get("/athlete/summary"),
        api.get("/teams"),
        api.get("/parent/pending-child-requests"),
        api.get("/rsvp/upcoming"),
        api.get("/follows/mine"),
        api.get("/athlete/tournament-history"),
      ]);
      setSummary(s.data);
      setTeams(t.data);
      setParentReqs(p.data);
      setUpcoming(u.data);
      setFollows(f.data);
      setHistory(h.data);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const decideParent = async (parent_id, approve) => {
    try {
      await api.post("/athlete/approve-parent", { parent_id, approve });
      toast.success(approve ? "Parent linked" : "Request declined");
      loadAll();
    } catch (e) { toast.error("Could not update"); }
  };

  const rsvp = async (session_id, status) => {
    try { await api.post("/rsvp", { session_id, status }); toast.success(`RSVP: ${status}`); loadAll(); }
    catch (e) { toast.error("Could not RSVP"); }
  };

  const searchFollow = async () => {
    if (followSearch.length < 2) return;
    try { const { data } = await api.get("/athletes/search", { params: { q: followSearch } }); setFollowResults(data); }
    catch (e) { /* ignore */ }
  };

  const follow = async (id) => {
    try { await api.post("/follows", { athlete_id: id }); toast.success("Now following"); setFollowResults([]); setFollowSearch(""); loadAll(); }
    catch (e) { toast.error(e.response?.data?.detail || "Could not follow"); }
  };

  const unfollow = async (id) => {
    try { await api.delete(`/follows/${id}`); loadAll(); } catch (e) { /* ignore */ }
  };

  const onCertPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("Certificate must be under 2 MB");
    const reader = new FileReader();
    reader.onload = () => setHCert(reader.result);
    reader.readAsDataURL(file);
  };

  const submitHistory = async (e) => {
    e.preventDefault();
    if (!hCert) return toast.error("Certificate upload is required for self-added history");
    try {
      await api.post("/athlete/tournament-history", {
        tournament_name: hName.trim(),
        sport: hSport,
        placement: Number(hPlacement),
        date: new Date(hDate || Date.now()).toISOString(),
        certificate_data_url: hCert,
        note: hNote,
      });
      toast.success("Tournament added — awaits coach verification");
      setAddingHistory(false); setHName(""); setHDate(""); setHCert(""); setHNote(""); setHPlacement(1);
      loadAll();
    } catch (e) { toast.error(e.response?.data?.detail || "Could not save"); }
  };

  const join = async () => {
    if (!joinCode.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post("/teams/join", { code: joinCode.trim().toUpperCase() });
      if (data.already_member) toast.info(`You're already on ${data.team.name}`);
      else toast.success(`Joined ${data.team.name}`);
      setJoinCode("");
      await loadAll();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Invalid code");
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-white pb-safe">
      <AppHeader subtitle={`Athlete · ${user?.name?.split(" ")[0] || ""}`} />
      <InstallPrompt />
      <div className="container-app py-6">
        <h1 className="font-display text-4xl leading-none sm:text-6xl">HEY, {(user?.name || "").toUpperCase().split(" ")[0]}.</h1>
        <p className="mt-2 font-body text-base text-black/70">Everything on this screen is free — forever.</p>

        {/* Stats */}
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard label="Attendance" value={`${summary?.attendance_pct ?? 0}%`} icon={ListChecks} testid="athlete-stat-attendance" />
          <StatCard label="Current streak" value={summary?.current_streak ?? 0} icon={Flame} testid="athlete-stat-streak" />
          <StatCard label="Best streak" value={summary?.best_streak ?? 0} icon={Trophy} testid="athlete-stat-best" />
          <StatCard label="Teams" value={summary?.team_count ?? 0} icon={Users} testid="athlete-stat-teams" />
        </div>

        {/* Join team */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="border border-[#E1D9C6] rounded-2xl p-6 shadow-soft">
            <p className="font-mono text-xs uppercase tracking-widest text-black/60">Join a team</p>
            <div className="mt-2 flex items-center gap-2">
              <h2 className="font-display text-3xl">GOT A CODE?</h2>
              <InfoTip label="Your coach shares a 6-character code with you. Enter it here to join." testid="athlete-join-info" />
            </div>
            <div className="mt-4 flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ABC123"
                maxLength={6}
                data-testid="athlete-join-code-input"
                className="flex-1 border border-[#E1D9C6] rounded-xl bg-white px-3 py-3 font-mono text-lg font-black uppercase tracking-widest"
              />
              <button
                type="button"
                onClick={join}
                disabled={busy || joinCode.length < 4}
                data-testid="athlete-join-submit"
                className="border border-[#1A2530] rounded-xl bg-[#1A2530] px-5 py-3 font-head text-sm font-bold uppercase text-white shadow-soft disabled:opacity-50"
              >
                {busy ? "Joining…" : "Join"}
              </button>
            </div>
          </div>

          <div className="border border-[#E1D9C6] rounded-2xl p-6 shadow-soft">
            <p className="font-mono text-xs uppercase tracking-widest text-black/60">Your teams</p>
            <h2 className="mt-2 font-display text-3xl">SQUAD.</h2>
            <div className="mt-4 space-y-2">
              {teams.length === 0 && (
                <p className="font-body text-sm text-black/60">
                  You&apos;re not on any team yet — join with a code on the left.
                </p>
              )}
              {teams.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between border border-[#E1D9C6] rounded-xl bg-white px-3 py-2"
                  data-testid={`athlete-team-${t.id}`}
                >
                  <div>
                    <p className="font-head text-base font-bold">{t.name}</p>
                    <p className="font-mono text-xs uppercase text-black/60">{t.sport}</p>
                  </div>
                  <span className="border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white px-2 py-1 font-mono text-[10px] uppercase">
                    {t.athlete_count} on team
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Parent connection requests */}
        {parentReqs.length > 0 && (
          <div className="mt-8 rounded-2xl border border-[#E58A4C]/40 bg-[#FDF3EA] p-6 shadow-soft" data-testid="athlete-parent-requests">
            <div className="flex items-center gap-2">
              <Baby size={20} className="text-[#E58A4C]" />
              <p className="font-head text-lg font-bold">Parent link request{parentReqs.length > 1 ? "s" : ""}</p>
            </div>
            <p className="mt-2 font-body text-sm text-[#4B5866]">
              A parent has asked to link to your account. Once approved, they'll be able to see your progress.
            </p>
            <div className="mt-4 space-y-2">
              {parentReqs.map((p) => (
                <div key={p.parent_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E1D9C6] bg-white p-3">
                  <div>
                    <p className="font-head text-sm font-bold">{p.parent_name}</p>
                    <p className="font-mono text-xs uppercase text-[#4B5866]">{p.parent_email}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => decideParent(p.parent_id, true)} data-testid={`athlete-approve-parent-${p.parent_id}`} className="inline-flex items-center gap-1 rounded-lg border border-[#2E7D6B] bg-[#2E7D6B] px-3 py-2 font-head text-xs font-bold uppercase text-white"><Check size={14} /> Approve</button>
                    <button type="button" onClick={() => decideParent(p.parent_id, false)} data-testid={`athlete-decline-parent-${p.parent_id}`} className="inline-flex items-center gap-1 rounded-lg border border-[#E1D9C6] bg-white px-3 py-2 font-head text-xs font-bold uppercase"><X size={14} /> Decline</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tasks preview */}
        <div className="mt-8 border border-[#E1D9C6] rounded-2xl p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-black/60">Tasks</p>
              <h2 className="mt-1 font-display text-3xl">
                {summary?.tasks_open ?? 0} OPEN · {summary?.tasks_done ?? 0} DONE
              </h2>
            </div>
          </div>
          <p className="mt-3 font-body text-sm text-black/70">
            Coach-assigned tasks appear here with feedback.
          </p>
        </div>

        {/* RSVP upcoming */}
        <div className="mt-8 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid="athlete-upcoming">
          <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Upcoming practice</p>
          <h2 className="mt-1 flex items-center gap-2 font-display text-3xl"><Calendar size={22} className="text-[#2E7D6B]" /> RSVP.</h2>
          {upcoming.length === 0 ? (
            <p className="mt-3 font-body text-sm text-[#4B5866]">No upcoming sessions on your teams.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {upcoming.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
                  <div>
                    <p className="font-head text-base font-bold">{s.team_name}</p>
                    <p className="font-mono text-xs uppercase text-[#4B5866]">{new Date(s.scheduled_at).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-2">
                    {["going", "maybe", "no"].map((st) => (
                      <button key={st} type="button" onClick={() => rsvp(s.id, st)} data-testid={`rsvp-${s.id}-${st}`}
                        className={`rounded-lg border px-3 py-2 font-head text-xs font-bold uppercase ${s.my_rsvp === st ? "border-[#2E7D6B] bg-[#2E7D6B] text-white" : "border-[#E1D9C6] bg-white"}`}>
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Follows */}
        <div className="mt-8 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid="athlete-follows">
          <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Follow athletes</p>
          <h2 className="mt-1 flex items-center gap-2 font-display text-3xl"><UserPlus size={22} className="text-[#2E7D6B]" /> Squad.</h2>
          <div className="mt-3 flex gap-2">
            <input value={followSearch} onChange={(e) => setFollowSearch(e.target.value)} placeholder="Search athletes by name or email" data-testid="follow-search-input" className="input-field" />
            <button type="button" onClick={searchFollow} data-testid="follow-search-btn" className="btn-outline text-sm"><Search size={14} /> Search</button>
          </div>
          {followResults.length > 0 && (
            <div className="mt-3 space-y-2">
              {followResults.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-lg border border-[#E1D9C6] bg-[#FAFAF3] p-2">
                  <span className="font-head text-sm">{r.name}</span>
                  <button type="button" onClick={() => follow(r.id)} data-testid={`follow-btn-${r.id}`} className="inline-flex items-center gap-1 rounded-lg bg-[#2E7D6B] px-3 py-1 font-head text-xs font-bold uppercase text-white">
                    <UserPlus size={12} /> Follow
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4">
            <p className="font-mono text-xs uppercase text-[#4B5866]">Following ({follows.length})</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {follows.length === 0 ? (
                <p className="font-body text-sm text-[#4B5866]">Not following anyone yet.</p>
              ) : follows.map((f) => (
                <button key={f.id} type="button" onClick={() => unfollow(f.id)} data-testid={`unfollow-btn-${f.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E1D9C6] bg-white px-3 py-1 font-head text-xs">
                  {f.name} <X size={10} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tournament history */}
        <div className="mt-8 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid="athlete-history">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Tournament history</p>
              <h2 className="mt-1 flex items-center gap-2 font-display text-3xl"><Award size={22} className="text-[#E58A4C]" /> Trophies.</h2>
            </div>
            <button type="button" onClick={() => setAddingHistory((v) => !v)} data-testid="history-add" className="btn-primary text-sm"><Plus size={16} /> Add</button>
          </div>
          {addingHistory && (
            <form onSubmit={submitHistory} className="mt-4 space-y-3 rounded-xl border border-dashed border-[#E1D9C6] bg-[#FAFAF3] p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Tournament name</span>
                  <input required value={hName} onChange={(e) => setHName(e.target.value)} data-testid="history-name" className="input-field mt-1" /></label>
                <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Sport</span>
                  <select value={hSport} onChange={(e) => setHSport(e.target.value)} data-testid="history-sport" className="input-field mt-1">
                    {["Football","Basketball","Tennis","Cricket","Athletics","Swimming","Badminton","Hockey"].map((s) => <option key={s}>{s}</option>)}
                  </select></label>
                <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Placement</span>
                  <input type="number" min={1} value={hPlacement} onChange={(e) => setHPlacement(e.target.value)} data-testid="history-placement" className="input-field mt-1" /></label>
                <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Date</span>
                  <input required type="date" value={hDate} onChange={(e) => setHDate(e.target.value)} data-testid="history-date" className="input-field mt-1" /></label>
              </div>
              <label className="block">
                <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Certificate (JPG/PNG/PDF, max 2 MB) — required</span>
                <input type="file" accept="image/*,.pdf" required onChange={onCertPick} data-testid="history-cert" className="mt-1 block w-full text-sm" />
                {hCert && <span className="mt-1 inline-flex items-center gap-1 text-xs text-[#2E7D6B]"><Check size={12} /> Attached</span>}
              </label>
              <label className="block"><span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Note (optional)</span>
                <input value={hNote} onChange={(e) => setHNote(e.target.value)} data-testid="history-note" className="input-field mt-1" /></label>
              <button type="submit" data-testid="history-submit" className="btn-primary">Save entry</button>
              <p className="font-body text-xs text-[#4B5866]">Self-added entries wait for a coach to verify before they count toward the competitive leaderboard.</p>
            </form>
          )}
          {history.length === 0 ? (
            <p className="mt-3 font-body text-sm text-[#4B5866]">No entries yet — add tournaments you&apos;ve competed in.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {history.map((h) => (
                <div key={h.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
                  <div>
                    <p className="font-head text-base font-bold">#{h.placement || "?"} · {h.tournament_name}</p>
                    <p className="font-mono text-xs uppercase text-[#4B5866]">{h.sport} · {new Date(h.date).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {h.has_certificate && <span className="rounded-full bg-[#DDEEE9] px-2 py-1 font-mono text-[10px] uppercase text-[#2E7D6B]">Certificate</span>}
                    {h.verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#2E7D6B] px-2 py-1 font-mono text-[10px] uppercase text-white"><ShieldCheck size={10} /> Verified</span>
                    ) : (
                      <span className="rounded-full bg-[#FDF3EA] px-2 py-1 font-mono text-[10px] uppercase text-[#E58A4C]">Pending verify</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, testid }) {
  return (
    <div
      className="flex flex-col items-start justify-between border border-[#E1D9C6] rounded-xl bg-white p-4 shadow-soft"
      data-testid={testid}
    >
      <div className="grid h-10 w-10 place-items-center border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white">
        <Icon size={18} strokeWidth={2.5} />
      </div>
      <p className="mt-4 font-display text-4xl leading-none">{value}</p>
      <p className="mt-1 font-mono text-xs uppercase tracking-widest text-black/60">{label}</p>
    </div>
  );
}
