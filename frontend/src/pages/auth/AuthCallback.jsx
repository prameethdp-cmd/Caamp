import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

/**
 * Auth callback landing page for the Emergent-managed Google OAuth flow.
 * Emergent redirects here with the session id in the URL fragment:
 *   /auth/callback#session_id=xxx
 * We POST it to the backend which exchanges it for our JWT.
 */
export default function AuthCallback() {
  const nav = useNavigate();
  const loc = useLocation();
  const { refresh } = useAuth();

  useEffect(() => {
    const run = async () => {
      const hash = window.location.hash || "";
      const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
      const sessionId = params.get("session_id");
      const pendingRole = sessionStorage.getItem("caamp_pending_role") || null;
      const pendingCountry = sessionStorage.getItem("caamp_pending_country") || "US";
      if (!sessionId) {
        toast.error("Missing Google session — please try again.");
        nav("/login", { replace: true });
        return;
      }
      try {
        const { data } = await api.post("/auth/emergent-session", {
          session_id: sessionId,
          role: pendingRole || undefined,
          country: pendingCountry,
        });
        localStorage.setItem("caamp_token", data.token);
        sessionStorage.removeItem("caamp_pending_role");
        sessionStorage.removeItem("caamp_pending_country");
        await refresh();
        toast.success(`Welcome, ${data.user.name}`);
        nav("/app", { replace: true });
      } catch (e) {
        const detail = e.response?.data?.detail;
        if (detail === "role_required") {
          toast.error("Please Register with your role first, then sign in with Google.");
          nav("/register", { replace: true });
        } else {
          toast.error(typeof detail === "string" ? detail : "Google sign-in failed");
          nav("/login", { replace: true });
        }
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.hash]);

  return (
    <div className="grid min-h-screen place-items-center bg-[#F4F0E6] text-[#1A2530]">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#2E7D6B] border-t-transparent" />
        <p className="font-head text-sm uppercase tracking-widest text-[#4B5866]">Finishing Google sign-in…</p>
      </div>
    </div>
  );
}

/**
 * Kick off the Emergent Google OAuth flow.
 * Optionally stash the intended role (for first-time registration) in sessionStorage
 * so the callback can pass it to /api/auth/emergent-session.
 */
export function startEmergentGoogleLogin({ role, country } = {}) {
  if (role) sessionStorage.setItem("caamp_pending_role", role);
  if (country) sessionStorage.setItem("caamp_pending_country", country);
  const redirect = `${window.location.origin}/auth/callback`;
  window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirect)}`;
}
