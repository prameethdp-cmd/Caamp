import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export default function Login() {
  const { login, googleLogin } = useAuth();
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

  const google = async () => {
    // Emergent-managed Google stub: prompt for role only if new; here we just try login with a demo profile.
    // In production this would open the Emergent Google popup and receive real claims.
    const name = window.prompt("Google sign-in stub — enter your name:", "");
    if (!name) return;
    const emailPrompt = window.prompt("Enter your Google email:", "");
    if (!emailPrompt) return;
    setBusy(true);
    // Try login first (existing user)
    const res = await googleLogin({ email: emailPrompt.trim(), name });
    setBusy(false);
    if (res.ok) {
      toast.success(`Welcome, ${res.user.name}`);
      nav("/app", { replace: true });
    } else if (res.error === "role_required") {
      toast.error("New Google account — please Register with your role first.");
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="container-app py-6">
        <Link to="/" className="inline-flex items-center gap-2 font-head text-sm font-bold uppercase" data-testid="login-back-home">
          <ArrowLeft size={16} /> Back to site
        </Link>
      </div>
      <div className="container-app grid min-h-[70vh] place-items-center py-8">
        <div className="w-full max-w-md border-2 border-black p-8 shadow-brutal">
          <h1 className="font-display text-5xl">SIGN IN</h1>
          <p className="mt-2 font-body text-sm text-black/70">
            Welcome back. Your session stays active across visits.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="login-email"
                className="mt-1 w-full border-2 border-black bg-white px-3 py-3 font-body text-base focus:shadow-brutal-sm"
              />
            </label>
            <label className="block">
              <span className="font-head text-xs font-bold uppercase tracking-widest">Password</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="login-password"
                className="mt-1 w-full border-2 border-black bg-white px-3 py-3 font-body text-base focus:shadow-brutal-sm"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              data-testid="login-submit"
              className="w-full border-2 border-black bg-black px-4 py-3 font-head text-base font-bold uppercase text-white shadow-brutal transition active:translate-x-1 active:translate-y-1 active:shadow-none disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Sign in"}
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
            data-testid="login-google"
            className="w-full border-2 border-black bg-white px-4 py-3 font-head text-base font-bold uppercase shadow-brutal-sm hover:bg-zinc-50"
          >
            Continue with Google
          </button>
          <p className="mt-6 text-center font-body text-sm text-black/70">
            New to CAAMP?{" "}
            <Link to="/register" className="font-bold underline" data-testid="login-to-register">
              Create an account
            </Link>
          </p>
          <div className="mt-6 rounded border-2 border-dashed border-black/30 p-3 font-mono text-xs text-black/60">
            Demo accounts:<br />
            coach — admin@caamp.app / Admin123!<br />
            athlete — athlete@caamp.app / Athlete123!
          </div>
        </div>
      </div>
    </div>
  );
}
