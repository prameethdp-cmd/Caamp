import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { ChevronLeft, Plus, Check, MessageSquare } from "lucide-react";

export default function TasksTile() {
  const [params] = useSearchParams();
  const teamId = params.get("team");
  const [tasks, setTasks] = useState([]);
  const [roster, setRoster] = useState([]);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [assignees, setAssignees] = useState([]);
  const [feedbackFor, setFeedbackFor] = useState(null);
  const [feedbackText, setFeedbackText] = useState("");

  const load = async () => {
    if (!teamId) return;
    try {
      const [t, r] = await Promise.all([
        api.get("/tasks", { params: { team_id: teamId } }),
        api.get(`/teams/${teamId}/roster`),
      ]);
      setTasks(t.data);
      setRoster(r.data.members);
    } catch (e) {
      toast.error("Could not load tasks");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId]);

  const create = async (e) => {
    e.preventDefault();
    if (!title.trim() || assignees.length === 0) return toast.error("Add a title and pick at least one athlete.");
    try {
      await api.post("/tasks", {
        team_id: teamId,
        title: title.trim(),
        description: desc.trim(),
        assignee_ids: assignees,
      });
      toast.success("Task created");
      setTitle("");
      setDesc("");
      setAssignees([]);
      setCreating(false);
      await load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not create task");
    }
  };

  const toggle = async (task, athleteId, completed) => {
    try {
      await api.patch(`/tasks/${task.id}`, { athlete_id: athleteId, completed });
      toast.success(completed ? "Marked done" : "Reopened");
      await load();
    } catch (e) {
      toast.error("Could not update");
    }
  };

  const saveFeedback = async () => {
    if (!feedbackFor) return;
    try {
      await api.patch(`/tasks/${feedbackFor.task.id}`, {
        athlete_id: feedbackFor.athleteId,
        completed: feedbackFor.completed,
        feedback: feedbackText.trim(),
      });
      toast.success("Feedback saved");
      setFeedbackFor(null);
      setFeedbackText("");
      await load();
    } catch (e) {
      toast.error("Could not save feedback");
    }
  };

  return (
    <div className="min-h-screen bg-white pb-safe">
      <AppHeader subtitle="Coach · Tasks" />
      <div className="container-app py-6">
        <Link to="/app" className="inline-flex items-center gap-2 font-head text-sm font-bold uppercase" data-testid="tasks-back">
          <ChevronLeft size={16} /> Dashboard
        </Link>
        <div className="mt-4 flex items-center justify-between gap-3">
          <h1 className="font-display text-5xl leading-none sm:text-7xl">TASKS.</h1>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            data-testid="tasks-new"
            className="inline-flex items-center gap-2 border border-[#2E7D6B] rounded-xl bg-[#2E7D6B] text-white px-4 py-3 font-head text-sm font-bold uppercase shadow-soft"
          >
            <Plus size={16} /> New task
          </button>
        </div>

        {!teamId ? (
          <p className="mt-6">Select a team from the dashboard first.</p>
        ) : (
          <>
            {creating && (
              <form onSubmit={create} className="mt-6 border border-[#E1D9C6] rounded-2xl p-6 shadow-soft">
                <label className="block">
                  <span className="font-head text-xs font-bold uppercase tracking-widest">Title</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    data-testid="tasks-title"
                    className="mt-1 w-full border border-[#E1D9C6] px-3 py-3"
                  />
                </label>
                <label className="mt-3 block">
                  <span className="font-head text-xs font-bold uppercase tracking-widest">Description (optional)</span>
                  <textarea
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    rows={3}
                    data-testid="tasks-desc"
                    className="mt-1 w-full border border-[#E1D9C6] px-3 py-3 font-body"
                  />
                </label>
                <div className="mt-3">
                  <p className="font-head text-xs font-bold uppercase tracking-widest">Assign to</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {roster.length === 0 ? (
                      <p className="font-body text-sm text-black/60">No athletes yet.</p>
                    ) : (
                      roster.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setAssignees((a) =>
                              a.includes(m.id) ? a.filter((x) => x !== m.id) : [...a, m.id],
                            )
                          }
                          data-testid={`tasks-assignee-${m.id}`}
                          className={`border border-[#E1D9C6] rounded-full px-3 py-2 font-head text-xs font-bold uppercase ${
                            assignees.includes(m.id) ? "bg-black text-white" : "bg-white"
                          }`}
                        >
                          {m.name}
                        </button>
                      ))
                    )}
                  </div>
                </div>
                <button
                  type="submit"
                  data-testid="tasks-create-submit"
                  className="mt-5 border border-[#1A2530] rounded-xl bg-[#1A2530] px-6 py-3 font-head text-sm font-bold uppercase text-white shadow-soft"
                >
                  Create task
                </button>
              </form>
            )}

            <div className="mt-6 space-y-4">
              {tasks.length === 0 && !creating && (
                <div className="border-2 border-dashed border-[#E1D9C6]/40 p-8 text-center">
                  <p className="font-head text-lg">No tasks yet.</p>
                </div>
              )}
              {tasks.map((t) => (
                <div key={t.id} className="border border-[#E1D9C6] rounded-2xl p-5 shadow-soft" data-testid={`task-card-${t.id}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-2xl leading-none">{t.title.toUpperCase()}</h3>
                      {t.description && <p className="mt-2 max-w-xl font-body text-sm text-black/70">{t.description}</p>}
                    </div>
                    <span className="border border-[#E1D9C6] rounded-xl bg-white px-2 py-1 font-mono text-xs uppercase">
                      {t.assignees.filter((a) => a.completed).length}/{t.assignees.length} done
                    </span>
                  </div>
                  <div className="mt-4 space-y-2">
                    {t.assignees.map((a) => {
                      const m = roster.find((r) => r.id === a.athlete_id);
                      return (
                        <div
                          key={a.athlete_id}
                          className="flex flex-wrap items-center justify-between gap-2 border border-[#E1D9C6]/30 bg-white px-3 py-2"
                        >
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => toggle(t, a.athlete_id, !a.completed)}
                              data-testid={`task-toggle-${t.id}-${a.athlete_id}`}
                              className={`grid h-8 w-8 place-items-center rounded-2xl border border-[#E1D9C6] ${
                                a.completed ? "bg-[#2E7D6B] text-white" : "bg-white"
                              }`}
                              aria-label="Toggle done"
                            >
                              {a.completed && <Check size={16} strokeWidth={3} />}
                            </button>
                            <div>
                              <p className="font-head text-sm font-bold">{m?.name || a.athlete_id.slice(0, 6)}</p>
                              {a.feedback && (
                                <p className="mt-0.5 font-body text-xs text-black/70">
                                  <span className="font-bold">Feedback:</span> {a.feedback}
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackFor({ task: t, athleteId: a.athlete_id, completed: a.completed });
                              setFeedbackText(a.feedback || "");
                            }}
                            data-testid={`task-feedback-${t.id}-${a.athlete_id}`}
                            className="inline-flex items-center gap-1 border border-[#E1D9C6] rounded-md px-2 py-1 font-mono text-xs uppercase"
                          >
                            <MessageSquare size={12} /> Feedback
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Feedback modal (very simple) */}
        {feedbackFor && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setFeedbackFor(null)}>
            <div
              className="w-full max-w-md border border-[#E1D9C6] rounded-xl bg-white p-6 shadow-soft"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-3xl">FEEDBACK</h3>
              <textarea
                rows={4}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                data-testid="tasks-feedback-input"
                className="mt-3 w-full border border-[#E1D9C6] p-3 font-body"
                placeholder="Great effort — try to lift the knee higher on the sprint drill…"
              />
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackFor(null)}
                  className="border border-[#E1D9C6] rounded-xl bg-white px-4 py-2 font-head text-sm font-bold uppercase"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveFeedback}
                  data-testid="tasks-feedback-save"
                  className="border border-[#1A2530] rounded-xl bg-[#1A2530] px-4 py-2 font-head text-sm font-bold uppercase text-white"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
