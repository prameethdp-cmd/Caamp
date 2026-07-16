import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import RequireAuth from "@/components/RequireAuth";
import Home from "@/pages/marketing/Home";
import Features from "@/pages/marketing/Features";
import Pricing from "@/pages/marketing/Pricing";
import Privacy from "@/pages/marketing/Privacy";
import Terms from "@/pages/marketing/Terms";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import AppShell from "@/pages/app/AppShell";
import TeamsTile from "@/pages/app/coach/TeamsTile";
import RosterTile from "@/pages/app/coach/RosterTile";
import AttendanceTile from "@/pages/app/coach/AttendanceTile";
import TasksTile from "@/pages/app/coach/TasksTile";
import FeesTile from "@/pages/app/coach/FeesTile";
import SoonTile from "@/pages/app/coach/SoonTile";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <Toaster
            position="top-center"
            toastOptions={{
              className:
                "border border-[#E1D9C6] bg-white text-[#1A2530] font-head shadow-soft",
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
            <Route
              path="/app"
              element={
                <RequireAuth>
                  <AppShell />
                </RequireAuth>
              }
            />
            <Route
              path="/app/coach/teams"
              element={
                <RequireAuth role="coach">
                  <TeamsTile />
                </RequireAuth>
              }
            />
            <Route
              path="/app/coach/roster"
              element={
                <RequireAuth role="coach">
                  <RosterTile />
                </RequireAuth>
              }
            />
            <Route
              path="/app/coach/attendance"
              element={
                <RequireAuth role="coach">
                  <AttendanceTile />
                </RequireAuth>
              }
            />
            <Route
              path="/app/coach/tasks"
              element={
                <RequireAuth role="coach">
                  <TasksTile />
                </RequireAuth>
              }
            />
            <Route
              path="/app/coach/fees"
              element={
                <RequireAuth role="coach">
                  <FeesTile />
                </RequireAuth>
              }
            />
            <Route
              path="/app/coach/soon/:key"
              element={
                <RequireAuth role="coach">
                  <SoonTile />
                </RequireAuth>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
