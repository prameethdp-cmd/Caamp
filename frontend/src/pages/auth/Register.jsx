import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { ArrowLeft, ClipboardList, Trophy, Baby, School, Info } from "lucide-react";
import { startEmergentGoogleLogin } from "@/pages/auth/AuthCallback";
import DemoBanner from "@/components/DemoBanner";
import PasswordInput from "@/components/PasswordInput";

const ROLES = [
  { key: "coach", label: "Coach", icon: ClipboardList, blurb: "I run one or more teams" },
  { key: "athlete", label: "Athlete", icon: Trophy, blurb: "I train and compete (free forever)" },
  { key: "parent", label: "Parent", icon: Baby, blurb: "I follow my child's progress" },
  { key: "academy_owner", label: "Academy", icon: School, blurb: "I run an academy or club" },
];

const COUNTRIES = ["US","GB","DE","FR","IN","CA","AU","SG","AE","JP","BR","MX","ZA"];

function calcAge(dobStr) {
  if (!dobStr) return null;
  const d = new Date(dobStr);
  if (Number.isNaN(d.getTime())) return null;
  const t = new Date();
  let a = t.getFullYear() - d.getFullYear();
  const m = t.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < d.getDate())) a--;
  return a;
}

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [role, setRole] = useState("coach");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState("US");
  const [dob, setDob] = useState("");
  const [minAge, setMinAge] = useState(13);
  const [parentName, setParentName] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [parentPassword, setParentPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const age = useMemo(() => calcAge(dob), [dob]);
  const isMinor = role === "athlete" && age != null && age < minAge;

  useEffect(() => {
    api.get("/meta/legal-age", { params: { country } }).then((r) => setMinAge(r.data.min_age)).catch(() => {});
  }, [country]);

  const submit = async (e) => {
    e.preventDefault();
    if (role === "athlete" && !dob) {
      toast.error("Please enter your date of birth.");
      return;
    }
    if (isMinor && (!parentName.trim() || !parentEmail.trim() || parentPassword.length < 6)) {
      toast.error("A parent account is required for athletes under " + minAge + ". Please fill in the parent details.");
      return;
    }
    setBusy(true);
    const payload = { name: name.trim(), email: email.trim(), password, role, country };
    if (role === "athlete") payload.dob = dob;
    if (isMinor) {
      payload.parent = {
        name: parentName.trim(),
        email: parentEmail.trim(),
        password: parentPassword,
      };
    }
    const res = await register(payload);
    setBusy(false);
    if (res.ok) {
      toast.success(`Welcome to CAAMP, ${res.user.name}!`);
      nav("/app", { replace: true });
    } else {
      toast.error(res.error);
    }
  };

  const google = () => {
    startEmergentGoogleLogin({ role, country });
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] text-[#1A2530]">
      <div className="container-app py-6">
        <Link to="/" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="register-back-home">
          <ArrowLeft size={16} /> Back to site
        </Link>
      </div>
      <div className="container-app grid gap-10 py-8 md:grid-cols-2">
        <div>
          <h1 className="font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Join CAAMP.</h1>
          <p className="mt-4 max-w-md font-body text-lg text-[#4B5866]">
            Pick your role. Athletes are free forever; coaches get a 14-day Pro trial with no card.
          </p>

          <div className="mt-6">
            <DemoBanner />
            <p className="mt-3 font-body text-xs text-[#4B5866]">
              <b>Testing minor sign-up?</b> Pick <b>Athlete</b> below and set the date of birth so the age is under the country's digital-consent age (e.g. US → any date after {new Date().getFullYear() - 13}). A parent-block will appear so you can walk the full consent + verification flow.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4">
            {ROLES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRole(r.key)}
                data-testid={`register-role-${r.key}`}
                className={`flex flex-col items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  role === r.key
                    ? "border-[#2E7D6B] bg-[#DDEEE9] shadow-soft"
                    : "border-[#E1D9C6] bg-white hover:border-[#2E7D6B]/50"
                }`}
              >
                <div className={`grid h-11 w-11 place-items-center rounded-xl ${role === r.key ? "bg-[#2E7D6B] text-white" : "bg-[#EFEADF] text-[#2E7D6B]"}`}>
                  <r.icon size={22} strokeWidth={2.25} />
                </div>
                <div>
                  <p className="font-head text-lg font-bold">{r.label}</p>
                  <p className="mt-1 font-body text-xs text-[#4B5866]">{r.blurb}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#E1D9C6] bg-white p-6 shadow-soft md:p-8">
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Full name</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} data-testid="register-name" className="input-field mt-1" />
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Email</span>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="register-email" className="input-field mt-1" />
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Password</span>
              <PasswordInput required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} data-testid="register-password" toggleTestId="register-password-toggle" className="input-field mt-1" />
              <span className="mt-1 block font-body text-xs text-[#4B5866]">Minimum 6 characters.</span>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Country</span>
                <select value={country} onChange={(e) => setCountry(e.target.value)} data-testid="register-country" className="input-field mt-1">
                  {COUNTRIES.map((c) => (<option key={c} value={c}>{c}</option>))}
                </select>
              </label>
              {role === "athlete" && (
                <label className="block">
                  <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Date of birth</span>
                  <input required type="date" value={dob} onChange={(e) => setDob(e.target.value)} data-testid="register-dob" className="input-field mt-1" />
                </label>
              )}
            </div>

            {isMinor && (
              <div className="mt-2 space-y-3 rounded-2xl border border-[#E58A4C]/40 bg-[#FDF3EA] p-4" data-testid="register-minor-block">
                <div className="flex items-start gap-2">
                  <Info size={16} className="mt-0.5 text-[#E58A4C]" />
                  <div>
                    <p className="font-head text-sm font-bold text-[#1A2530]">A parent has to sign up too</p>
                    <p className="mt-1 font-body text-xs text-[#4B5866]">
                      In {country} the digital-consent age is {minAge}. Please have a parent create their account in the same flow — it will be linked to yours automatically.
                    </p>
                  </div>
                </div>
                <label className="block">
                  <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Parent full name</span>
                  <input required value={parentName} onChange={(e) => setParentName(e.target.value)} data-testid="register-parent-name" className="input-field mt-1" />
                </label>
                <label className="block">
                  <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Parent email</span>
                  <input required type="email" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} data-testid="register-parent-email" className="input-field mt-1" />
                </label>
                <label className="block">
                  <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Parent password</span>
                  <PasswordInput required minLength={6} value={parentPassword} onChange={(e) => setParentPassword(e.target.value)} data-testid="register-parent-password" toggleTestId="register-parent-password-toggle" className="input-field mt-1" />
                </label>
              </div>
            )}

            <button type="submit" disabled={busy} data-testid="register-submit" className="btn-primary mt-4 w-full">
              {busy ? "Creating account…" : `Create ${role.replace("_", " ")} account`}
            </button>
            <p className="mt-3 rounded-xl border border-dashed border-[#E1D9C6] bg-[#FAFAF3] px-3 py-2 font-body text-xs leading-relaxed text-[#4B5866]" data-testid="register-coppa-notice">
              Age verification &amp; parental consent for minors via a proven third-party service (COPPA / GDPR-K) will be integrated when the app is taken live.
            </p>
          </form>
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E1D9C6]" />
            <span className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">or</span>
            <div className="h-px flex-1 bg-[#E1D9C6]" />
          </div>
          <button type="button" onClick={google} data-testid="register-google" className="btn-outline w-full justify-center">
            Continue with Google
          </button>
          <p className="mt-4 text-center font-body text-sm text-[#4B5866]">
            Already have an account?{" "}
            <Link to="/login" className="font-bold text-[#2E7D6B] underline" data-testid="register-to-login">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
