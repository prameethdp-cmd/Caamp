import { useEffect, useState } from "react";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";
import { X, Download } from "lucide-react";

const KEY = "caamp_install_dismissed_at";

export default function InstallPrompt() {
  const { canInstall, installed, promptInstall } = useInstallPrompt();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (installed) return setVisible(false);
    if (!canInstall) return;
    const dismissed = Number(localStorage.getItem(KEY) || 0);
    if (Date.now() - dismissed < 1000 * 60 * 60 * 24 * 3) return; // 3-day mute
    setVisible(true);
  }, [canInstall, installed]);

  if (!visible) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md border border-[#E1D9C6] rounded-xl bg-white p-4 shadow-soft">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 place-items-center border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white">
          <Download size={20} />
        </div>
        <div className="flex-1">
          <p className="font-head text-base font-bold">Install CAAMP on your phone</p>
          <p className="mt-1 font-body text-sm text-zinc-700">
            Add to home screen for a full-screen app, offline access & push
            notifications.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={async () => {
                await promptInstall();
                setVisible(false);
              }}
              className="border border-[#1A2530] rounded-xl bg-[#1A2530] px-4 py-2 font-head text-sm font-bold uppercase text-white shadow-soft"
              data-testid="install-prompt-accept"
            >
              Install
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem(KEY, String(Date.now()));
                setVisible(false);
              }}
              className="border border-[#E1D9C6] rounded-xl bg-white px-4 py-2 font-head text-sm font-bold uppercase"
              data-testid="install-prompt-dismiss"
            >
              Not now
            </button>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={() => {
            localStorage.setItem(KEY, String(Date.now()));
            setVisible(false);
          }}
          className="rounded p-1 hover:bg-zinc-100"
          data-testid="install-prompt-close"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
