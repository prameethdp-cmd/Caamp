import { Link } from "react-router-dom";

export default function MarketingFooter() {
  return (
    <footer className="border-t border-[#E1D9C6] bg-[#EFEADF]">
      <div className="container-app grid gap-10 py-16 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#2E7D6B] font-display text-2xl leading-none text-white">
              C
            </span>
            <span className="font-display text-2xl leading-none text-[#1A2530]">CAAMP</span>
          </div>
          <p className="mt-4 max-w-xs font-body text-sm text-[#4B5866]">
            A single home for coaches, athletes, parents and academies — installable, offline-friendly and built to work outdoors.
          </p>
        </div>
        <div>
          <h4 className="font-head text-sm font-bold uppercase tracking-widest text-[#2E7D6B]">Product</h4>
          <ul className="mt-4 space-y-2 font-body text-sm text-[#4B5866]">
            <li><Link to="/features" className="hover:text-[#1A2530]">Features</Link></li>
            <li><Link to="/pricing" className="hover:text-[#1A2530]">Pricing</Link></li>
            <li><Link to="/register" className="hover:text-[#1A2530]">Get started</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-head text-sm font-bold uppercase tracking-widest text-[#2E7D6B]">Roles</h4>
          <ul className="mt-4 space-y-2 font-body text-sm text-[#4B5866]">
            <li>Coaches</li>
            <li>Athletes</li>
            <li>Parents</li>
            <li>Academies</li>
          </ul>
        </div>
        <div>
          <h4 className="font-head text-sm font-bold uppercase tracking-widest text-[#2E7D6B]">Legal</h4>
          <ul className="mt-4 space-y-2 font-body text-sm text-[#4B5866]">
            <li><Link to="/privacy" className="hover:text-[#1A2530]">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-[#1A2530]">Terms &amp; Conditions</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[#E1D9C6]">
        <div className="container-app flex flex-col justify-between gap-4 py-6 md:flex-row">
          <p className="font-body text-xs text-[#4B5866]">
            © {new Date().getFullYear()} CAAMP. Installable Progressive Web App — no app store required.
          </p>
          <p className="font-mono text-xs text-[#4B5866]">v0.2 · Field-ready</p>
        </div>
      </div>
    </footer>
  );
}
