import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { ChevronLeft, Search, School } from "lucide-react";

export default function AcademiesTile() {
  const [mine, setMine] = useState([]);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [code, setCode] = useState("");

  const load = async () => {
    try { const r = await api.get("/academies/mine"); setMine(r.data); } catch (e) { /* ignore */ }
  };
  useEffect(() => { load(); }, []);

  const doSearch = async () => {
    try { const r = await api.get("/academies/search", { params: { q: search } }); setResults(r.data); } catch (e) { toast.error("Search failed"); }
  };

  const requestJoin = async () => {
    if (!code.trim()) return;
    try {
      await api.post("/academies/join-request", { code: code.trim().toUpperCase() });
      toast.success("Request sent to academy owner");
      setCode("");
    } catch (e) { toast.error(e.response?.data?.detail || "Invalid code"); }
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Coach · Academies" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="academies-back"><ChevronLeft size={16} /> Dashboard</Link>
        <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">My Academies.</h1>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft">
            <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Search academies</p>
            <div className="mt-3 flex gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or city" data-testid="academies-search-input" className="input-field" />
              <button type="button" onClick={doSearch} data-testid="academies-search-btn" className="btn-outline text-sm"><Search size={14} /> Search</button>
            </div>
            <div className="mt-4 space-y-2">
              {results.map((a) => (
                <div key={a.id} className="rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
                  <p className="font-head text-base font-bold">{a.name}</p>
                  <p className="font-body text-sm text-[#4B5866]">{a.sport} · {a.location}</p>
                  <p className="mt-1 font-mono text-xs uppercase text-[#4B5866]">Ask for code: <b>{a.join_code}</b></p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft">
            <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Request to join with a code</p>
            <div className="mt-3 flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABC123" maxLength={6}
                     data-testid="academies-code-input" className="input-field font-mono text-lg font-bold uppercase tracking-widest" />
              <button type="button" onClick={requestJoin} data-testid="academies-request-btn" className="btn-primary text-sm">Request</button>
            </div>
            <div className="mt-6 border-t border-[#E1D9C6] pt-4">
              <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Academies you are in</p>
              {mine.length === 0 ? (
                <p className="mt-2 font-body text-sm text-[#4B5866]">Not part of any academy yet.</p>
              ) : mine.map((a) => (
                <div key={a.id} className="mt-2 flex items-center gap-2">
                  <School size={16} className="text-[#2E7D6B]" />
                  <span className="font-head text-sm">{a.name} · <span className="font-body text-[#4B5866]">{a.location}</span></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
