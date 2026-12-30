import { useCallback, useEffect, useState } from "react";
import api from "../service/Interceptor/axios";
import { PROJECT_STATUSES, formatUpdatedAt } from "../service/projectStatuses";

const inputClass =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-sky-400";

const ProjectStatusForm = () => {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", ok: false });

  const load = useCallback(
    () =>
      api
        .get("/project-updates/mine", { timeout: 60000 })
        .then(({ data }) => setProjects(data.projects || []))
        .catch(() =>
          setMessage({ text: "Could not load your projects.", ok: false }),
        ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage({ text: "", ok: false });
    try {
      await api.post("/project-updates", { projectId, status, reason });
      setReason("");
      setStatus("");
      setMessage({ text: "Status updated.", ok: true });
      await load();
    } catch (error) {
      setMessage({
        text: error.response?.data?.message || "Could not update the status.",
        ok: false,
      });
    } finally {
      setSaving(false);
    }
  };

  const reported = projects.filter((project) => project.latest);

  return (
    <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Project Status</h2>
        <p className="mt-1 text-xs text-slate-500">
          Tell your trainer and admin where a project stands and why it is held
          up.
        </p>
      </div>

      <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2">
        <select
          required
          value={projectId}
          onChange={(event) => setProjectId(event.target.value)}
          aria-label="Project"
          className={inputClass}
        >
          <option value="">Select project</option>
          {projects.map((project) => (
            <option key={project.projectId} value={project.projectId}>
              {project.projectName} ({project.clientName})
            </option>
          ))}
        </select>
        <select
          required
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Status"
          className={inputClass}
        >
          <option value="">Select status</option>
          {Object.entries(PROJECT_STATUSES).map(([key, style]) => (
            <option key={key} value={key}>
              {style.label}
            </option>
          ))}
        </select>
        <textarea
          rows={3}
          maxLength={1000}
          required={
            status !== "" &&
            status !== "in_progress" &&
            status !== "ready_for_handover"
          }
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Reason: what is pending or why is it stuck?"
          className={`${inputClass} sm:col-span-2`}
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50 sm:col-span-2"
        >
          {saving ? "Saving..." : "Update status"}
        </button>
      </form>

      {message.text && (
        <p
          role="status"
          className={`text-xs font-medium ${message.ok ? "text-emerald-600" : "text-rose-600"}`}
        >
          {message.text}
        </p>
      )}

      {reported.length > 0 && (
        <ul className="space-y-2">
          {reported.map(({ projectId: id, projectName, latest }) => (
            <li
              key={id}
              className={`rounded-2xl border border-l-4 border-slate-200 p-3 ${PROJECT_STATUSES[latest.status].card}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-bold text-slate-900">
                  {projectName}
                </p>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${PROJECT_STATUSES[latest.status].badge}`}
                >
                  {PROJECT_STATUSES[latest.status].label}
                </span>
              </div>
              {latest.reason && (
                <p className="mt-1 break-words text-xs text-slate-700">
                  {latest.reason}
                </p>
              )}
              <p className="mt-1 text-[11px] text-slate-500">
                {latest.updatedBy} · {formatUpdatedAt(latest.updatedAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default ProjectStatusForm;
