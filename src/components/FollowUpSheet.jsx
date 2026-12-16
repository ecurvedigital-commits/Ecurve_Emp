import { useCallback, useEffect, useState } from "react";
import { Check, Download, Loader2, Pencil, Plus, Table2, Trash2, X } from "lucide-react";
import {
  addFollowUp,
  deleteFollowUp,
  getFollowUpClients,
  getFollowUps,
  updateFollowUp,
} from "../service/api/clientFollowUp";

const todayInIndia = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const shiftDay = (date, days) =>
  new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);
const showDate = (date) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
const errorText = (error) => error?.response?.data?.message || error?.message || "Something went wrong";

// Quotes a cell and stops Excel from running it as a formula.
const csvCell = (value) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

const downloadCsv = (rows, name) => {
  const lines = [
    ["Date", "Client", "Project", "Discussion", "Follow up", "Next follow up", "By"],
    ...rows.map((r) => [
      r.date,
      r.clientName,
      r.projectName,
      r.discussion,
      r.followUp,
      r.nextFollowUpDate,
      r.createdByName,
    ]),
  ].map((line) => line.map(csvCell).join(","));
  const url = URL.createObjectURL(
    new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

const CELL = "border border-slate-200 px-3 py-2 align-top";
const INPUT =
  "w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-500";
const EMPTY = { clientProjectId: "", discussion: "", followUp: "", nextFollowUpDate: "" };

/**
 * Spreadsheet-style log of client calls, one day at a time.
 * The meeting coordinator fills it in; admin and trainers read it.
 */
const FollowUpSheet = ({ canAdd = false }) => {
  const [date, setDate] = useState(todayInIndia); // "" shows every day
  const [rows, setRows] = useState([]);
  const [clients, setClients] = useState([]);
  const [draft, setDraft] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getFollowUps(date);
      setRows(response?.data || []);
      setError("");
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    Promise.resolve().then(load);
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!canAdd) return;
    getFollowUpClients()
      .then((response) => setClients(response?.data || []))
      .catch((requestError) => setError(errorText(requestError)));
  }, [canAdd]);

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
      await load();
      return true;
    } catch (requestError) {
      setError(errorText(requestError));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (event) => {
    event.preventDefault();
    const ok = await run(() => addFollowUp({ ...draft, date: date || todayInIndia() }));
    if (ok) setDraft(EMPTY);
  };

  const save = async () => {
    const { _id, discussion, followUp, nextFollowUpDate } = editing;
    const ok = await run(() => updateFollowUp(_id, { discussion, followUp, nextFollowUpDate }));
    if (ok) setEditing(null);
  };

  const remove = (row) => {
    if (window.confirm(`Delete the entry for ${row.clientName}?`)) run(() => deleteFollowUp(row._id));
  };

  const today = todayInIndia();
  const clientCount = new Set(rows.map((row) => row.clientProjectId)).size;
  const dayTab = (label, value) => (
    <button
      type="button"
      onClick={() => setDate(value)}
      className={`rounded-full px-3 py-1.5 text-xs font-bold ${
        date === value ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
      }`}
    >
      {label}
    </button>
  );
  const textCell = (key, label) => (
    <textarea
      rows={2}
      value={editing[key]}
      onChange={(event) => setEditing({ ...editing, [key]: event.target.value })}
      aria-label={label}
      className={INPUT}
    />
  );

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <Table2 className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Client Follow-up Sheet</h3>
            <p className="text-xs text-slate-500">
              {rows.length} {rows.length === 1 ? "entry" : "entries"} · {clientCount}{" "}
              {clientCount === 1 ? "client" : "clients"} ·{" "}
              {date ? showDate(date) : "all days"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dayTab("Today", today)}
          {dayTab("Yesterday", shiftDay(today, -1))}
          {dayTab("All", "")}
          <input
            type="date"
            value={date}
            max={today}
            onChange={(event) => setDate(event.target.value)}
            aria-label="Pick a day"
            className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => downloadCsv(rows, `follow-ups-${date || "all"}.csv`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Excel
          </button>
        </div>
      </div>

      {error && <p className="bg-rose-50 px-5 py-2 text-xs font-semibold text-rose-700">{error}</p>}

      {canAdd && (
        <form onSubmit={add} className="grid gap-2 border-b border-slate-100 bg-emerald-50/50 p-4 md:grid-cols-12">
          <select
            required
            value={draft.clientProjectId}
            onChange={(event) => setDraft({ ...draft, clientProjectId: event.target.value })}
            aria-label="Client"
            className={`${INPUT} md:col-span-3`}
          >
            <option value="">Select client</option>
            {clients.map((client) => (
              <option key={client._id} value={client._id}>
                {client.clientName} — {client.projectName}
              </option>
            ))}
          </select>
          <input
            required
            value={draft.discussion}
            onChange={(event) => setDraft({ ...draft, discussion: event.target.value })}
            placeholder="What was discussed on the call?"
            aria-label="Discussion"
            className={`${INPUT} md:col-span-4`}
          />
          <input
            value={draft.followUp}
            onChange={(event) => setDraft({ ...draft, followUp: event.target.value })}
            placeholder="Follow up"
            aria-label="Follow up"
            className={`${INPUT} md:col-span-2`}
          />
          <input
            type="date"
            value={draft.nextFollowUpDate}
            min={today}
            onChange={(event) => setDraft({ ...draft, nextFollowUpDate: event.target.value })}
            aria-label="Next follow-up date"
            title="Next follow-up date"
            className={`${INPUT} md:col-span-2`}
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 md:col-span-1"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            Add
          </button>
        </form>
      )}

      <div className="max-h-[32rem] overflow-auto">
        <table className="w-full min-w-[56rem] border-collapse text-xs text-slate-700">
          <thead className="sticky top-0 bg-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-500">
            <tr>
              {["#", "Date", "Client", "Discussion", "Follow up", "Next follow up", "By"].map((head) => (
                <th key={head} className={CELL}>
                  {head}
                </th>
              ))}
              {canAdd && <th className={CELL}>Edit</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={canAdd ? 8 : 7} className={`${CELL} py-8 text-center text-slate-500`}>
                  {loading ? "Loading..." : "No calls logged for this day."}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => {
                const isEditing = editing?._id === row._id;
                return (
                  <tr key={row._id} className="even:bg-slate-50/60 hover:bg-emerald-50/50">
                    <td className={`${CELL} text-slate-400`}>{index + 1}</td>
                    <td className={`${CELL} whitespace-nowrap`}>{showDate(row.date)}</td>
                    <td className={CELL}>
                      <span className="block font-bold text-slate-900">{row.clientName}</span>
                      <span className="text-[11px] text-slate-400">{row.projectName}</span>
                    </td>
                    <td className={`${CELL} max-w-xs whitespace-pre-wrap break-words`}>
                      {isEditing ? textCell("discussion", "Discussion") : row.discussion}
                    </td>
                    <td className={`${CELL} max-w-xs whitespace-pre-wrap break-words`}>
                      {isEditing ? textCell("followUp", "Follow up") : row.followUp || "—"}
                    </td>
                    <td className={`${CELL} whitespace-nowrap`}>
                      {isEditing ? (
                        <input
                          type="date"
                          value={editing.nextFollowUpDate}
                          onChange={(event) =>
                            setEditing({ ...editing, nextFollowUpDate: event.target.value })
                          }
                          aria-label="Next follow-up date"
                          className={INPUT}
                        />
                      ) : (
                        showDate(row.nextFollowUpDate)
                      )}
                    </td>
                    <td className={CELL}>{row.createdByName}</td>
                    {canAdd && (
                      <td className={`${CELL} whitespace-nowrap`}>
                        {row.canEdit && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={isEditing ? save : () => setEditing({ ...row })}
                              aria-label={isEditing ? "Save" : "Edit"}
                              className="rounded p-1 text-slate-500 hover:bg-white hover:text-emerald-700"
                            >
                              {isEditing ? <Check className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={isEditing ? () => setEditing(null) : () => remove(row)}
                              aria-label={isEditing ? "Cancel" : "Delete"}
                              className="rounded p-1 text-slate-500 hover:bg-white hover:text-rose-700"
                            >
                              {isEditing ? <X className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                            </button>
                          </>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default FollowUpSheet;
