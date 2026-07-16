import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function RequireAuth({ children, role }) {
  const { user, status } = useAuth();
  const loc = useLocation();

  if (status === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#E1D9C6] border-t-transparent" />
          <p className="font-head text-sm uppercase tracking-widest">Loading</p>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (role && user.role !== role) return <Navigate to="/app" replace />;
  return children;
}
