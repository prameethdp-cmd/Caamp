import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { ChevronLeft, User } from "lucide-react";

export default function RosterTile() {
  const [params] = useSearchParams();
  const teamId = params.get("team");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!teamId) {
      setLoading(false);
      return;
    }
    api
      .get(`/teams/${teamId}/roster`)
      .then((r) => setData(r.data))
      .catch((e) => toast.error(e.response?.data?.detail || "Could not load roster"))
      .finally(() => setLoading(false));
  }, [teamId]);

  return (
    <div className="min-h-screen bg-white pb-safe">
      <AppHeader subtitle="Coach · Roster" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold uppercase" data-testid="roster-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <h1 className="mt-4 font-display text-5xl leading-none sm:text-7xl">
          ROSTER.
        </h1>
        {!teamId ? (
          <p className="mt-6 font-body text-base text-black/70">Select a team from the dashboard first.</p>
        ) : loading ? (
          <div className="mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {[1,2,3,4,5,6].map((i) => <div key={i} className="h-24 border border-[#E1D9C6] bg-zinc-100 skeleton" />)}
          </div>
        ) : (
          <>
            <p className="mt-2 font-body text-base text-black/70">
              <span className="font-bold">{data.team.name}</span> · {data.team.sport} · {data.members.length} athletes
            </p>
            <div className="mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {data.members.length === 0 ? (
                <div className="col-span-full border-2 border-dashed border-[#E1D9C6]/40 p-8 text-center">
                  <p className="font-head text-lg">
                    No athletes yet — share your code <span className="font-mono">{data.team.joining_code}</span> with them.
                  </p>
                </div>
              ) : (
                data.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between border border-[#E1D9C6] rounded-xl bg-white p-4 shadow-soft"
                    data-testid={`roster-athlete-${m.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white">
                        {m.photo_url ? (
                          <img src={m.photo_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <User size={22} strokeWidth={2.5} />
                        )}
                      </div>
                      <div>
                        <p className="font-head text-base font-bold">{m.name}</p>
                        <p className="font-mono text-xs uppercase text-black/60">{m.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-3xl leading-none">{m.attendance_pct}%</p>
                      <p className="font-mono text-[10px] uppercase text-black/60">attendance</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
