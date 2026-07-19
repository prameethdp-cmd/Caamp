import { Award, Plus, Check, ShieldCheck } from "lucide-react";

const SPORTS = ["Football", "Basketball", "Tennis", "Cricket", "Athletics", "Swimming", "Badminton", "Hockey"];

export default function TournamentHistoryCard({
  history,
  addingHistory,
  setAddingHistory,
  hName, setHName,
  hSport, setHSport,
  hPlacement, setHPlacement,
  hDate, setHDate,
  hCert, onCertPick,
  hNote, setHNote,
  onSubmit,
}) {
  return (
    <div className="mt-8 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid="athlete-history">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Tournament history</p>
          <h2 className="mt-1 flex items-center gap-2 font-display text-3xl">
            <Award size={22} className="text-[#E58A4C]" /> Trophies.
          </h2>
        </div>
        <button type="button" onClick={() => setAddingHistory((v) => !v)} data-testid="history-add" className="btn-primary text-sm">
          <Plus size={16} /> Add
        </button>
      </div>
      {addingHistory && (
        <form onSubmit={onSubmit} className="mt-4 space-y-3 rounded-xl border border-dashed border-[#E1D9C6] bg-[#FAFAF3] p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Tournament name</span>
              <input required value={hName} onChange={(e) => setHName(e.target.value)} data-testid="history-name" className="input-field mt-1" />
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Sport</span>
              <select value={hSport} onChange={(e) => setHSport(e.target.value)} data-testid="history-sport" className="input-field mt-1">
                {SPORTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Placement</span>
              <input type="number" min={1} value={hPlacement} onChange={(e) => setHPlacement(e.target.value)} data-testid="history-placement" className="input-field mt-1" />
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Date</span>
              <input required type="date" value={hDate} onChange={(e) => setHDate(e.target.value)} data-testid="history-date" className="input-field mt-1" />
            </label>
          </div>
          <label className="block">
            <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Certificate (JPG/PNG/PDF, max 2 MB) — required</span>
            <input type="file" accept="image/*,.pdf" required onChange={onCertPick} data-testid="history-cert" className="mt-1 block w-full text-sm" />
            {hCert && <span className="mt-1 inline-flex items-center gap-1 text-xs text-[#2E7D6B]"><Check size={12} /> Attached</span>}
          </label>
          <label className="block">
            <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Note (optional)</span>
            <input value={hNote} onChange={(e) => setHNote(e.target.value)} data-testid="history-note" className="input-field mt-1" />
          </label>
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
  );
}
