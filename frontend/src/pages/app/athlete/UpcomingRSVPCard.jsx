import { Calendar } from "lucide-react";

export default function UpcomingRSVPCard({ upcoming, onRSVP }) {
  return (
    <div className="mt-8 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid="athlete-upcoming">
      <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Upcoming practice</p>
      <h2 className="mt-1 flex items-center gap-2 font-display text-3xl">
        <Calendar size={22} className="text-[#2E7D6B]" /> RSVP.
      </h2>
      {upcoming.length === 0 ? (
        <p className="mt-3 font-body text-sm text-[#4B5866]">No upcoming sessions on your teams.</p>
      ) : (
        <div className="mt-4 space-y-2">
          {upcoming.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E1D9C6] bg-[#FAFAF3] p-3">
              <div>
                <p className="font-head text-base font-bold">{s.team_name}</p>
                <p className="font-mono text-xs uppercase text-[#4B5866]">{new Date(s.scheduled_at).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                {["going", "maybe", "no"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onRSVP(s.id, st)}
                    data-testid={`rsvp-${s.id}-${st}`}
                    className={`rounded-lg border px-3 py-2 font-head text-xs font-bold uppercase ${
                      s.my_rsvp === st ? "border-[#2E7D6B] bg-[#2E7D6B] text-white" : "border-[#E1D9C6] bg-white"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
