import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import AppHeader from "@/components/AppHeader";
import InstallPrompt from "@/components/InstallPrompt";
import InfoTip from "@/components/InfoTip";
import ReferralCard from "@/components/ReferralCard";
import ThemeToggle from "@/components/ThemeToggle";
import { toast } from "sonner";
import {
  Users,
  CalendarCheck2,
  ListChecks,
  ClipboardList,
  Wallet,
  UserPlus,
  School,
  Swords,
  Trophy,
  BarChart3,
  Medal,
  Settings,
  ShieldCheck,
  ChevronDown,
  Plus,
} from "lucide-react";

const tiles = [
  { key: "teams", label: "Teams", icon: Users, color: "bg-[#2E7D6B] text-white", to: "/app/coach/teams", info: "Create teams, share joining codes and manage them here." },
  { key: "attendance", label: "Attendance", icon: CalendarCheck2, color: "bg-white", to: "/app/coach/attendance", info: "Mark athletes present/late/absent/excused once practice starts." },
  { key: "roster", label: "Roster", icon: ListChecks, color: "bg-white", to: "/app/coach/roster", info: "Every athlete on the team with photo, name and attendance %." },
  { key: "tasks", label: "Tasks", icon: ClipboardList, color: "bg-white", to: "/app/coach/tasks", info: "Assign small tasks to one or many athletes, then grade with feedback." },
  { key: "fees", label: "Fees", icon: Wallet, color: "bg-white", to: "/app/coach/fees", info: "Track who has paid, how much and when — in your local currency." },
  { key: "assistant", label: "Assistant Coach", icon: UserPlus, color: "bg-white", to: "/app/coach/assistant", info: "Share your code to let others assist you, or use their code to assist them." },
  { key: "academies", label: "My Academies", icon: School, color: "bg-white", to: "/app/coach/academies", info: "Search academies and request to join." },
  { key: "practice-matches", label: "Practice Matches", icon: Swords, color: "bg-white", to: "/app/coach/practice-matches", info: "Informal matches with running scores across your teams." },
  { key: "tournaments", label: "Tournaments", icon: Trophy, color: "bg-white", to: "/app/coach/tournaments", info: "Create tournaments and score with sport-specific templates." },
  { key: "leaderboard", label: "Leaderboard", icon: Medal, color: "bg-white", to: "/app/coach/leaderboard", info: "Team → City → State → National, with age and sport filters." },
  { key: "verify", label: "Verify History", icon: ShieldCheck, color: "bg-white", to: "/app/coach/verify-history", info: "Approve or decline athletes' self-added tournament certificates." },
  { key: "insights", label: "Insights & Reports", icon: BarChart3, color: "bg-white", to: "/app/coach/insights", info: "Attendance trends plus CSV and PDF exports." },
  { key: "settings", label: "Settings", icon: Settings, color: "bg-white", to: "/app/settings", info: "Notifications, profile and preferences." },
];

export default function CoachDashboard() {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [activeTeamId, setActiveTeamId] = useState(null);
  const nav = useNavigate();

  useEffect(() => {
    api
      .get("/teams")
      .then((r) => {
        setTeams(r.data);
        if (r.data.length && !activeTeamId) setActiveTeamId(r.data[0].id);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeTeam = teams.find((t) => t.id === activeTeamId) || teams[0];

  return (
    <div className="min-h-screen bg-white pb-safe">
      <AppHeader subtitle={`Coach · ${user?.name?.split(" ")[0] || ""}`} />
      <InstallPrompt />

      <div className="container-app py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl leading-none sm:text-6xl">HEY, {(user?.name || "").toUpperCase().split(" ")[0]}.</h1>
            <p className="mt-2 font-body text-base text-black/70">Run your team like clockwork.</p>
          </div>
          <ThemeToggle />
        </div>

        {/* Team switcher */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="flex-1">
            <p className="font-mono text-xs uppercase tracking-widest text-black/60">Active team</p>
            {teams.length > 0 ? (
              <div className="mt-1 flex items-center gap-2">
                <div className="relative">
                  <select
                    value={activeTeam?.id || ""}
                    onChange={(e) => setActiveTeamId(e.target.value)}
                    data-testid="team-switcher"
                    className="appearance-none border border-[#E1D9C6] rounded-xl bg-white pl-4 pr-10 py-3 font-head text-lg font-bold uppercase shadow-soft focus:shadow-soft"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>{`${t.name} · ${t.sport}`}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" size={16} />
                </div>
                <InfoTip label="Flip between all teams you own. Create more from the Teams tile." testid="team-switcher-info" />
              </div>
            ) : (
              <p className="mt-1 font-head text-lg">No teams yet — start with the Teams tile.</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => nav("/app/coach/teams")}
            data-testid="new-team-cta"
            className="inline-flex items-center gap-2 border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white px-4 py-3 font-head text-sm font-bold uppercase shadow-soft transition active:translate-x-1 active:translate-y-1 active:shadow-none"
          >
            <Plus size={16} /> New team
          </button>
        </div>

        {/* Tile grid */}
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {tiles.map((t) => (
            <Tile key={t.key} tile={t} disabled={!activeTeam && t.needsTeam} activeTeamId={activeTeam?.id} />
          ))}
        </div>

        {/* Referral share */}
        <div className="mt-6">
          <ReferralCard />
        </div>

        {/* All 12 tiles are now functional */}
      </div>
    </div>
  );
}

function Tile({ tile, activeTeamId }) {
  const nav = useNavigate();
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          if (!activeTeamId && tile.key !== "teams" && tile.key !== "assistant" && tile.key !== "academies" && tile.key !== "leaderboard" && tile.key !== "settings" && tile.key !== "verify") {
            toast.error("Create a team first.");
            nav("/app/coach/teams");
            return;
          }
          const needsTeam = ["attendance", "roster", "tasks", "fees", "insights", "practice-matches"].includes(tile.key);
          const url = needsTeam && activeTeamId ? `${tile.to}?team=${activeTeamId}` : tile.to;
          nav(url);
        }}
        data-testid={`coach-tile-${tile.key}`}
        className={`tile-active flex h-full min-h-[160px] w-full flex-col items-start justify-between border border-[#E1D9C6] rounded-2xl p-4 text-left shadow-soft ${tile.color}`}
      >
        <div className="flex w-full items-start justify-between">
          <div className="grid h-11 w-11 place-items-center rounded-2xl border border-[#E1D9C6] rounded-xl bg-white">
            <tile.icon size={22} strokeWidth={2.5} />
          </div>
        </div>
        <div className="w-full">
          <p className="font-head text-lg font-bold leading-tight">{tile.label}</p>
        </div>
      </button>
      <div className="absolute right-2 top-2">
        <InfoTip label={tile.info} testid={`coach-tile-info-${tile.key}`} />
      </div>
    </div>
  );
}
