import { useCallback, useEffect, useState } from "react";
import api from "../service/Interceptor/axios";

const LABELS = {
  completed: "Completed",
  ongoing: "Ongoing",
  open: "Due today",
  overdue: "Overdue",
};
const STYLES = {
  completed: "bg-emerald-50 text-emerald-700",
  ongoing: "bg-amber-50 text-amber-700",
  open: "bg-sky-50 text-sky-700",
  overdue: "bg-rose-50 text-rose-700",
};

const SubtaskItem = ({ item, onChanged }) => {
  const [files, setFiles] = useState([]);
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const run = async (request) => {
    setSaving(true);
    setError("");
    try {
      await request();
      await onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const complete = () => {
    if (!files.length) {
      setError("Attach at least one screenshot to complete it.");
      return;
    }
    const body = new FormData();
    body.append("note", note);
    body.append("link", link);
    files.forEach((file) => body.append("screenshots", file));
    // null lets the browser set the multipart boundary itself.
    run(() =>
      api.post(`/subtasks/${item._id}/complete`, body, {
        headers: { "Content-Type": null },
        timeout: 120000,
      }),
    );
  };

  return (
    <li className="space-y-2 rounded-2xl border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900">{item.title}</p>
          <p className="text-[11px] text-slate-500">
            {item.projectName} · by {item.trainerName} · due {item.dueDate}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STYLES[item.state]}`}
        >
          {LABELS[item.state]}
        </span>
      </div>
      {item.details && <p className="text-xs text-slate-600">{item.details}</p>}
      {item.link && (
        <a
          href={item.link}
          target="_blank"
          rel="noreferrer"
          className="block truncate text-xs font-medium text-sky-600 underline"
        >
          {item.link}
        </a>
      )}

      {item.state !== "completed" && (
        <>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(event) =>
              setFiles(Array.from(event.target.files || []).slice(0, 10))
            }
            aria-label="Screenshots"
            className="block w-full text-xs text-slate-600"
          />
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Note (optional)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-sky-400"
          />
          <input
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="Website link (optional)"
            aria-label="Website link"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-sky-400"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={complete}
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Mark completed"}
            </button>
            {!item.carriedForward && (
              <button
                type="button"
                onClick={() =>
                  run(() => api.patch(`/subtasks/${item._id}/ongoing`))
                }
                disabled={saving}
                className="rounded-xl border border-amber-300 px-4 py-2 text-xs font-bold text-amber-700 disabled:opacity-50"
              >
                Ongoing (carry 1 day)
              </button>
            )}
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </li>
  );
};

const MySubtasks = () => {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api
        .get("/subtasks/mine", { timeout: 60000 })
        .then(({ data }) => {
          setItems(data.subtasks || []);
          setError("");
        })
        .catch(() => setError("Could not load your subtasks.")),
    [],
  );

  // Picks up newly assigned work without a page reload.
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-bold text-slate-900">My Subtasks</h2>
        <p className="mt-1 text-xs text-slate-500">
          Complete each one with a screenshot before you punch out.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
      {items.length === 0 ? (
        <p className="py-3 text-center text-xs text-slate-500">
          No subtasks assigned.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <SubtaskItem key={item._id} item={item} onChanged={load} />
          ))}
        </ul>
      )}
    </section>
  );
};

export default MySubtasks;
