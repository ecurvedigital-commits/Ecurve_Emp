import { useState } from "react";
import api from "../service/Interceptor/axios";

// Create a group, or change one when `group` is given.
const ChatGroupForm = ({ people, group, me, onDone, onCancel }) => {
  const [name, setName] = useState(group?.name || "");
  const [selected, setSelected] = useState(
    () =>
      new Set(
        (group?.members || []).map((m) => m._id).filter((id) => id !== me),
      ),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const allSelected = people.length > 0 && selected.size === people.length;

  const toggle = (id) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim() || selected.size === 0) {
      setError("Enter a group name and select at least one member.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const body = { name: name.trim(), memberIds: [...selected] };
      if (group) await api.patch(`/chat/groups/${group._id}`, body);
      else await api.post("/chat/groups", body);
      await onDone();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Unable to save the group.",
      );
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-2 border-b border-slate-100 p-3">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          autoFocus
          placeholder="Group name"
          aria-label="Group name"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-sky-500"
        />
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() =>
              setSelected(
                new Set(allSelected ? [] : people.map((person) => person._id)),
              )
            }
          />
          Select everyone ({selected.size}/{people.length})
        </label>
        {error && (
          <p role="alert" className="text-xs text-rose-700">
            {error}
          </p>
        )}
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {people.map((person) => (
          <li key={person._id}>
            <label className="flex cursor-pointer items-center gap-3 border-b border-slate-50 px-4 py-2 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={selected.has(person._id)}
                onChange={() => toggle(person._id)}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-slate-900">
                  {person.name}
                </span>
                <span className="block truncate text-[11px] text-slate-400">
                  {person.email}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex justify-end gap-2 border-t border-slate-100 p-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          {group ? "Save group" : "Create group"}
        </button>
      </div>
    </form>
  );
};

export default ChatGroupForm;
