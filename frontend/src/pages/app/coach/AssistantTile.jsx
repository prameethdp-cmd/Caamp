import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { ChevronLeft, Copy, UserPlus } from "lucide-react";

export default function AssistantTile() {
  const [myCode, setMyCode] = useState("");
  const [assisting, setAssisting] = useState([]);
  const [leading, setLeading] = useState([]);
  const [code, setCode] = useState("");

  const loadAll = async () => {
    try {
      const [c, a, l] = await Promise.all([
        api.get("/assistant/my-code"),
        api.get("/assistant/my-assistants"),
        api.get("/assistant/leading"),
      ]);
      setMyCode(c.data.code);
      setAssisting(a.data);
      setLeading(l.data);
    } catch (e) { toast.error("Could not load"); }
  };

  useEffect(() => { loadAll(); }, []);

  const join = async () => {
    if (!code.trim()) return;
    try {
      const { data } = await api.post("/assistant/join", { code: code.trim().toUpperCase() });
      toast.success(`You are now assisting ${data.lead.name}`);
      setCode("");
      loadAll();
    } catch (e) { toast.error(e.response?.data?.detail || "Invalid code"); }
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Coach · Assistant" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="assistant-back"><ChevronLeft size={16} /> Dashboard</Link>
        <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Assistant Coach.</h1>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft">
            <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Your assistant code</p>
            <div className="mt-3 flex items-center gap-2">
              <span className="rounded-lg border border-dashed border-[#2E7D6B] bg-[#DDEEE9] px-4 py-3 font-mono text-3xl font-black tracking-widest text-[#2E7D6B]" data-testid="assistant-my-code">{myCode || "—"}</span>
              <button type="button" onClick={() => { navigator.clipboard.writeText(myCode); toast.success("Copied"); }} className="grid h-12 w-12 place-items-center rounded-xl border border-[#E1D9C6] bg-white shadow-soft"><Copy size={16} /></button>
            </div>
            <p className="mt-3 font-body text-sm text-[#4B5866]">Share this code with another coach so they can assist you.</p>
            <div className="mt-6 border-t border-[#E1D9C6] pt-4">
              <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">People assisting you</p>
              {assisting.length === 0 ? (
                <p className="mt-2 font-body text-sm text-[#4B5866]">No assistants yet.</p>
              ) : assisting.map((a) => (
                <p key={a.id} className="mt-2 font-head text-sm">{a.name} · <span className="font-body text-[#4B5866]">{a.email}</span></p>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft">
            <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Assist another coach</p>
            <div className="mt-3 flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABC123" maxLength={6} data-testid="assistant-code-input" className="input-field font-mono text-lg font-bold uppercase tracking-widest" />
              <button type="button" onClick={join} data-testid="assistant-join-btn" className="btn-primary text-sm"><UserPlus size={16} /> Assist</button>
            </div>
            <div className="mt-6 border-t border-[#E1D9C6] pt-4">
              <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Coaches you are assisting</p>
              {leading.length === 0 ? (
                <p className="mt-2 font-body text-sm text-[#4B5866]">You are not assisting any coach yet.</p>
              ) : leading.map((a) => (
                <p key={a.id} className="mt-2 font-head text-sm">{a.name} · <span className="font-body text-[#4B5866]">{a.email}</span></p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
