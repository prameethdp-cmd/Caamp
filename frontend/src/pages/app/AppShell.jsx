import { useAuth } from "@/context/AuthContext";
import CoachDashboard from "@/pages/app/CoachDashboard";
import AthleteDashboard from "@/pages/app/AthleteDashboard";
import GenericDashboard from "@/pages/app/GenericDashboard";

export default function AppShell() {
  const { user } = useAuth();
  if (user?.role === "coach") return <CoachDashboard />;
  if (user?.role === "athlete") return <AthleteDashboard />;
  return <GenericDashboard />;
}
