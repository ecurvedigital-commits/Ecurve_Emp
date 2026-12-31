import { useCallback, useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import api from "../service/Interceptor/axios";

const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const STATES = {
  completed: {
    label: "Completed",
    badge: "bg-emerald-500 text-white",
    card: "border-emerald-200 border-l-emerald-500 bg-emerald-50/60",
  },
  open: {
    label: "Pending",
    badge: "bg-amber-500 text-white",
    card: "border-amber-200 border-l-amber-500 bg-amber-50/60",
  },
  ongoing: {
    label: "Ongoing",
    badge: "bg-sky-500 text-white",
    card: "border-sky-200 border-l-sky-500 bg-sky-50/60",
  },
  overdue: {
    label: "Overdue",
    badge: "bg-rose-500 text-white",
    card: "border-rose-200 border-l-rose-500 bg-rose-50/60",
  },
};
const FILTERS = [
  { key: "all", label: "Total", tile: "from-indigo-500 to-violet-500" },
  { key: "completed", label: "Completed", tile: "from-emerald-500 to-teal-500" },
  { key: "open", label: "Pending", tile: "from-amber-500 to-orange-500" },
  { key: "ongoing", label: "Ongoing", tile: "from-sky-500 to-blue-500" },
  { key: "overdue", label: "Overdue", tile: "from-rose-500 to-pink-500" },
];
const EMPTY = { clientProjectId: "", employeeId: "", title: "", details: "" };
const inputClass =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-sky-400";

// Trainers assign here; admins pass canAssign={false} and only read.
const SubtaskBoard = ({ canAssign = false }) => {
  const [date, setDate] = useState(today);
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState({ projects: [], employees: [] });
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api
        .get("/subtasks", { params: { date }, timeout: 60000 })
        .then(({ data }) => {
          setItems(data.subtasks || []);
          setError("");
        })
        .catch(() => setError("Could not load subtasks.")),
    [date],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!canAssign) return;
    api
      .get("/subtasks/options", { timeout: 60000 })
      .then(({ data }) => setOptions(data))
      .catch(() => setError("Could not load projects and team members."));
  }, [canAssign]);

  const change = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const run = async (request) => {
    setSaving(true);
    setError("");
    try {
      await request();
      return true;
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Something went wrong.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const assign = async (event) => {
    event.preventDefault();
    if (!(await run(() => api.post("/subtasks", form)))) return;
    // Keep the project and employee for the next subtask.
    setForm((current) => ({ ...current, title: "", details: "" }));
    if (date === today()) load();
    else setDate(today());
  };

  const remove = async (id) => {
    if (await run(() => api.delete(`/subtasks/${id}`))) load();
  };

  const completed = items.filter((item) => item.state === "completed").length;
  const percent = items.length
    ? Math.round((completed / items.length) * 100)
    : 0;
  const countOf = (key) =>
    key === "all"
      ? items.length
      : items.filter((item) => item.state === key).length;
  const visible =
    filter === "all" ? items : items.filter((item) => item.state === filter);

  return (
    <section className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-5 text-white sm:px-6">
        <div>
          <h2 className="text-lg font-black">Subtasks</h2>
          <p className="mt-0.5 text-xs text-indigo-100">
            Who got what, on which project, and where it stands
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold">
          Assigned on
          <input
            type="date"
            value={date}
            max={today()}
            onChange={(event) => setDate(event.target.value || today())}
            className="rounded-xl border-0 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          />
        </label>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {FILTERS.map(({ key, label, tile }) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={`rounded-2xl bg-gradient-to-br p-3 text-left text-white transition ${tile} ${
              filter === key
                ? "ring-2 ring-slate-900 ring-offset-2"
                : "opacity-85 hover:opacity-100"
            }`}
          >
            <span className="block text-2xl font-black">{countOf(key)}</span>
            <span className="block text-[11px] font-bold">{label}</span>
          </button>
        ))}
      </div>

      <div>
        <div className="mb-1 flex justify-between text-xs font-bold text-slate-600">
          <span>
            {completed} of {items.length} completed
          </span>
          <span className="text-emerald-600">{percent}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {canAssign && (
        <form
          onSubmit={assign}
          className="grid gap-2 rounded-2xl bg-slate-50 p-3 sm:grid-cols-2"
        >
          <select
            value={form.clientProjectId}
            onChange={change("clientProjectId")}
            aria-label="Project"
            className={inputClass}
          >
            <option value="">No project (general task)</option>
            {options.projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.projectName} ({project.clientName})
              </option>
            ))}
          </select>
          <select
            required
            value={form.employeeId}
            onChange={change("employeeId")}
            aria-label="Team member"
            className={inputClass}
          >
            <option value="">Select team member</option>
            {options.employees.map((employee) => (
              <option key={employee._id} value={employee._id}>
                {employee.name} - {employee.roleLabel}
              </option>
            ))}
          </select>
          <input
            required
            value={form.title}
            onChange={change("title")}
            placeholder="Subtask name"
            className={inputClass}
          />
          <input
            value={form.details}
            onChange={change("details")}
            placeholder="Details (optional)"
            className={inputClass}
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50 sm:col-span-2"
          >
            Assign subtask
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
      {saving && <Loader2 className="h-4 w-4 animate-spin text-sky-500" />}

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
          {items.length === 0
            ? "No subtasks were assigned on this date."
            : "No subtasks with this status."}
        </p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visible.map((item) => (
            <li
              key={item._id}
              className={`space-y-3 rounded-2xl border border-l-4 p-4 ${STATES[item.state].card}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm font-black text-white">
                    {item.employeeName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {item.employeeName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {item.employeeRole} · by {item.trainerName}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${STATES[item.state].badge}`}
                  >
                    {STATES[item.state].label}
                  </span>
                  {canAssign && item.state !== "completed" && (
                    <button
                      type="button"
                      onClick={() => remove(item._id)}
                      disabled={saving}
                      aria-label={`Delete ${item.title}`}
                      className="text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="inline-block max-w-full truncate rounded-lg bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                  {item.projectName}
                  {item.clientName && ` · ${item.clientName}`}
                </span>
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {item.title}
                </p>
                {item.details && (
                  <p className="mt-1 text-xs text-slate-600">{item.details}</p>
                )}
                {item.note && (
                  <p className="mt-1 text-xs text-slate-600">
                    Note: {item.note}
                  </p>
                )}
                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 block truncate text-xs font-medium text-sky-600 underline"
                  >
                    {item.link}
                  </a>
                )}
                <p className="mt-1 text-[11px] text-slate-500">
                  Due {item.dueDate}
                </p>
              </div>

              {item.screenshotUrls.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {item.screenshotUrls.map((url, index) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer">
                      <img
                        src={url}
                        alt={`Screenshot ${index + 1}`}
                        className="h-16 w-24 rounded-lg border border-slate-200 object-cover"
                      />
                    </a>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      </div>
    </section>
  );
};

export default SubtaskBoard;
