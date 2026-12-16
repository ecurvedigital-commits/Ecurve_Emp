import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlarmClock,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Film,
  Image as ImageIcon,
  Loader2,
  Mail,
  Megaphone,
  Palette,
  Plus,
  Upload,
  UserPlus,
  RefreshCw,
  Search,
} from "lucide-react";
import {
  assignClientPromise,
  completeClientPromise,
  getClientPromises,
  getPromiseAssignees,
  updatePromiseTarget,
} from "../service/api/clientPromise";
import { AddPromiseModal, ProofUploadModal, ProofViewModal } from "./PromiseModals";

const TABS = [
  { key: "attention", label: "Pending", icon: ClipboardCheck, tone: "bg-sky-50 text-sky-700" },
  { key: "today", label: "Due today", icon: AlarmClock, tone: "bg-amber-50 text-amber-700" },
  { key: "overdue", label: "Overdue", icon: AlertCircle, tone: "bg-rose-50 text-rose-700" },
  { key: "upcoming", label: "Upcoming", icon: CalendarDays, tone: "bg-indigo-50 text-indigo-700" },
  { key: "completed", label: "Completed", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
];

const AVATAR_TONES = [
  "from-sky-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-violet-500 to-purple-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-cyan-500 to-blue-600",
];

const initials = (name = "") =>
  name
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

const avatarTone = (name = "") =>
  AVATAR_TONES[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATAR_TONES.length];

const formatDay = (value) => {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

const getBucket = (item, today) => {
  if (item.status === "completed") return "completed";
  const pending = item.dates.filter((d) => !item.completedDates.includes(d));
  if (pending.some((d) => d < today)) return "overdue";
  if (pending.includes(today)) return "today";
  return "upcoming";
};

// Icon and colour by the kind of work promised.
const SERVICES = [
  { match: /reel|video/i, icon: Film, tone: "bg-fuchsia-50 text-fuchsia-600" },
  { match: /creative|cretive|post|design|banner|flyer|poster|thumbnail/i, icon: Palette, tone: "bg-orange-50 text-orange-600" },
  { match: /ads?\b/i, icon: Megaphone, tone: "bg-blue-50 text-blue-600" },
  { match: /mail|workspace|work space/i, icon: Mail, tone: "bg-teal-50 text-teal-600" },
];
const DEFAULT_SERVICE = { icon: ClipboardCheck, tone: "bg-slate-100 text-slate-500" };
const serviceOf = (text = "") => SERVICES.find(({ match }) => match.test(text)) || DEFAULT_SERVICE;

const getDueInfo = (item, today) => {
  if (item.bucket === "completed") {
    return { text: "Completed", style: "bg-emerald-50 text-emerald-700" };
  }
  const next = item.dates.find((d) => !item.completedDates.includes(d)) || item.lastDate;
  const days = Math.round((Date.parse(next) - Date.parse(today)) / 86400000);
  if (!Number.isFinite(days)) return { text: formatDay(next), style: "bg-slate-100 text-slate-600" };
  if (days < 0) return { text: `${formatDay(next)} · ${-days}d late`, style: "bg-rose-100 text-rose-700" };
  if (days === 0) return { text: "Due today", style: "bg-amber-100 text-amber-800" };
  return { text: `${formatDay(next)} · ${days}d left`, style: "bg-slate-100 text-slate-600" };
};

const chipStyle = (item, date, today) => {
  if (item.completedDates.includes(date)) {
    return "bg-emerald-100 text-emerald-700 border-emerald-200";
  }
  if (date < today) return "bg-rose-100 text-rose-700 border-rose-200";
  if (date === today) return "bg-amber-100 text-amber-800 border-amber-300";
  return "bg-slate-100 text-slate-600 border-slate-200";
};

const ROLE_LABELS = { admin: "Admin", trainer: "Trainer", meeting_coordinator: "Meeting Coordinator" };
const roleLabel = (role) => ROLE_LABELS[role] || "Employee";

// "8 Reels" -> "reel", so the upload button can say what is being uploaded.
const unitOf = (text = "") => {
  const match = /\d+\s*(creative|reel|post|video|banner|flyer|poster|thumbnail|carousel|stor|design|short|blog)/i.exec(text);
  if (!match) return "item";
  const word = match[1].toLowerCase();
  return word === "stor" ? "story" : word;
};

// Proofs the viewer has already closed, so the popup shows each one once.
const seenKey = (role) => `seen_promise_proofs_${role}`;
const proofId = (item) => `${item._id}:${item.proofSubmittedAt}`;
const readSeen = (role) => {
  try {
    return JSON.parse(localStorage.getItem(seenKey(role))) || [];
  } catch {
    return [];
  }
};

/**
 * Role-aware client promise list.
 * admin       -> sees everything and watches progress
 * trainer     -> sees everything, assigns to anyone, adds promises
 * coordinator -> sees everything and assigns to anyone
 * Everyone but the employee can also change counts, tick boxes and upload.
 * employee-> sees only promises assigned to them
 */
const ClientPromisesBoard = ({
  role = "admin",
  title = "Client Promises",
  subtitle,
  compact = false,
}) => {
  const [items, setItems] = useState([]);
  const [today, setToday] = useState("");
  const [assignees, setAssignees] = useState([]);
  const [tab, setTab] = useState("attention");
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [seen, setSeen] = useState(() => readSeen(role));
  const [error, setError] = useState("");

  // The admin only watches progress; trainers and the coordinator hand the work out.
  const overview = role === "admin" || role === "coordinator";
  const canAssignRole = role === "trainer" || role === "coordinator";
  const canManage = role !== "employee";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getClientPromises();
      if (response?.success === false) throw new Error(response.message);
      setItems(response?.data || []);
      setToday(response?.today || "");
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to load client promises.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(load);
    // Picks up new assignments and completions without a manual refresh.
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!canAssignRole) return;
    getPromiseAssignees()
      .then((response) => setAssignees(response?.data || []))
      .catch(() => setAssignees([]));
  }, [canAssignRole]);

  const replaceItem = (updated) =>
    setItems((current) =>
      current.map((item) => (item._id === updated._id ? updated : item)),
    );

  const runAction = async (key, action) => {
    setBusyKey(key);
    setError("");
    try {
      const response = await action();
      if (response?.success === false) throw new Error(response.message);
      if (response?.data) replaceItem(response.data);
      return response?.data || true;
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Action failed.",
      );
      return false;
    } finally {
      setBusyKey("");
    }
  };

  const decorated = useMemo(
    () => items.map((item) => ({ ...item, bucket: getBucket(item, today) })),
    [items, today],
  );

  const counts = useMemo(() => {
    const result = { today: 0, overdue: 0, upcoming: 0, completed: 0 };
    decorated.forEach((item) => {
      result[item.bucket] += 1;
    });
    result.attention = result.today + result.overdue + result.upcoming;
    return result;
  }, [decorated]);

  // One card per client, holding the promises that match the tab and the search.
  const groups = useMemo(() => {
    const search = query.trim().toLowerCase();
    const byClient = new Map();
    decorated.forEach((item) => {
      const key = item.activeClientId;
      if (!byClient.has(key)) {
        byClient.set(key, {
          key,
          clientName: (item.clientName || "").trim(),
          projectName: item.projectName,
          total: 0,
          done: 0,
          target: 0,
          achieved: 0,
          rows: [],
        });
      }
      const group = byClient.get(key);
      group.total += 1;
      group.target += item.target || 1;
      group.achieved += item.doneCount || 0;
      if (item.bucket === "completed") group.done += 1;
      const inTab = tab === "attention" ? item.bucket !== "completed" : item.bucket === tab;
      const matches =
        !search ||
        [item.clientName, item.projectName, item.promise, item.assignedTo?.name]
          .join(" ")
          .toLowerCase()
          .includes(search);
      if (inTab && matches) group.rows.push(item);
    });
    const mineFirst = (group) => (group.rows.some((row) => row.mine) ? 0 : 1);
    return [...byClient.values()]
      .filter((group) => group.rows.length > 0)
      .sort((a, b) => mineFirst(a) - mineFirst(b));
  }, [decorated, tab, query]);

  const groupedAssignees = (rows) => {
    const groups = [
      ["admin", role === "admin" ? "Myself (admin)" : "Admin"],
      ["trainer", "Trainers"],
      ["employee", "Employees"],
    ];
    return groups
      .map(([key, label]) => [
        label,
        rows
          .filter((user) => user.role === key)
          .map((user) =>
            rows.some((other) => other._id !== user._id && other.name === user.name)
              ? { ...user, name: `${user.name} (${user.email})` }
              : user,
          ),
      ])
      .filter(([, list]) => list.length > 0);
  };

  const fresh =
    role === "employee" || role === "coordinator"
      ? []
      : items.filter(
          (item) => item.proofScreenshot && !item.mine && !seen.includes(proofId(item)),
        );

  const closeViewer = () => {
    const ids = [...new Set([...seen, ...(viewing || fresh).map(proofId)])].slice(-500);
    localStorage.setItem(seenKey(role), JSON.stringify(ids));
    setSeen(ids);
    setViewing(null);
  };

  const submitProof = async (screenshot, title, description) => {
    const { item, date } = uploading;
    const ok = await runAction(`${item._id}:proof`, () =>
      completeClientPromise(item.activeClientId, item._id, {
        date,
        title,
        description,
        screenshot,
      }),
    );
    if (!ok) return;
    setUploading(null);
    // No popup for the screenshot the viewer has just uploaded.
    if (ok.proofSubmittedAt) {
      const ids = [...new Set([...seen, proofId(ok)])].slice(-500);
      localStorage.setItem(seenKey(role), JSON.stringify(ids));
      setSeen(ids);
    }
  };

  const renderPromise = (item) => {
    const rowKey = item._id;
    const busy = busyKey.startsWith(rowKey);
    const done = item.status === "completed";
    const nextPending = item.dates.find((d) => !item.completedDates.includes(d));
    const target = done ? item.dates[item.dates.length - 1] : nextPending;
    const due = getDueInfo(item, today);
    const toggle = (date, undo) => {
      const remaining = item.dates.filter((d) => !item.completedDates.includes(d));
      const finishes = !undo && remaining.length === 1 && remaining[0] === date;
      // Employees need a screenshot to record work; managers may just tick.
      if (!undo && (finishes || item.target > 1) && !canManage) {
        setError("");
        setUploading({ item, date });
        return;
      }
      runAction(`${rowKey}:${date}`, () =>
        completeClientPromise(item.activeClientId, item._id, { date, undo }),
      );
    };

    const { icon: ServiceIcon, tone: serviceTone } = serviceOf(item.promise);
    const target_ = item.target || 1;
    const achieved = item.doneCount || 0;
    const progressBar = (
      <div className="flex items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${done ? "bg-emerald-500" : "bg-sky-500"}`}
            style={{ width: `${(achieved / target_) * 100}%` }}
          />
        </div>
        <span className="shrink-0 text-[11px] font-bold text-slate-600">
          {achieved}/{target_} done
        </span>
      </div>
    );

    const openUpload = () => {
      setError("");
      setUploading({ item, date: nextPending });
    };
    const uploadButton = (item.mine || canManage) && !done && (
      <button
        type="button"
        disabled={busy}
        onClick={openUpload}
        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        <Upload className="h-3.5 w-3.5" />
        {target_ > 1
          ? `Upload ${unitOf(item.promise)} ${achieved + 1} of ${target_}`
          : "Upload screenshot"}
      </button>
    );

    // One box per piece of work: its screenshot once uploaded, empty until then.
    // Managers tick the next empty box, or untick the last one if it has no screenshot.
    const tickBox = (undo) =>
      runAction(`${rowKey}:tick`, () =>
        completeClientPromise(item.activeClientId, item._id, { undo }),
      );
    const slots = target_ <= 40 && (
      <ul className="flex flex-wrap gap-1.5" aria-label={`${achieved} of ${target_} done`}>
        {Array.from({ length: target_ }, (_, index) => {
          const proof = item.proofs?.find((entry) => entry.slot === index);
          const box = "flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border text-[10px] font-bold";
          return (
            <li key={index}>
              {proof ? (
                <button
                  type="button"
                  onClick={() => setViewing([item])}
                  title={proof.title || `${unitOf(item.promise)} ${index + 1} uploaded`}
                  className={`${box} relative border-emerald-400`}
                >
                  <img src={proof.url} alt="" className="h-full w-full object-cover" />
                  <CheckCircle2 className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-white text-emerald-600" />
                </button>
              ) : index < achieved ? (
                <button
                  type="button"
                  disabled={!canManage || busy || index !== achieved - 1}
                  onClick={() => tickBox(true)}
                  title={canManage && index === achieved - 1 ? "Click to untick" : "Done"}
                  className={`${box} border-emerald-500 bg-emerald-500 text-white`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canManage || busy || index !== achieved}
                  onClick={() => tickBox(false)}
                  title={canManage && index === achieved ? "Click to mark done" : "Pending"}
                  className={`${box} border-dashed border-slate-300 text-slate-400 enabled:border-emerald-500 enabled:text-emerald-700 enabled:hover:bg-emerald-50`}
                >
                  {index + 1}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );

    const countSelect = canManage && (
      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
        Count
        <select
          value={target_}
          disabled={busy}
          aria-label={`Count: ${item.promise}`}
          onChange={(event) =>
            runAction(`${rowKey}:target`, () =>
              updatePromiseTarget(item.activeClientId, item._id, Number(event.target.value)),
            )
          }
          className="cursor-pointer rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 outline-none focus:border-sky-500"
        >
          {Array.from({ length: Math.max(40, target_) }, (_, index) => index + 1)
            .filter((count) => count >= Math.max(1, achieved))
            .map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
        </select>
      </label>
    );

    const fromCoordinator = item.assignedBy?.role === "meeting_coordinator" && (
      <p className="inline-flex rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-800">
        Assigned by Meeting Coordinator ({item.assignedBy.name})
      </p>
    );

    const assignSelect = canAssignRole && item.canAssign && (
      <div className="relative w-full max-w-56">
        <UserPlus className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <select
          value={item.assignedTo?._id || ""}
          disabled={busy}
          aria-label={`Assign: ${item.promise}`}
          onChange={(event) => {
            if (!event.target.value) return;
            runAction(`${rowKey}:assign`, () =>
              assignClientPromise(item.activeClientId, item._id, event.target.value),
            );
          }}
          className={`w-full cursor-pointer rounded-full border py-1.5 pl-8 pr-2 text-[11px] font-semibold outline-none focus:border-sky-500 ${
            item.assignedTo
              ? "border-sky-200 bg-sky-50 text-sky-800"
              : "border-slate-200 bg-white text-slate-500 hover:border-sky-400"
          }`}
        >
          <option value="">Assign to...</option>
          {groupedAssignees(assignees).map(([label, list]) => (
            <optgroup key={label} label={label}>
              {list.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
    );

    if (overview) {
      return (
        <li key={rowKey} className={`flex gap-3 px-4 py-3.5 ${item.mine && !done ? "bg-amber-50" : ""}`}>
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${serviceTone}`}>
            <ServiceIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="break-words text-sm font-bold leading-snug text-slate-800">
                {item.promise}
              </p>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${due.style}`}>
                {due.text}
              </span>
            </div>
            {progressBar}
            {slots}
            {countSelect}
            {fromCoordinator}
            {assignSelect}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {item.assignedTo ? (
                <p className="text-[11px] font-semibold text-slate-500">
                  Assigned to{" "}
                  <span className="rounded-md bg-sky-50 px-1.5 py-0.5 font-bold text-sky-800">
                    {item.mine ? "You" : `${item.assignedTo.name} (${roleLabel(item.assignedTo.role)})`}
                  </span>
                  {item.assignedBy && ` by ${item.assignedBy.name}`}
                </p>
              ) : (
                <p className="text-[11px] font-semibold text-slate-400">Not assigned yet</p>
              )}
              {uploadButton}
              {item.proofScreenshot && (
                <button
                  type="button"
                  onClick={() => setViewing([item])}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  View screenshot
                </button>
              )}
            </div>
          </div>
        </li>
      );
    }

    return (
      <li key={rowKey} className="group flex gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/80">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${serviceTone}`}>
          <ServiceIcon className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p
                className={`break-words text-sm font-bold leading-snug ${
                  done ? "text-slate-400 line-through" : "text-slate-800"
                }`}
              >
                {item.promise}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${due.style}`}>
                  <CalendarDays className="h-3 w-3" />
                  {due.text}
                </span>
                {item.dates.length > 1 && target_ === 1 &&
                  item.dates.map((date) => (
                    <button
                      key={date}
                      type="button"
                      disabled={!item.canComplete || busy}
                      onClick={() => toggle(date, item.completedDates.includes(date))}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold disabled:cursor-default ${chipStyle(item, date, today)}`}
                    >
                      {formatDay(date)}
                    </button>
                  ))}
              </div>
            </div>
            <button
              type="button"
              disabled={!item.canComplete || busy || (done && target_ > 1)}
              onClick={() => toggle(target, done)}
              title={done ? "Completed" : `Mark ${formatDay(target)} done`}
              aria-label={`${done ? "Undo" : "Complete"}: ${item.promise}`}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-all disabled:cursor-default ${
                done
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-slate-200 bg-white text-slate-300 enabled:hover:scale-110 enabled:hover:border-emerald-500 enabled:hover:bg-emerald-500 enabled:hover:text-white"
              }`}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-500" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </button>
          </div>

          {target_ > 1 && progressBar}
          {slots}
          {countSelect}
          {fromCoordinator}

          {item.assignmentChain?.length > 1 && (
            <p className="flex flex-wrap items-center gap-1 text-[11px] font-semibold text-slate-500">
              {item.assignmentChain.map((user, index) => (
                <span key={`${user._id}-${index}`} className="inline-flex items-center gap-1">
                  {index > 0 && <ArrowRight className="h-3 w-3 text-slate-400" />}
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-700">
                    {user.name} ({roleLabel(user.role)})
                  </span>
                </span>
              ))}
            </p>
          )}

          {uploadButton}

          {item.proofScreenshot && (
            <button
              type="button"
              onClick={() => setViewing([item])}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              View screenshot
            </button>
          )}

          {assignSelect ||
            (item.assignmentChain?.length > 1 ? null : (
              <p className="text-[11px] font-semibold text-slate-500">
                {item.assignedTo
                  ? `${item.assignedTo.name} (${roleLabel(item.assignedTo.role)})`
                  : "Not assigned yet"}
              </p>
            ))}
        </div>
      </li>
    );
  };

  // Everything still open, most urgent first, for the standing alert.
  const urgency = { overdue: 0, today: 1, upcoming: 2 };
  const pendingItems = decorated
    .filter((item) => item.bucket !== "completed")
    .sort((a, b) => urgency[a.bucket] - urgency[b.bucket]);

  const mineCount = items.filter((item) => item.mine && item.status !== "completed").length;
  const total = items.reduce((sum, item) => sum + (item.target || 1), 0);
  const achievedTotal = items.reduce((sum, item) => sum + (item.doneCount || 0), 0);
  const percent = total ? Math.round((achievedTotal / total) * 100) : 0;

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-sm">
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-sky-900 p-5 text-white sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full"
              style={{ background: `conic-gradient(#34d399 ${percent}%, rgb(255 255 255 / 0.15) 0)` }}
              role="img"
              aria-label={`${percent}% of promises completed`}
            >
              <span className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-slate-900">
                <span className="text-lg font-black leading-none">{percent}%</span>
                <span className="mt-0.5 text-[9px] font-semibold text-slate-400">done</span>
              </span>
            </div>
            <div className="min-w-0">
              <h3 className="text-xl font-black tracking-tight sm:text-2xl">{title}</h3>
              <p className="mt-0.5 text-xs text-slate-300">
                {subtitle ||
                  (role === "employee"
                    ? "Promises assigned to you — fulfil them as soon as possible."
                    : overview
                    ? "Each active client: the target and how much is done."
                    : "Commitments made to active clients and who owns them.")}
              </p>
              {total > 0 && (
                <p className="mt-1.5 text-sm font-bold text-white">
                  Target {total} · Done {achievedTotal} · Left {total - achievedTotal}
                </p>
              )}
              {mineCount > 0 && (
                <p className="mt-2.5 inline-flex rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-200 ring-1 ring-emerald-300/40">
                  {mineCount} assigned to you
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canAssignRole && (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-slate-900 hover:bg-sky-100"
              >
                <Plus className="h-4 w-4" />
                Add promise
              </button>
            )}
            <label className="flex flex-1 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 focus-within:border-sky-300">
              <Search className="h-3.5 w-3.5 shrink-0 text-slate-300" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search client or promise"
                aria-label="Search client or promise"
                className="w-full min-w-0 bg-transparent text-xs text-white outline-none placeholder:text-slate-400 sm:w-52"
              />
            </label>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              title="Refresh"
              aria-label="Refresh"
              className="rounded-xl border border-white/15 bg-white/10 p-2.5 hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {pendingItems.length > 0 && (
        <div
          role="alert"
          className={`border-b px-5 py-3 ${
            counts.overdue > 0
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          <p className="flex flex-wrap items-center gap-2 text-sm font-black">
            <AlertCircle className="h-4 w-4 motion-safe:animate-pulse" />
            {pendingItems.length} promise{pendingItems.length > 1 ? "s are" : " is"} not completed yet
            {counts.overdue > 0 && ` · ${counts.overdue} overdue`}
            {counts.today > 0 && ` · ${counts.today} due today`}
          </p>
          <ul className="mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
            {pendingItems.map((item) => (
              <li
                key={item._id}
                className="rounded-full border border-current/20 bg-white px-2.5 py-1 text-[11px] font-semibold"
              >
                <b>{(item.clientName || "").trim()}</b>: {item.promise}
                {item.target > 1 && ` · ${item.target - (item.doneCount || 0)} left`}
                {!item.assignedTo && " · not assigned"}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-5 py-3">
        {TABS.map(({ key, label, icon: Icon, tone }) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-xs font-bold transition-colors ${
              tab === key
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span className={`rounded-full p-1.5 ${tone}`}>
              <Icon className="h-3.5 w-3.5" />
            </span>
            {label}
            <span
              className={`rounded-full px-1.5 text-[10px] ${
                tab === key ? "bg-white/20" : "bg-slate-100"
              }`}
            >
              {counts[key] ?? 0}
            </span>
          </button>
        ))}
      </div>

      <div className="p-5">
        {error && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading && items.length === 0 ? (
          <p className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading promises...
          </p>
        ) : groups.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 px-3 py-8 text-center text-xs text-slate-500">
            {query
              ? "Nothing matches your search."
              : role === "employee"
                ? "No promises in this list."
                : "No client promises in this list."}
          </p>
        ) : (
          <div
            className={`columns-1 gap-4 md:columns-2 2xl:columns-3 ${
              compact ? "max-h-[40rem] overflow-y-auto pr-1" : ""
            }`}
          >
            {groups.map((group) => (
              <article
                key={group.key}
                className="mb-4 inline-block w-full break-inside-avoid overflow-hidden rounded-2xl border border-slate-200 bg-white align-top shadow-sm transition-shadow hover:shadow-lg hover:shadow-slate-200"
              >
                <header className="border-b border-slate-100 px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm shadow-md font-black text-white ${avatarTone(group.clientName)}`}
                    >
                      {initials(group.clientName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-bold text-slate-900" title={group.clientName}>
                        {group.clientName}
                      </h4>
                      <p className="truncate text-[11px] text-slate-500">{group.projectName}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                      {group.achieved}/{group.target} done
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${(group.achieved / group.target) * 100}%` }}
                    />
                  </div>
                </header>
                <ul className="divide-y divide-slate-100">{group.rows.map(renderPromise)}</ul>
              </article>
            ))}
          </div>
        )}
      </div>

      {adding && (
        <AddPromiseModal
          assigneeGroups={groupedAssignees(assignees)}
          today={today}
          onClose={() => setAdding(false)}
          onAdded={() => {
            setAdding(false);
            load();
          }}
        />
      )}
      {uploading && (
        <ProofUploadModal
          item={uploading.item}
          busy={busyKey.startsWith(uploading.item._id)}
          error={error}
          onClose={() => setUploading(null)}
          onSubmit={submitProof}
        />
      )}
      {!uploading && (viewing || fresh.length > 0) && (
        <ProofViewModal items={viewing || fresh} onClose={closeViewer} />
      )}
    </section>
  );
};

export default ClientPromisesBoard;
