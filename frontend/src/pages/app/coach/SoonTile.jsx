import { Link, useParams } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import { ChevronLeft, Construction } from "lucide-react";

const LABELS = {
  assistant: "Assistant Coach",
  academies: "My Academies",
  "practice-matches": "Practice Matches",
  tournaments: "Tournaments",
  leaderboard: "Leaderboard",
  insights: "Insights & Reports",
  settings: "Settings",
};

export default function SoonTile() {
  const { key } = useParams();
  const label = LABELS[key] || "Coming soon";
  return (
    <div className="min-h-screen bg-white pb-safe">
      <AppHeader subtitle={`Coach · ${label}`} />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold uppercase" data-testid="soon-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <div className="mt-8 border border-[#E1D9C6] rounded-2xl p-10 shadow-soft">
          <div className="flex items-start gap-5">
            <div className="grid h-16 w-16 place-items-center border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white">
              <Construction size={30} strokeWidth={2.5} />
            </div>
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-black/60">Roadmap</p>
              <h1 className="mt-1 font-display text-5xl leading-none">{label.toUpperCase()}.</h1>
              <p className="mt-4 max-w-2xl font-body text-base text-black/70">
                This tile is scaffolded for v2 delivery. The account, permissions and data layer that
                back this feature are already in place — the interactive UI ships next.
              </p>
              <Link
                to="/app"
                data-testid="soon-return"
                className="mt-6 inline-flex border border-[#1A2530] rounded-xl bg-[#1A2530] px-5 py-3 font-head text-sm font-bold uppercase text-white shadow-soft"
              >
                Back to dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
