import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/features", label: "Features" },
  { to: "/pricing", label: "Pricing" },
  { to: "/privacy", label: "Privacy" },
];

export default function MarketingNav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b-2 border-black bg-[#050505] text-white">
      <div className="container-app flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-testid="marketing-logo">
          <span className="grid h-9 w-9 place-items-center border-2 border-white bg-[#CCFF00] font-display text-2xl text-black">
            C
          </span>
          <span className="font-display text-2xl tracking-tight">CAAMP</span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `font-head text-sm font-semibold uppercase tracking-wider transition ${
                  isActive ? "text-[#CCFF00]" : "text-white hover:text-[#CCFF00]"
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
            className="font-head text-sm font-semibold uppercase tracking-wider text-white hover:text-[#CCFF00]"
            data-testid="marketing-signin-btn"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="border-2 border-white bg-[#CCFF00] px-4 py-2 font-head text-sm font-bold uppercase text-black shadow-brutal-lime transition active:translate-x-1 active:translate-y-1 active:shadow-none"
            data-testid="marketing-getstarted-btn"
          >
            Get started
          </Link>
        </div>
        <button
          type="button"
          className="grid h-10 w-10 place-items-center border-2 border-white md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          data-testid="marketing-menu-toggle"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="border-t-2 border-white/20 bg-black md:hidden">
          <div className="container-app flex flex-col gap-2 py-4">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `border-2 px-4 py-3 font-head text-base font-bold uppercase ${
                    isActive
                      ? "border-[#CCFF00] bg-[#CCFF00] text-black"
                      : "border-white/20 text-white"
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
                className="flex-1 border-2 border-white px-4 py-3 text-center font-head font-bold uppercase"
                data-testid="marketing-signin-mobile-btn"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="flex-1 border-2 border-white bg-[#CCFF00] px-4 py-3 text-center font-head font-bold uppercase text-black"
                data-testid="marketing-getstarted-mobile-btn"
              >
                Start
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
