import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Search, X, Lock, Filter } from "lucide-react";
import { api } from "@/lib/api";

const ROLES = [
  { key: "", label: "Everyone" },
  { key: "athlete", label: "Athletes" },
  { key: "coach", label: "Coaches" },
  { key: "parent", label: "Parents" },
  { key: "academy_owner", label: "Academies" },
];

const ROLE_CHIP = {
  athlete: { bg: "#FDECDC", fg: "#E58A4C", label: "Athlete" },
  coach: { bg: "#DDEEE9", fg: "#2E7D6B", label: "Coach" },
  parent: { bg: "#E1D9C6", fg: "#4B5866", label: "Parent" },
  academy_owner: { bg: "#DDEEE9", fg: "#1A2530", label: "Academy" },
};

export default function GlobalSearchFAB() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lockedNotice, setLockedNotice] = useState(null); // {name}
  const nav = useNavigate();
  const location = useLocation();
  const inputRef = useRef(null);

  // Only show on /app/**
  const visible = location.pathname.startsWith("/app");

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const term = q.trim();
    if (term.length < 2) { setResults([]); return; }
    const c = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/users/search", { params: { q: term, ...(role ? { role } : {}) } });
        setResults(data);
      } catch (e) { setResults([]); }
      setLoading(false);
    }, 220);
    return () => clearTimeout(c);
  }, [q, role, open]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && open) { setOpen(false); setLockedNotice(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const openProfile = (u) => {
    if (u.is_private) {
      setLockedNotice({ name: u.name });
      return;
    }
    setOpen(false);
    setLockedNotice(null);
    nav(`/app/u/${u.id}`);
  };

  if (!visible) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="global-search-fab"
        aria-label="Search users"
        className="fixed bottom-6 left-1/2 z-40 grid h-14 w-14 -translate-x-1/2 place-items-center rounded-full border-2 border-[#1A2530] bg-[#2E7D6B] text-white shadow-soft-lg transition hover:scale-105 hover:bg-[#256257]"
      >
        <Search size={22} strokeWidth={2.25} />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          onClick={() => { setOpen(false); setLockedNotice(null); }}
          data-testid="global-search-overlay"
        >
          <div
            className="mx-auto mt-24 max-w-2xl overflow-hidden rounded-3xl border border-[#E1D9C6] bg-white shadow-soft-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#E1D9C6] bg-[#FAFAF3] px-4 py-3">
              <Search size={18} className="text-[#4B5866]" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search coaches, athletes, parents, academies…"
                data-testid="global-search-input"
                className="flex-1 border-0 bg-transparent font-head text-lg outline-none"
              />
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                data-testid="global-search-filter-toggle"
                className={`grid h-9 w-9 place-items-center rounded-xl border ${showFilters ? "border-[#2E7D6B] bg-[#DDEEE9] text-[#2E7D6B]" : "border-[#E1D9C6] bg-white"}`}
                aria-label="Filters"
              >
                <Filter size={14} />
              </button>
              <button
                type="button"
                onClick={() => { setOpen(false); setLockedNotice(null); }}
                data-testid="global-search-close"
                aria-label="Close"
                className="grid h-9 w-9 place-items-center rounded-xl border border-[#E1D9C6] bg-white"
              >
                <X size={16} />
              </button>
            </div>

            {showFilters && (
              <div className="flex flex-wrap gap-2 border-b border-[#E1D9C6] bg-white px-4 py-3" data-testid="global-search-filters">
                {ROLES.map((r) => (
                  <button
                    key={r.key || "all"}
                    type="button"
                    onClick={() => setRole(r.key)}
                    data-testid={`global-search-role-${r.key || "all"}`}
                    className={`rounded-full border px-3 py-1.5 font-head text-xs font-bold uppercase ${
                      role === r.key ? "border-[#2E7D6B] bg-[#2E7D6B] text-white" : "border-[#E1D9C6] bg-white text-[#4B5866]"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}

            <div className="max-h-[60vh] overflow-y-auto">
              {q.trim().length < 2 ? (
                <div className="px-6 py-8 text-center">
                  <p className="font-head text-sm text-[#4B5866]">Type at least 2 characters to search.</p>
                  <p className="mt-2 font-body text-xs text-[#4B5866]">Filters let you narrow results by role.</p>
                </div>
              ) : loading ? (
                <div className="px-6 py-8 text-center font-mono text-xs uppercase text-[#4B5866]">Searching…</div>
              ) : results.length === 0 ? (
                <div className="px-6 py-8 text-center font-body text-sm text-[#4B5866]">No matches.</div>
              ) : (
                <ul>
                  {results.map((u) => {
                    const chip = ROLE_CHIP[u.role] || { bg: "#EFEADF", fg: "#4B5866", label: u.role };
                    return (
                      <li key={u.id}>
                        <button
                          type="button"
                          onClick={() => openProfile(u)}
                          data-testid={`global-search-result-${u.id}`}
                          className="flex w-full items-center gap-3 border-b border-[#E1D9C6] px-4 py-3 text-left transition last:border-b-0 hover:bg-[#FAFAF3]"
                        >
                          <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-[#DDEEE9]">
                            {u.photo_url ? <img src={u.photo_url} alt="" className="h-full w-full object-cover" /> : <span className="font-display text-lg text-[#2E7D6B]">{u.name.slice(0, 1).toUpperCase()}</span>}
                          </div>
                          <div className="flex-1">
                            <p className="font-head text-sm font-bold">{u.name}</p>
                            <p className="font-mono text-xs uppercase text-[#4B5866]">{u.city || "—"}</p>
                          </div>
                          <span className="rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-widest" style={{ backgroundColor: chip.bg, color: chip.fg }}>{chip.label}</span>
                          {u.is_private && <Lock size={14} className="text-[#4B5866]" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {lockedNotice && (
              <div className="border-t border-[#E1D9C6] bg-[#FDF3EA] px-4 py-3" data-testid="global-search-locked-notice">
                <p className="flex items-center gap-2 font-head text-sm font-bold text-[#1A2530]">
                  <Lock size={14} /> {lockedNotice.name} has set their profile to private.
                </p>
                <p className="mt-1 font-body text-xs text-[#4B5866]">Only they and their coach can see the details.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
