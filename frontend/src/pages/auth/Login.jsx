import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { startEmergentGoogleLogin } from "@/pages/auth/AuthCallback";
import DemoBanner from "@/components/DemoBanner";
import PasswordInput from "@/components/PasswordInput";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await login(email.trim(), password);
    setBusy(false);
    if (res.ok) {
      toast.success(`Welcome back, ${res.user.name}`);
      const dest = loc.state?.from || "/app";
      nav(dest, { replace: true });
    } else {
      toast.error(res.error);
    }
  };

  const google = () => {
    startEmergentGoogleLogin();
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] text-[#1A2530]">
      <div className="container-app py-6">
        <Link to="/" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="login-back-home">
          <ArrowLeft size={16} /> Back to site
        </Link>
      </div>
      <div className="container-app grid min-h-[70vh] place-items-center gap-8 py-8 md:grid-cols-2">
        <div className="w-full max-w-md rounded-3xl border border-[#E1D9C6] bg-white p-8 shadow-soft">
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight">Sign in</h1>
          <p className="mt-2 font-body text-sm text-[#4B5866]">Welcome back. Your session stays active across visits.</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Email</span>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} data-testid="login-email" className="input-field mt-1" />
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest text-[#4B5866]">Password</span>
              <PasswordInput required value={password} onChange={(e) => setPassword(e.target.value)} data-testid="login-password" toggleTestId="login-password-toggle" className="input-field mt-1" />
            </label>
            <button type="submit" disabled={busy} data-testid="login-submit" className="btn-primary w-full">
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E1D9C6]" />
            <span className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">or</span>
            <div className="h-px flex-1 bg-[#E1D9C6]" />
          </div>
          <button type="button" onClick={google} data-testid="login-google" className="btn-outline w-full justify-center">
            Continue with Google
          </button>
          <p className="mt-6 text-center font-body text-sm text-[#4B5866]">
            New to CAAMP?{" "}
            <Link to="/register" className="font-bold text-[#2E7D6B] underline" data-testid="login-to-register">
              Create an account
            </Link>
          </p>
          <div className="mt-6 rounded-xl border border-dashed border-[#E1D9C6] bg-[#EFEADF] p-3 font-mono text-xs text-[#4B5866]">
            Same demo credentials work for everyone — feel free to share.
          </div>
        </div>
        <div className="w-full max-w-md">
          <DemoBanner onPick={(d) => { setEmail(d.email); setPassword(d.password); toast.info(`${d.role} demo credentials filled — click Sign in`); }} />
        </div>
      </div>
    </div>
  );
}
