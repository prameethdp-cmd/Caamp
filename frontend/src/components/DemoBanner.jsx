import { Copy } from "lucide-react";
import { toast } from "sonner";

const DEMOS = [
  { role: "Coach", email: "admin@caamp.app", password: "Admin123!", blurb: "Pre-seeded team, athletes, tasks, fees, tournament" },
  { role: "Athlete", email: "athlete@caamp.app", password: "Athlete123!", blurb: "Already on the demo coach's team" },
  { role: "Parent", email: "parent@caamp.app", password: "Parent123!", blurb: "Linked to the demo athlete" },
  { role: "Academy", email: "academy@caamp.app", password: "Academy123!", blurb: "Owns 'Sunset Sports Academy'" },
];

export default function DemoBanner({ onPick, compact = false }) {
  const copy = (text) => {
    try { navigator.clipboard.writeText(text); toast.success("Copied"); } catch { toast.info(text); }
  };
  return (
    <div className="rounded-2xl border border-[#E58A4C]/40 bg-[#FDF3EA] p-4" data-testid="demo-banner">
      <div className="flex items-start gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E58A4C] font-mono text-xs font-bold text-white">β</span>
        <div className="min-w-0">
          <p className="font-head text-sm font-bold text-[#1A2530]">Try CAAMP with a demo account</p>
          <p className="mt-1 font-body text-xs text-[#4B5866]">
            Same credentials can be reused by anyone — try minor-athlete signup on the Register page to test parental consent + verification.
          </p>
        </div>
      </div>
      <div className={`mt-3 grid gap-2 ${compact ? "grid-cols-1" : "sm:grid-cols-2"}`}>
        {DEMOS.map((d) => (
          <button
            key={d.email}
            type="button"
            onClick={() => onPick ? onPick(d) : copy(`${d.email} / ${d.password}`)}
            data-testid={`demo-account-${d.role.toLowerCase()}`}
            className="group flex items-start justify-between gap-2 rounded-xl border border-[#E1D9C6] bg-white p-3 text-left hover:border-[#2E7D6B]"
          >
            <div className="min-w-0 flex-1">
              <p className="font-head text-xs font-bold uppercase tracking-widest text-[#2E7D6B]">{d.role}</p>
              <p className="mt-1 truncate font-mono text-xs text-[#1A2530]">{d.email}</p>
              <p className="font-mono text-xs text-[#4B5866]">{d.password}</p>
              <p className="mt-1 font-body text-[11px] text-[#4B5866]">{d.blurb}</p>
            </div>
            <Copy size={14} className="mt-1 text-[#4B5866] opacity-70 group-hover:opacity-100" />
          </button>
        ))}
      </div>
    </div>
  );
}
