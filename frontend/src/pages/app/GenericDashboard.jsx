import { useAuth } from "@/context/AuthContext";
import AppHeader from "@/components/AppHeader";
import InstallPrompt from "@/components/InstallPrompt";
import ThemeToggle from "@/components/ThemeToggle";
import { Baby, School } from "lucide-react";

export default function GenericDashboard() {
  const { user } = useAuth();
  const isParent = user?.role === "parent";
  return (
    <div className="min-h-screen bg-white pb-safe">
      <AppHeader subtitle={user?.role?.replace("_", " ")} />
      <InstallPrompt />
      <div className="container-app py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl leading-none sm:text-6xl">
              {isParent ? "HEY, PARENT." : "HEY, ACADEMY."}
            </h1>
            <p className="mt-2 font-body text-base text-black/70">
              Signed in as <span className="font-bold">{user?.name}</span> ({user?.role}).
            </p>
          </div>
          <ThemeToggle />
        </div>

        <div className="mt-10 border border-[#E1D9C6] rounded-2xl p-8 shadow-soft">
          <div className="flex items-start gap-4">
            <div className="grid h-14 w-14 place-items-center border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white">
              {isParent ? <Baby size={26} strokeWidth={2.5} /> : <School size={26} strokeWidth={2.5} />}
            </div>
            <div>
              <h2 className="font-display text-3xl">
                {isParent ? "PARENT EXPERIENCE (V2)" : "ACADEMY EXPERIENCE (V2)"}
              </h2>
              <p className="mt-2 max-w-xl font-body text-base text-black/70">
                {isParent
                  ? "Parent flows — connecting to your child's account, viewing progress, direct-messaging coaches, and paid subscription — arrive in phase 2. Your account is ready to go the moment they land."
                  : "Academy flows — approving coaches, combined PDF reports, and public academy pages — arrive in phase 2. Your account is ready and reserved."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
