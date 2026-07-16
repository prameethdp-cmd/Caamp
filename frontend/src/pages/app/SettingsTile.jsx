import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { ChevronLeft, Bell, BellOff } from "lucide-react";
import { ensureNotificationPermission, isPushEnabled, subscribeToPush, unsubscribeFromPush } from "@/lib/push";

export default function SettingsTile() {
  const [enabled, setEnabled] = useState(false);
  const [prefs, setPrefs] = useState({ practice_reminders: true, task_updates: true, tournament_alerts: true, fee_reminders: true });
  const [busy, setBusy] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    (async () => {
      const isOn = await isPushEnabled();
      setEnabled(isOn);
      try { const r = await api.get("/notifications/prefs"); setPrefs(r.data); } catch (e) { /* ignore */ }
      if (typeof Notification === "undefined") setSupported(false);
    })();
  }, []);

  const toggleEnabled = async () => {
    setBusy(true);
    try {
      if (enabled) {
        await unsubscribeFromPush();
        setEnabled(false);
        toast.success("Notifications turned off");
      } else {
        const { permission, supported: sup } = await ensureNotificationPermission();
        if (!sup) { toast.error("This browser does not support push notifications"); setBusy(false); return; }
        if (permission !== "granted") { toast.error("Permission denied — enable notifications in browser settings"); setBusy(false); return; }
        await subscribeToPush();
        setEnabled(true);
        toast.success("Notifications turned on");
      }
    } catch (e) { toast.error(String(e?.message || "Push subscribe failed")); }
    setBusy(false);
  };

  const savePref = async (k, v) => {
    const next = { ...prefs, [k]: v };
    setPrefs(next);
    try { await api.post("/notifications/prefs", next); } catch (e) { toast.error("Could not save"); }
  };

  const sendTest = async () => {
    try { const { data } = await api.post("/push/test"); toast.success(`Sent to ${data.sent} device${data.sent === 1 ? "" : "s"}`); }
    catch (e) { toast.error("Test push failed"); }
  };

  return (
    <div className="min-h-screen bg-[#F4F0E6] pb-safe text-[#1A2530]">
      <AppHeader subtitle="Settings" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold" data-testid="settings-back"><ChevronLeft size={16} /> Dashboard</Link>
        <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">Settings.</h1>

        <div className="mt-6 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Push notifications</p>
              <h2 className="mt-1 font-display text-3xl">{enabled ? "Notifications: on" : "Notifications: off"}</h2>
              <p className="mt-2 max-w-xl font-body text-sm text-[#4B5866]">
                Get lock-screen alerts for practice reminders, tournament start times, tasks and fees.
                {!supported && " Your browser doesn't fully support web push."}
              </p>
            </div>
            <button type="button" onClick={toggleEnabled} disabled={busy || !supported} data-testid="settings-push-toggle" className={enabled ? "btn-outline text-sm" : "btn-primary text-sm"}>
              {enabled ? <><BellOff size={16} /> Turn off</> : <><Bell size={16} /> Turn on</>}
            </button>
          </div>

          {enabled && (
            <div className="mt-6 grid gap-3 border-t border-[#E1D9C6] pt-4 md:grid-cols-2">
              {[
                ["practice_reminders", "Practice reminders"],
                ["task_updates", "Task updates"],
                ["tournament_alerts", "Tournament alerts"],
                ["fee_reminders", "Fee reminders"],
              ].map(([k, label]) => (
                <label key={k} className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
                  <span className="font-head text-sm font-bold">{label}</span>
                  <input type="checkbox" checked={!!prefs[k]} onChange={(e) => savePref(k, e.target.checked)} data-testid={`settings-pref-${k}`} className="h-5 w-5 accent-[#2E7D6B]" />
                </label>
              ))}
              <button type="button" onClick={sendTest} data-testid="settings-push-test" className="btn-outline text-sm md:col-span-2">Send test notification</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
