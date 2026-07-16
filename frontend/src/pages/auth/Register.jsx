import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { ArrowLeft, ClipboardList, Trophy, Baby, School } from "lucide-react";

const ROLES = [
  { key: "coach", label: "Coach", icon: ClipboardList, blurb: "I run one or more teams" },
  { key: "athlete", label: "Athlete", icon: Trophy, blurb: "I train and compete (free forever)" },
  { key: "parent", label: "Parent", icon: Baby, blurb: "I follow my child's progress" },
  { key: "academy_owner", label: "Academy", icon: School, blurb: "I run an academy or club" },
];

export default function Register() {
  const { register, googleLogin } = useAuth();
  const nav = useNavigate();
  const [role, setRole] = useState("coach");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState("US");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await register({ name: name.trim(), email: email.trim(), password, role, country });
    setBusy(false);
    if (res.ok) {
      toast.success(`Welcome to CAAMP, ${res.user.name}!`);
      nav("/app", { replace: true });
    } else {
      toast.error(res.error);
    }
  };

  const google = async () => {
    const gname = window.prompt("Google sign-up stub — enter your name:", "");
    if (!gname) return;
    const gemail = window.prompt("Enter your Google email:", "");
    if (!gemail) return;
    setBusy(true);
    const res = await googleLogin({ email: gemail.trim(), name: gname, role, country });
    setBusy(false);
    if (res.ok) {
      toast.success(`Welcome, ${res.user.name}`);
      nav("/app", { replace: true });
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="container-app py-6">
        <Link to="/" className="inline-flex items-center gap-2 font-head text-sm font-bold uppercase" data-testid="register-back-home">
          <ArrowLeft size={16} /> Back to site
        </Link>
      </div>
      <div className="container-app grid gap-10 py-8 md:grid-cols-2">
        <div>
          <h1 className="font-display text-6xl leading-none">JOIN CAAMP.</h1>
          <p className="mt-4 max-w-md font-body text-lg text-black/70">
            Pick your role — you can always be more than one later. Athletes are free forever;
            coaches get a 45-day Pro trial.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4">
            {ROLES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRole(r.key)}
                data-testid={`register-role-${r.key}`}
                className={`flex flex-col items-start gap-3 border-2 border-black p-4 text-left transition ${
                  role === r.key ? "bg-[#CCFF00] shadow-brutal" : "bg-white hover:bg-zinc-50"
                }`}
              >
                <r.icon size={22} strokeWidth={2.5} />
                <div>
                  <p className="font-head text-lg font-bold">{r.label}</p>
                  <p className="mt-1 font-body text-xs text-black/70">{r.blurb}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="border-2 border-black p-6 shadow-brutal md:p-8">
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest">Full name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                data-testid="register-name"
                className="mt-1 w-full border-2 border-black bg-white px-3 py-3 font-body text-base"
              />
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest">Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="register-email"
                className="mt-1 w-full border-2 border-black bg-white px-3 py-3 font-body text-base"
              />
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest">Password</span>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="register-password"
                className="mt-1 w-full border-2 border-black bg-white px-3 py-3 font-body text-base"
              />
              <span className="mt-1 block font-body text-xs text-black/60">Minimum 6 characters.</span>
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest">Country</span>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                data-testid="register-country"
                className="mt-1 w-full border-2 border-black bg-white px-3 py-3 font-body text-base"
              >
                {["US","CA","GB","DE","FR","IN","BR","AU","JP","ZA","MX","AE","SG","PL"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={busy}
              data-testid="register-submit"
              className="w-full border-2 border-black bg-black px-4 py-3 font-head text-base font-bold uppercase text-white shadow-brutal transition active:translate-x-1 active:translate-y-1 active:shadow-none disabled:opacity-50"
            >
              {busy ? "Creating account…" : `Create ${role.replace("_", " ")} account`}
            </button>
          </form>
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-black/20" />
            <span className="font-mono text-xs uppercase tracking-widest text-black/50">or</span>
            <div className="h-px flex-1 bg-black/20" />
          </div>
          <button
            type="button"
            onClick={google}
            data-testid="register-google"
            className="w-full border-2 border-black bg-white px-4 py-3 font-head text-base font-bold uppercase shadow-brutal-sm hover:bg-zinc-50"
          >
            Continue with Google
          </button>
          <p className="mt-4 text-center font-body text-sm text-black/70">
            Already have an account?{" "}
            <Link to="/login" className="font-bold underline" data-testid="register-to-login">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
