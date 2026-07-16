import { useEffect, useState } from "react";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";

const DATA = {
  coach: {
    label: "Coach",
    sections: [
      { id: "teams", title: "Teams", body: "Create teams, share joining codes, regenerate at any time. Switch between teams from the home-screen switcher." },
      { id: "attendance", title: "Attendance", body: "Tile stays inactive until practice actually starts. Mark present/late/absent/excused one at a time or in bulk." },
      { id: "roster", title: "Roster", body: "Every athlete, their photo, name, and live attendance percentage." },
      { id: "tasks", title: "Tasks", body: "Assign small tasks to one or many athletes. Coach marks them done and leaves written feedback." },
      { id: "fees", title: "Fees", body: "Track who has paid, how much and when — in your local currency." },
      { id: "assistants", title: "Assistant Coaches", body: "Your assistant code lets other coaches help you. You can also assist another coach — same tile, both directions. All assistant activity flows back to you." },
      { id: "academies", title: "My Academies", body: "Search academies and request to join. Once approved, choose which teams/players to assign." },
      { id: "practice-matches", title: "Practice Matches", body: "Informal matches with score recording — pull in athletes from any of your teams." },
      { id: "tournaments", title: "Tournaments", body: "Create tournaments, invite teams via code, and score with sport-specific templates. Only the host can enter results." },
      { id: "leaderboard", title: "Leaderboard", body: "Team → City/Town → State → National, with age and sport filters. Coaches always see the unrestricted view." },
      { id: "insights", title: "Insights & Reports", body: "Attendance trends plus CSV and weekly/monthly PDF exports." },
    ],
  },
  athlete: {
    label: "Athlete",
    sections: [
      { id: "join", title: "Join a Team", body: "Enter a joining code. Be part of multiple teams at once." },
      { id: "stats", title: "Attendance & Streaks", body: "Live attendance %, current streak, best streak, full history." },
      { id: "rsvp", title: "RSVP", body: "Reply to upcoming practices: going, maybe, can't make it." },
      { id: "tasks", title: "Tasks", body: "See every task, whether it's done, and the coach's feedback." },
      { id: "leaderboard", title: "Leaderboard (Free)", body: "Team, City, State & National — completely unrestricted. Filters for age and sport." },
      { id: "follow", title: "Follow Athletes", body: "Follow other athletes, get notified of their tournaments, pin one for staggered reminders (30/5/0 min)." },
      { id: "history", title: "Tournament History", body: "Auto-added when coaches record a result. Add old tournaments yourself — but a certificate is required for self-added entries." },
    ],
  },
  parent: {
    label: "Parent",
    sections: [
      { id: "connect", title: "Connect to a Child", body: "Enter your child's email — the child approves from their own account." },
      { id: "multi", title: "Multiple Children", body: "Switch between connected children whenever you like." },
      { id: "access", title: "Full Progress View", body: "Everything the coach sees about your child: training plan, attendance, tasks, feedback, badges, fees status." },
      { id: "message", title: "Message the Coach", body: "One-to-one conversation with your child's coach, right inside the app." },
      { id: "alerts", title: "Automatic Alerts", body: "Real notifications on the lock screen for anything about your child." },
    ],
  },
  academy: {
    label: "Academy Owner",
    sections: [
      { id: "create", title: "Create Academies", body: "Own more than one. Name, location, sport, description." },
      { id: "coaches", title: "Approve Coaches", body: "Coaches request to join with your code. Approve, decline, or remove." },
      { id: "roster", title: "Live Roster", body: "See active coaches with team and athlete counts." },
      { id: "reports", title: "Combined Reports", body: "Weekly / monthly PDFs across every coach and team." },
      { id: "public", title: "Public Page", body: "Choose whether your academy is publicly discoverable or private." },
    ],
  },
};

export default function Features() {
  const [role, setRole] = useState("coach");
  const [active, setActive] = useState(DATA.coach.sections[0].id);

  useEffect(() => {
    document.title = "Features — CAAMP";
    setActive(DATA[role].sections[0].id);
  }, [role]);

  const sections = DATA[role].sections;

  return (
    <div className="min-h-screen bg-white text-black">
      <MarketingNav />
      <section className="border-b-2 border-black bg-[#050505] py-16 text-white">
        <div className="container-app">
          <p className="font-mono text-xs uppercase tracking-widest text-[#CCFF00]">Features</p>
          <h1 className="mt-4 font-display text-6xl leading-none sm:text-8xl">EVERY TILE. EVERY ROLE.</h1>
          <p className="mt-6 max-w-2xl font-body text-lg text-zinc-300">
            Switch between the four types of people who use CAAMP to see exactly what they can do —
            nothing here is placeholder.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            {Object.entries(DATA).map(([key, v]) => (
              <button
                key={key}
                onClick={() => setRole(key)}
                data-testid={`features-role-${key}`}
                className={`rounded-full border-2 px-6 py-3 font-head text-sm font-bold uppercase transition ${
                  role === key
                    ? "border-[#CCFF00] bg-[#CCFF00] text-black"
                    : "border-white text-white hover:bg-white hover:text-black"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="container-app grid gap-10 py-16 md:grid-cols-[240px_1fr]">
        <aside className="md:sticky md:top-24 md:h-fit md:self-start">
          <p className="font-mono text-xs uppercase tracking-widest text-black/60">Jump to</p>
          <ul className="mt-4 border-2 border-black">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={() => setActive(s.id)}
                  data-testid={`features-jump-${s.id}`}
                  className={`block border-b border-black/10 px-4 py-3 font-head text-sm font-bold uppercase last:border-b-0 ${
                    active === s.id ? "bg-[#CCFF00] text-black" : "hover:bg-zinc-100"
                  }`}
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </aside>
        <div className="space-y-14">
          {sections.map((s) => (
            <article
              key={s.id}
              id={s.id}
              className="scroll-mt-24 border-2 border-black p-8 shadow-brutal"
              data-testid={`features-section-${s.id}`}
            >
              <h2 className="font-display text-4xl">{s.title}</h2>
              <p className="mt-4 max-w-2xl font-body text-lg text-black/70">{s.body}</p>
            </article>
          ))}
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
