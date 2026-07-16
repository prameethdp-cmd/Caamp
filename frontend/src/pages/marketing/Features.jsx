import { useEffect, useState } from "react";
import MarketingNav from "@/components/MarketingNav";
import MarketingFooter from "@/components/MarketingFooter";

const DATA = {
  coach: {
    label: "Coach",
    sections: [
      { id: "teams", title: "Teams", body: "Create teams, share joining codes and regenerate them at any time. Switch between teams from the home-screen switcher." },
      { id: "attendance", title: "Attendance", body: "The tile activates when practice starts. Mark present, late, absent or excused — one at a time or in bulk." },
      { id: "roster", title: "Roster", body: "Every athlete on the team, with photo, name and live attendance percentage." },
      { id: "tasks", title: "Tasks", body: "Assign small tasks to one athlete or many. Mark them done and leave written feedback." },
      { id: "fees", title: "Fees", body: "Track who has paid, how much and when — in your local currency." },
      { id: "assistants", title: "Assistant Coaches", body: "Share your assistant code so other coaches can help you, or use their code to assist them. All activity flows back to the head coach." },
      { id: "academies", title: "My Academies", body: "Search academies and request to join. Once approved, choose which teams and players to bring in." },
      { id: "practice-matches", title: "Practice Matches", body: "Informal matches with score recording — mix athletes from any of your teams." },
      { id: "tournaments", title: "Tournaments", body: "Create tournaments, invite teams by code, and score them with sport-specific templates. Only the host can enter results." },
      { id: "leaderboard", title: "Leaderboard", body: "Team → City → State → National, with age and sport filters. Coaches always see the unrestricted view." },
      { id: "insights", title: "Insights & Reports", body: "Attendance trends plus CSV and weekly / monthly PDF exports." },
    ],
  },
  athlete: {
    label: "Athlete",
    sections: [
      { id: "join", title: "Join a Team", body: "Enter a joining code. You can be part of multiple teams at once." },
      { id: "stats", title: "Attendance & Streaks", body: "Live attendance %, current streak, best streak, full history." },
      { id: "rsvp", title: "RSVP", body: "Reply to upcoming practices: going, maybe, or can't make it." },
      { id: "tasks", title: "Tasks", body: "Every task, whether it's done, and the coach's feedback." },
      { id: "leaderboard", title: "Leaderboard (Free)", body: "Team, City, State and National — unrestricted, with filters for age and sport." },
      { id: "follow", title: "Follow Athletes", body: "Follow other athletes, get notified of their tournaments, and pin one for reminders at 30, 5 and 0 minutes before start." },
      { id: "history", title: "Tournament History", body: "Auto-added when coaches record a result. You can add older tournaments yourself with a certificate upload." },
    ],
  },
  parent: {
    label: "Parent",
    sections: [
      { id: "connect", title: "Connect to a Child", body: "If your child is under the digital-consent age of your country, you sign up in the same flow. Otherwise, enter your child's email and they approve the link from their account." },
      { id: "multi", title: "Multiple Children", body: "Switch between connected children whenever you like." },
      { id: "access", title: "Full Progress View", body: "Everything the coach records about your child — training plan, attendance, tasks, feedback, badges, fees status." },
      { id: "message", title: "Message the Coach", body: "One-to-one conversation with your child's coach, right inside the app." },
      { id: "alerts", title: "Automatic Alerts", body: "Live notifications on the lock screen for anything about your child." },
    ],
  },
  academy: {
    label: "Academy Owner",
    sections: [
      { id: "create", title: "Create Academies", body: "Own one or more. Name, location, sport, description." },
      { id: "coaches", title: "Approve Coaches", body: "Coaches request to join with your code. Approve, decline or remove." },
      { id: "roster", title: "Live Roster", body: "See active coaches with team and athlete counts." },
      { id: "reports", title: "Combined Reports", body: "Weekly and monthly PDFs across every coach and team." },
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
    <div className="min-h-screen bg-[#F4F0E6] text-[#1A2530]">
      <MarketingNav />
      <section className="border-b border-[#E1D9C6] py-16">
        <div className="container-app">
          <p className="chip">Features</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-7xl">Every tile. Every role.</h1>
          <p className="mt-6 max-w-2xl font-body text-lg text-[#4B5866]">
            Switch between the four types of people who use CAAMP to see exactly what they can do.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            {Object.entries(DATA).map(([key, v]) => (
              <button
                key={key}
                onClick={() => setRole(key)}
                data-testid={`features-role-${key}`}
                className={`rounded-full border px-5 py-2.5 font-head text-sm font-bold transition ${
                  role === key
                    ? "border-[#2E7D6B] bg-[#2E7D6B] text-white shadow-soft"
                    : "border-[#E1D9C6] bg-white text-[#1A2530] hover:border-[#2E7D6B]"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="container-app grid gap-10 py-16 md:grid-cols-[260px_1fr]">
        <aside className="md:sticky md:top-24 md:h-fit md:self-start">
          <p className="font-mono text-xs uppercase tracking-widest text-[#4B5866]">Jump to</p>
          <ul className="mt-4 overflow-hidden rounded-2xl border border-[#E1D9C6] bg-white">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={() => setActive(s.id)}
                  data-testid={`features-jump-${s.id}`}
                  className={`block border-b border-[#E1D9C6] px-4 py-3 font-head text-sm font-semibold last:border-b-0 ${
                    active === s.id ? "bg-[#DDEEE9] text-[#2E7D6B]" : "text-[#1A2530] hover:bg-[#EFEADF]"
                  }`}
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </aside>
        <div className="space-y-6">
          {sections.map((s) => (
            <article key={s.id} id={s.id} className="scroll-mt-24 rounded-2xl border border-[#E1D9C6] bg-white p-6 shadow-soft" data-testid={`features-section-${s.id}`}>
              <h2 className="font-display text-3xl">{s.title}</h2>
              <p className="mt-3 max-w-2xl font-body text-base text-[#4B5866]">{s.body}</p>
            </article>
          ))}
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
