import { useEffect, useState } from "react";
import { CheckCircle2, ImageUp, Loader2, Plus, X } from "lucide-react";
import { createClientPromise, getPromiseClients } from "../service/api/clientPromise";

const Modal = ({ title, onClose, children }) => {
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

// Asks for the proof screenshot that completes a promise.
export const ProofUploadModal = ({ item, busy, error, onClose, onSubmit }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const ready = file && title.trim() && description.trim();
  const counted = item.target > 1;
  const next = (item.doneCount || 0) + 1;

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const choose = (event) => {
    const next = event.target.files?.[0] || null;
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : "");
  };

  return (
    <Modal title="Upload finished work" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) onSubmit(file, title.trim(), description.trim());
        }}
      >
        <div>
          <p className="text-sm font-bold text-slate-900">{item.promise}</p>
          <p className="text-xs text-slate-500">{item.clientName}</p>
        </div>
        {counted && (
          <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800">
            Screenshot {next} of {item.target} · one screenshot counts as one finished
          </p>
        )}
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-4 text-center hover:border-sky-500">
          {preview ? (
            <img src={preview} alt="Selected screenshot" className="max-h-64 rounded-xl" />
          ) : (
            <ImageUp className="h-8 w-8 text-slate-400" />
          )}
          <span className="text-xs font-semibold text-slate-600">
            {file ? file.name : "Choose a screenshot of the finished work"}
          </span>
          <input type="file" accept="image/*" onChange={choose} className="sr-only" />
        </label>
        <input
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Title"
          aria-label="Title"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
        />
        <textarea
          required
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Description"
          aria-label="Description"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
        />
        {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}
        <button
          type="submit"
          disabled={!ready || busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          Submit
        </button>
      </form>
    </Modal>
  );
};

// Shows completed promises together with their screenshots.
export const ProofViewModal = ({ items, onClose }) => (
  <Modal
    title={items.length > 1 ? `${items.length} promise updates` : "Promise update"}
    onClose={onClose}
  >
    <ul className="space-y-5">
      {items.map((item) => (
        <li key={item._id} className="space-y-2">
          <div className="flex gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-slate-900">{item.promise}</p>
              <p className="text-xs text-slate-500">
                {item.clientName} · {item.doneCount}/{item.target} done
                {item.assignedTo ? ` · by ${item.assignedTo.name}` : ""}
              </p>
              {item.completionNote && (
                <p className="mt-1 text-xs text-slate-600">{item.completionNote}</p>
              )}
            </div>
          </div>
          {(item.proofs?.length ? item.proofs : [{ url: item.proofScreenshot }]).map((proof) => (
            <figure key={proof.url} className="space-y-1">
              {proof.title && <p className="text-sm font-bold text-slate-800">{proof.title}</p>}
              {proof.description && (
                <p className="whitespace-pre-line text-xs text-slate-600">{proof.description}</p>
              )}
              <a href={proof.url} target="_blank" rel="noreferrer" title="Open full size" className="block">
                <img
                  src={proof.url}
                  alt={`Proof for ${item.promise}`}
                  className="w-full rounded-xl border border-slate-200"
                />
              </a>
            </figure>
          ))}
        </li>
      ))}
    </ul>
  </Modal>
);

const FIELD =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500";
const errorText = (error) => error?.response?.data?.message || error?.message || "Something went wrong";

// Lets a trainer record a new promise, optionally handing it out straight away.
export const AddPromiseModal = ({ assigneeGroups, today, onClose, onAdded }) => {
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState({ clientId: "", promise: "", lastDate: "", assigneeId: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getPromiseClients()
      .then((response) => setClients(response?.data || []))
      .catch((requestError) => setError(errorText(requestError)));
  }, []);

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await createClientPromise(form.clientId, {
        promise: form.promise.trim(),
        lastDate: form.lastDate,
        assigneeId: form.assigneeId || undefined,
      });
      onAdded();
    } catch (requestError) {
      setError(errorText(requestError));
      setBusy(false);
    }
  };

  return (
    <Modal title="Add a client promise" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600">Client</span>
          <select required value={form.clientId} onChange={set("clientId")} className={FIELD}>
            <option value="">Select a client</option>
            {clients.map((client) => (
              <option key={client._id} value={client._id}>
                {client.clientName} — {client.projectName}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600">Promise</span>
          <input
            required
            pattern=".*\S.*"
            value={form.promise}
            onChange={set("promise")}
            placeholder="e.g. 8 Reels"
            className={FIELD}
          />
          <span className="block text-[11px] text-slate-400">
            Write the number (8 Reels, 6 Creatives) to track progress.
          </span>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600">Last date</span>
          <input
            required
            type="date"
            min={today || undefined}
            value={form.lastDate}
            onChange={set("lastDate")}
            className={FIELD}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600">Assign to (optional)</span>
          <select value={form.assigneeId} onChange={set("assigneeId")} className={FIELD}>
            <option value="">Assign later</option>
            {assigneeGroups.map(([label, list]) => (
              <optgroup key={label} label={label}>
                {list.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add promise
        </button>
      </form>
    </Modal>
  );
};
