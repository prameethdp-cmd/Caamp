import { Link, useNavigate } from "react-router-dom";
import { LogOut, Bell, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AppHeader({ subtitle, extra }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#E1D9C6] bg-white">
      <div className="container-app flex h-16 items-center justify-between gap-3">
        <Link to="/app" className="flex items-center gap-2" data-testid="app-logo">
          <span className="grid h-8 w-8 place-items-center border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white font-display text-lg text-black">
            C
          </span>
          <div className="hidden sm:block">
            <p className="font-display text-lg leading-none">CAAMP</p>
            {subtitle && <p className="font-mono text-[10px] uppercase tracking-widest text-black/60">{subtitle}</p>}
          </div>
        </Link>
        <div className="flex items-center gap-2">
          {extra}
          <button
            type="button"
            aria-label="Notifications"
            className="relative grid h-10 w-10 place-items-center rounded-2xl border border-[#E1D9C6] rounded-xl bg-white shadow-soft"
            data-testid="app-notifications-btn"
          >
            <Bell size={16} />
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-[#E60000] text-[9px] font-black text-white">
              0
            </span>
          </button>
          <div
            className="hidden items-center gap-2 border border-[#E1D9C6] rounded-xl bg-white px-3 py-2 shadow-soft sm:flex"
            data-testid="app-user-chip"
          >
            <User size={14} />
            <div className="text-left">
              <p className="font-head text-xs font-bold uppercase leading-none">{user?.name}</p>
              <p className="font-mono text-[10px] uppercase leading-none text-black/60">{user?.role}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Sign out"
            onClick={() => {
              logout();
              nav("/", { replace: true });
            }}
            data-testid="app-logout-btn"
            className="grid h-10 w-10 place-items-center rounded-2xl border border-[#E1D9C6] rounded-xl bg-white shadow-soft hover:bg-zinc-50"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
