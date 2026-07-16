import { Link } from "react-router-dom";

export default function MarketingFooter() {
  return (
    <footer className="border-t-2 border-black bg-[#050505] text-white">
      <div className="container-app grid gap-10 py-16 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center border-2 border-white bg-[#CCFF00] font-display text-2xl text-black">
              C
            </span>
            <span className="font-display text-2xl">CAAMP</span>
          </div>
          <p className="mt-4 max-w-xs font-body text-sm text-zinc-400">
            The sports team OS for coaches, athletes, parents & academies —
            worldwide, installable, and built for the field.
          </p>
        </div>
        <div>
          <h4 className="font-head text-sm font-bold uppercase tracking-widest text-[#CCFF00]">
            Product
          </h4>
          <ul className="mt-4 space-y-2 font-body text-sm text-zinc-300">
            <li><Link to="/features" className="hover:text-white">Features</Link></li>
            <li><Link to="/pricing" className="hover:text-white">Pricing</Link></li>
            <li><Link to="/register" className="hover:text-white">Get started</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-head text-sm font-bold uppercase tracking-widest text-[#CCFF00]">
            Roles
          </h4>
          <ul className="mt-4 space-y-2 font-body text-sm text-zinc-300">
            <li>Coaches</li>
            <li>Athletes</li>
            <li>Parents</li>
            <li>Academies</li>
          </ul>
        </div>
        <div>
          <h4 className="font-head text-sm font-bold uppercase tracking-widest text-[#CCFF00]">
            Legal
          </h4>
          <ul className="mt-4 space-y-2 font-body text-sm text-zinc-300">
            <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li>Terms (soon)</li>
            <li>Contact (soon)</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-app flex flex-col justify-between gap-4 py-6 md:flex-row">
          <p className="font-body text-xs text-zinc-500">
            © {new Date().getFullYear()} CAAMP. A Progressive Web App — no App Store required.
          </p>
          <p className="font-mono text-xs text-zinc-500">v0.1 · Field-ready</p>
        </div>
      </div>
    </footer>
  );
}
