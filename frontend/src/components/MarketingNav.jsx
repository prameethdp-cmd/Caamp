import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/features", label: "Features" },
  { to: "/pricing", label: "Pricing" },
  { to: "/privacy", label: "Privacy" },
  { to: "/terms", label: "Terms" },
];

export default function MarketingNav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-[#E1D9C6] bg-[#F4F0E6]/85 backdrop-blur">
      <div className="container-app flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-testid="marketing-logo">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#2E7D6B] font-display text-2xl leading-none text-white">
            C
          </span>
          <span className="font-display text-2xl leading-none tracking-tight text-[#1A2530]">CAAMP</span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `font-head text-sm font-semibold transition ${
                  isActive ? "text-[#2E7D6B]" : "text-[#4B5866] hover:text-[#1A2530]"
                }`
              }
              data-testid={`marketing-nav-${l.label.toLowerCase()}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/login"
            className="font-head text-sm font-semibold text-[#4B5866] hover:text-[#1A2530]"
            data-testid="marketing-signin-btn"
          >
            Sign in
          </Link>
          <Link to="/register" className="btn-primary text-sm" data-testid="marketing-getstarted-btn">
            Start free
          </Link>
        </div>
        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-xl border border-[#E1D9C6] bg-white md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          data-testid="marketing-menu-toggle"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="border-t border-[#E1D9C6] bg-[#F4F0E6] md:hidden">
          <div className="container-app flex flex-col gap-2 py-4">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl border px-4 py-3 font-head text-base font-bold ${
                    isActive
                      ? "border-[#2E7D6B] bg-[#DDEEE9] text-[#2E7D6B]"
                      : "border-[#E1D9C6] bg-white text-[#1A2530]"
                  }`
                }
                data-testid={`marketing-nav-mobile-${l.label.toLowerCase()}`}
              >
                {l.label}
              </NavLink>
            ))}
            <div className="mt-2 flex gap-2">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="btn-outline flex-1 justify-center text-sm"
                data-testid="marketing-signin-mobile-btn"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="btn-primary flex-1 justify-center text-sm"
                data-testid="marketing-getstarted-mobile-btn"
              >
                Start free
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
