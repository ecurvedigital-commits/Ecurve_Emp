import { useEffect, useRef, useState } from "react";
import api from "../service/Interceptor/axios";
import { registerWorkForm } from "../service/workGate";

const EMPTY = { assignmentId: "", projectName: "", title: "", description: "" };
const MAX_SCREENSHOTS = 10;
const inputClass =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-400";

const WorkReportModal = () => {
  const [open, setOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [rule, setRule] = useState({});
  const resolveRef = useRef(null);

  useEffect(
    () =>
      registerWorkForm(
        (data) =>
          new Promise((resolve) => {
            resolveRef.current = resolve;
            setError("");
            setRule(data);
            setForm(EMPTY);
            setFiles([]);
            setOpen(true);
            api
              .get("/daily-work/projects")
              .then(({ data: result }) => {
                const list = result.projects || [];
                setProjects(list);
                // Start on a project that still needs work.
                const pending = list.find((project) =>
                  data.pendingAssignmentIds?.includes(project.assignmentId),
                );
                if (pending) {
                  setForm((current) => ({
                    ...current,
                    assignmentId: pending.assignmentId,
                  }));
                }
              })
              .catch(() => setProjects([]));
          }),
      ),
    [],
  );

  if (!open) return null;

  const close = (saved) => {
    setOpen(false);
    resolveRef.current?.(saved);
  };

  const change = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const addFiles = (event) => {
    const picked = Array.from(event.target.files || []);
    setFiles((current) => [...current, ...picked].slice(0, MAX_SCREENSHOTS));
    event.target.value = "";
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!files.length) {
      setError("Attach at least one screenshot.");
      return;
    }
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    files.forEach((file) => body.append("screenshots", file));

    setSaving(true);
    setError("");
    try {
      // null lets the browser set the multipart boundary itself.
      await api.post("/daily-work", body, {
        headers: { "Content-Type": null },
        timeout: 120000,
      });
      close(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Could not save the task.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4">
      <form
        onSubmit={submit}
        className="max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-white p-5 text-left shadow-xl"
      >
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Add today's task
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {rule.message}
          </p>
        </div>

        {projects.length > 0 && (
          <select
            value={form.assignmentId}
            onChange={change("assignmentId")}
            aria-label="Project"
            className={inputClass}
          >
            {!rule.needsProject && <option value="">Other work</option>}
            {projects.map((project) => (
              <option key={project.assignmentId} value={project.assignmentId}>
                {project.projectName} ({project.clientName})
              </option>
            ))}
          </select>
        )}
        {!form.assignmentId && (
          <input
            required
            value={form.projectName}
            onChange={change("projectName")}
            placeholder="Project / work name"
            className={inputClass}
          />
        )}
        <input
          required
          value={form.title}
          onChange={change("title")}
          placeholder="Task title"
          className={inputClass}
        />
        <textarea
          required
          rows={4}
          value={form.description}
          onChange={change("description")}
          placeholder="What did you work on today?"
          className={inputClass}
        />
        <label className="block cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-center text-xs font-semibold text-slate-600">
          Attach screenshots ({files.length}/{MAX_SCREENSHOTS})
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={addFiles}
            className="sr-only"
          />
        </label>
        {files.map((file, index) => (
          <div
            key={`${file.name}-${index}`}
            className="flex items-center justify-between gap-2 text-xs text-slate-600"
          >
            <span className="truncate">{file.name}</span>
            <button
              type="button"
              onClick={() =>
                setFiles((current) => current.filter((_, i) => i !== index))
              }
              className="font-semibold text-rose-600"
            >
              Remove
            </button>
          </div>
        ))}

        {error && (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => close(false)}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-xl bg-sky-500 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save task"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default WorkReportModal;
