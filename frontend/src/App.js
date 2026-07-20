import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import RequireAuth from "@/components/RequireAuth";
import Home from "@/pages/marketing/Home";
import Features from "@/pages/marketing/Features";
import Pricing from "@/pages/marketing/Pricing";
import Privacy from "@/pages/marketing/Privacy";
import Terms from "@/pages/marketing/Terms";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import AuthCallback from "@/pages/auth/AuthCallback";
import AppShell from "@/pages/app/AppShell";
import TeamsTile from "@/pages/app/coach/TeamsTile";
import RosterTile from "@/pages/app/coach/RosterTile";
import AttendanceTile from "@/pages/app/coach/AttendanceTile";
import TasksTile from "@/pages/app/coach/TasksTile";
import FeesTile from "@/pages/app/coach/FeesTile";
import TournamentsTile from "@/pages/app/coach/TournamentsTile";
import LeaderboardTile from "@/pages/app/coach/LeaderboardTile";
import InsightsTile from "@/pages/app/coach/InsightsTile";
import AssistantTile from "@/pages/app/coach/AssistantTile";
import AcademiesTile from "@/pages/app/coach/AcademiesTile";
import PracticeMatchesTile from "@/pages/app/coach/PracticeMatchesTile";
import VerifyHistoryTile from "@/pages/app/coach/VerifyHistoryTile";
import SettingsTile from "@/pages/app/SettingsTile";
import UserProfile from "@/pages/app/UserProfile";
import SubscriptionPage from "@/pages/app/SubscriptionPage";
import GlobalSearchFAB from "@/components/GlobalSearchFAB";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <ThemeProvider>
        <AuthProvider>
          <Toaster
            position="top-center"
            toastOptions={{
              className: "border border-[#E1D9C6] bg-white text-[#1A2530] font-head shadow-soft",
              style: { borderRadius: "14px" },
            }}
          />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/features" element={<Features />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/app" element={<RequireAuth><AppShell /></RequireAuth>} />
            <Route path="/app/settings" element={<RequireAuth><SettingsTile /></RequireAuth>} />
            <Route path="/app/profile" element={<RequireAuth><UserProfile /></RequireAuth>} />
            <Route path="/app/subscription" element={<RequireAuth><SubscriptionPage /></RequireAuth>} />
            <Route path="/app/u/:userId" element={<RequireAuth><UserProfile /></RequireAuth>} />
            <Route path="/app/coach/teams" element={<RequireAuth role="coach"><TeamsTile /></RequireAuth>} />
            <Route path="/app/coach/roster" element={<RequireAuth role="coach"><RosterTile /></RequireAuth>} />
            <Route path="/app/coach/attendance" element={<RequireAuth role="coach"><AttendanceTile /></RequireAuth>} />
            <Route path="/app/coach/tasks" element={<RequireAuth role="coach"><TasksTile /></RequireAuth>} />
            <Route path="/app/coach/fees" element={<RequireAuth role="coach"><FeesTile /></RequireAuth>} />
            <Route path="/app/coach/tournaments" element={<RequireAuth role="coach"><TournamentsTile /></RequireAuth>} />
            <Route path="/app/coach/leaderboard" element={<RequireAuth role="coach"><LeaderboardTile /></RequireAuth>} />
            <Route path="/app/coach/insights" element={<RequireAuth role="coach"><InsightsTile /></RequireAuth>} />
            <Route path="/app/coach/assistant" element={<RequireAuth role="coach"><AssistantTile /></RequireAuth>} />
            <Route path="/app/coach/academies" element={<RequireAuth role="coach"><AcademiesTile /></RequireAuth>} />
            <Route path="/app/coach/practice-matches" element={<RequireAuth role="coach"><PracticeMatchesTile /></RequireAuth>} />
            <Route path="/app/coach/verify-history" element={<RequireAuth role="coach"><VerifyHistoryTile /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <GlobalSearchFAB />
        </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
