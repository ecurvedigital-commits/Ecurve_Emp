import NotificationBell from "../components/NotificationBell";
import MySubtasks from "../components/MySubtasks";
import MyAttendance from "../components/MyAttendance";
import MyDocuments from "../components/MyDocuments";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileImage,
  Loader2,
  LogOut,
  Mail,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  Send,
  Target,
  TrendingUp,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import ClientPromisesBoard from "../components/ClientPromisesBoard";
import FollowUpSheet from "../components/FollowUpSheet";
import CoordinatorHrms from "../components/CoordinatorHrms";
import CoordinatorPunchControls from "../components/CoordinatorPunchControls";
import logo from "../assets/logo.png";
import {
  getMeetingCoordinatorDashboard,
  getMeetingCoordinatorTaskSummary,
  submitMeetingCoordinatorTask,
} from "../service/api/meetingCoordinator";

const MAX_SCREENSHOTS = 30;

const TASK_TYPES = [
  {
    value: "email",
    label: "Email",
    hint: "Emails you send",
    unit: "emails",
    icon: Mail,
  },
  {
    value: "one_to_one",
    label: "One to one",
    hint: "Messages you send",
    unit: "messages",
    icon: MessageCircle,
  },
  {
    value: "meeting_followup",
    label: "Meeting follow-up",
    hint: "Follow-ups on your meetings",
    unit: "follow-ups",
    icon: PhoneCall,
  },
];

const getTypeConfig = (value) =>
  TASK_TYPES.find((type) => type.value === value) || TASK_TYPES[2];

const getIndiaDateString = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
};

const getStoredCoordinator = () => {
  try {
    return JSON.parse(localStorage.getItem("meetingCoordinator") || "null");
  } catch {
    return null;
  }
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const formatDateTime = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      });
};

const formatMonth = (value) => {
  const [year, month] = String(value).split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

const getStatusStyle = (status) => {
  if (status === "approved") return "bg-emerald-50 text-emerald-700";
  if (status === "rejected") return "bg-rose-50 text-rose-700";
  return "bg-amber-50 text-amber-700";
};

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const MeetingCoordinatorDashboard = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [coordinator] = useState(getStoredCoordinator);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [today, setToday] = useState(getIndiaDateString);
  const [month, setMonth] = useState(() => getIndiaDateString().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState("all");
  const [dashboard, setDashboard] = useState(null);
  const [taskSummary, setTaskSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");
  const [taskType, setTaskType] = useState("email");
  const [count, setCount] = useState("");
  const [description, setDescription] = useState("");
  const [screenshots, setScreenshots] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      getMeetingCoordinatorDashboard(month),
      getMeetingCoordinatorTaskSummary(month),
    ])
      .then(([dashboardResponse, summaryResponse]) => {
        if (!active) return;
        if (dashboardResponse?.success === false) {
          throw new Error(dashboardResponse.message || "Unable to load dashboard.");
        }
        if (summaryResponse?.success === false || !summaryResponse?.summary) {
          throw new Error(summaryResponse?.message || "Unable to load task activity.");
        }
        setError("");
        setDashboard(dashboardResponse);
        setTaskSummary(summaryResponse);
        // Keep the work date correct if the page stays open past midnight.
        setToday(getIndiaDateString());
      })
      .catch((requestError) => {
        if (active) {
          setError(getErrorMessage(requestError, "Unable to load dashboard."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [month, refreshKey]);

  const refresh = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  const changeMonth = (value) => {
    if (!value || value === month) return;
    setLoading(true);
    setMonth(value);
  };

  // Previews for the chosen screenshots; revoked when the selection changes.
  const screenshotsRef = useRef(screenshots);
  useEffect(() => {
    screenshotsRef.current = screenshots;
  }, [screenshots]);
  useEffect(
    () => () =>
      screenshotsRef.current.forEach((item) => URL.revokeObjectURL(item.url)),
    [],
  );

  const summary = taskSummary?.summary;
  const dateGroups = useMemo(
    () =>
      Array.isArray(taskSummary?.dates)
        ? [...taskSummary.dates].sort((a, b) =>
            String(b.date).localeCompare(String(a.date)),
          )
        : [],
    [taskSummary],
  );
  const todayGroup = dateGroups.find((group) => group.date === today);
  const coordinatorName =
    dashboard?.profile?.name ||
    coordinator?.name ||
    coordinator?.fullName ||
    "Meeting Coordinator";
  // Daily targets are set by the admin / trainer and sent with the summary.
  const taskTypes = useMemo(
    () =>
      TASK_TYPES.map((type) => {
        const target = Number(taskSummary?.targets?.[type.value]) || null;
        return {
          ...type,
          target,
          hint: target
            ? `Target: ${target} ${type.unit} a day`
            : type.hint,
        };
      }),
    [taskSummary],
  );
  const selectedType =
    taskTypes.find((type) => type.value === taskType) || taskTypes[2];
  const currentMonth = today.slice(0, 7);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("accountType");
    localStorage.removeItem("meetingCoordinator");
    navigate("/meeting-coordinator-login", { replace: true });
  };

  const handleFilesSelected = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (!picked.length) return;
    setSubmitError("");
    if (picked.some((file) => !file.type.startsWith("image/"))) {
      setSubmitError("Only image screenshots can be attached.");
      return;
    }
    const room = MAX_SCREENSHOTS - screenshots.length;
    if (picked.length > room) {
      setSubmitError(`You can attach at most ${MAX_SCREENSHOTS} screenshots at a time.`);
    }
    setScreenshots((current) => [
      ...current,
      ...picked
        .slice(0, Math.max(0, room))
        .map((file) => ({ file, url: URL.createObjectURL(file) })),
    ]);
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");
    setSubmitMessage("");
    if (!screenshots.length) {
      setSubmitError("Attach at least one screenshot as proof.");
      return;
    }

    setUploading(true);
    try {
      const response = await submitMeetingCoordinatorTask({
        taskType,
        count,
        description: description.trim(),
        screenshots: screenshots.map((item) => item.file),
      });
      if (response?.success === false) {
        throw new Error(response.message || "Unable to submit task.");
      }
      setSubmitMessage(
        response?.message || "Task submitted and is awaiting approval.",
      );
      setCount("");
      setDescription("");
      screenshots.forEach((item) => URL.revokeObjectURL(item.url));
      setScreenshots([]);
      if (month !== currentMonth) changeMonth(currentMonth);
      else refresh();
    } catch (requestError) {
      setSubmitError(getErrorMessage(requestError, "Unable to submit task."));
    } finally {
      setUploading(false);
    }
  };

  const tabs = [
    { id: "dashboard", label: "Dashboard" },
    { id: "hrms", label: "HRMS" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <img src={logo} alt="Ecurve" className="h-10 w-auto object-contain" />
            <div className="min-w-0 border-l border-slate-200 pl-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                Coordinator workspace
              </p>
              <p className="truncate text-sm font-semibold text-slate-900">
                {coordinatorName}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell />
            <CoordinatorPunchControls />
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 px-4 sm:px-6 lg:px-8" aria-label="Sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "page" : undefined}
              className={`border-b-2 px-4 py-2 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {activeTab === "hrms" ? (
          <CoordinatorHrms />
        ) : (
          <>
            <MySubtasks />
            <MyAttendance />
            <MyDocuments />
            <ClientPromisesBoard
              role="coordinator"
              title="Active Client Promises"
              compact
            />
            <FollowUpSheet canAdd />

            <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
                  Daily work
                </p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Meeting Coordinator Dashboard
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Upload today&apos;s work with screenshots as proof.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
                  <CalendarDays className="h-4 w-4 text-slate-400" />
                  <span className="sr-only">Select month</span>
                  <input
                    type="month"
                    value={month}
                    onChange={(event) => changeMonth(event.target.value)}
                    aria-label="Select month"
                    className="bg-transparent text-sm font-medium text-slate-700 outline-none"
                  />
                </label>
                <button
                  type="button"
                  onClick={refresh}
                  disabled={loading}
                  aria-label="Refresh dashboard"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </section>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <section className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
              <article className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-700 to-blue-800 p-5 text-white shadow-lg shadow-indigo-900/10 sm:p-7">
                <div className="flex items-center gap-2 text-indigo-100">
                  <TrendingUp className="h-5 w-5" />
                  <p className="text-sm font-semibold">Monthly productivity</p>
                </div>
                <p className="mt-4 text-5xl font-extrabold tracking-tight tabular-nums">
                  {loading || !summary ? "—" : `${summary.successRate}%`}
                </p>
                <p className="mt-2 text-sm text-indigo-100">
                  Approved uploads ÷ total uploads · {formatMonth(month)}
                </p>
                <div
                  className="mt-5 h-3 overflow-hidden rounded-full bg-white/20"
                  role="progressbar"
                  aria-label="Monthly approval rate"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={summary?.successRate ?? 0}
                >
                  <div
                    className="h-full rounded-full bg-emerald-300"
                    style={{ width: `${loading ? 0 : (summary?.successRate ?? 0)}%` }}
                  />
                </div>
              </article>

              <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">
                  This month by type
                </p>
                <div className="mt-4 space-y-3">
                  {taskTypes.map((type) => {
                    const totals = taskSummary?.typeTotals?.[type.value];
                    const Icon = type.icon;
                    return (
                      <div
                        key={type.value}
                        className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-3"
                      >
                        <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                          <Icon className="h-4 w-4 text-indigo-600" />
                          {type.label}
                        </span>
                        <span className="text-right text-xs text-slate-500">
                          <strong className="text-base tabular-nums text-slate-900">
                            {loading ? "—" : (totals?.count ?? 0)}
                          </strong>{" "}
                          {type.unit} · {totals?.screenshots ?? 0} screenshots
                        </span>
                      </div>
                    );
                  })}
                </div>
              </article>
            </section>

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Total uploads", value: summary?.totalTasks, icon: Target, tone: "bg-sky-50 text-sky-700" },
                { label: "Approved", value: summary?.approvedTasks, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
                { label: "Pending review", value: summary?.pendingTasks, icon: Clock3, tone: "bg-amber-50 text-amber-700" },
                { label: "Rejected", value: summary?.rejectedTasks, icon: XCircle, tone: "bg-rose-50 text-rose-700" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.label}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-slate-500">{item.label}</p>
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.tone}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">
                      {loading ? "—" : (item.value ?? 0)}
                    </p>
                  </article>
                );
              })}
            </section>

            <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                    Today&apos;s work
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">
                    Upload work with screenshots
                  </h2>
                  <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(today)}
                  </p>
                </div>

                {submitMessage && (
                  <div
                    role="status"
                    className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    {submitMessage}
                  </div>
                )}
                {submitError && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    {submitError}
                  </div>
                )}

                <form onSubmit={handleTaskSubmit} className="space-y-4">
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Work type
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {taskTypes.map((type) => {
                        const Icon = type.icon;
                        const done = (todayGroup?.typeTotals?.[type.value]?.count) ?? 0;
                        const selected = taskType === type.value;
                        return (
                          <label
                            key={type.value}
                            className={`cursor-pointer rounded-xl border p-3 transition ${
                              selected
                                ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20"
                                : "border-slate-200 bg-white hover:border-indigo-300"
                            }`}
                          >
                            <input
                              type="radio"
                              name="taskType"
                              value={type.value}
                              checked={selected}
                              onChange={() => setTaskType(type.value)}
                              className="sr-only"
                            />
                            <Icon className={`h-5 w-5 ${selected ? "text-indigo-600" : "text-slate-400"}`} />
                            <p className="mt-2 text-sm font-bold text-slate-900">{type.label}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">{type.hint}</p>
                            {type.target && (
                              <p className="mt-2 text-[11px] font-semibold text-indigo-700">
                                Today: {done} / {type.target}
                              </p>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        How many {selectedType.unit}?
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={count}
                        onChange={(event) => setCount(event.target.value)}
                        placeholder={selectedType.target ? String(selectedType.target) : "0"}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Notes (optional)
                      </span>
                      <input
                        type="text"
                        maxLength={500}
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="Anything the reviewer should know"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                      />
                    </label>
                  </div>

                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/50 px-3.5 py-3.5 transition hover:border-indigo-400 hover:bg-indigo-50">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600">
                        <UploadCloud className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-700">
                          {screenshots.length
                            ? `${screenshots.length} screenshot${screenshots.length === 1 ? "" : "s"} selected — add more`
                            : "Upload screenshots"}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500">
                          Select as many as you need (up to {MAX_SCREENSHOTS}) to prove the work
                        </span>
                      </span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFilesSelected}
                        className="sr-only"
                      />
                    </label>
                    {screenshots.length > 0 && (
                      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {screenshots.map((item, index) => (
                          <li
                            key={item.url}
                            className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                          >
                            <img
                              src={item.url}
                              alt={item.file.name || `Screenshot ${index + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                URL.revokeObjectURL(item.url);
                                setScreenshots((current) =>
                                  current.filter((_, i) => i !== index),
                                );
                              }}
                              aria-label={`Remove screenshot ${index + 1}`}
                              className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-1 text-white hover:bg-rose-600"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={uploading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    {uploading ? "Uploading..." : "Submit for approval"}
                  </button>
                </form>
              </article>

              <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div>
                    <h2 className="font-bold text-slate-900">Daily activity</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatMonth(month)} · previous days included
                    </p>
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label="Filter by approval status"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div className="p-5 sm:p-6">
                  {loading ? (
                    <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                      Loading activity...
                    </div>
                  ) : dateGroups.length ? (
                    <div className="space-y-5">
                      {dateGroups.map((group) => {
                        const tasks = group.tasks.filter(
                          (task) => statusFilter === "all" || task.status === statusFilter,
                        );
                        if (!tasks.length) return null;
                        return (
                          <section
                            key={group.date}
                            className="overflow-hidden rounded-2xl border border-slate-200"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3">
                              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                                <CalendarDays className="h-4 w-4 text-indigo-600" />
                                {formatDate(group.date)}
                                {group.date === today && (
                                  <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] text-white">
                                    Today
                                  </span>
                                )}
                              </h3>
                              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                                {taskTypes.map((type) => {
                                  const totals = group.typeTotals?.[type.value];
                                  if (!totals?.submissions) return null;
                                  return (
                                    <span
                                      key={type.value}
                                      className="rounded-full bg-white px-2.5 py-1 text-slate-700"
                                    >
                                      {type.label}: {totals.count}
                                      {type.target ? `/${type.target}` : ""}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                            <div className="space-y-3 p-3 sm:p-4">
                              {tasks.map((task) => (
                                <article
                                  key={task._id}
                                  className="rounded-xl border border-slate-100 bg-white p-4"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="text-sm font-semibold text-slate-800">
                                        {getTypeConfig(task.taskType).label}
                                        {task.count ? ` · ${task.count} ${getTypeConfig(task.taskType).unit}` : ""}
                                      </p>
                                      {task.description && (
                                        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">
                                          {task.description}
                                        </p>
                                      )}
                                    </div>
                                    <span
                                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(task.status)}`}
                                    >
                                      {task.status}
                                    </span>
                                  </div>
                                  {task.screenshotUrls.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                      {task.screenshotUrls.map((url, index) => (
                                        <a
                                          key={url}
                                          href={url}
                                          target="_blank"
                                          rel="noreferrer"
                                          title={`Screenshot ${index + 1}`}
                                          className="block h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                                        >
                                          <img
                                            src={url}
                                            alt={`Screenshot ${index + 1}`}
                                            loading="lazy"
                                            className="h-full w-full object-cover"
                                          />
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                  {task.reviewComment && (
                                    <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
                                      <span className="font-semibold text-slate-700">
                                        Review comment:{" "}
                                      </span>
                                      {task.reviewComment}
                                    </p>
                                  )}
                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                                    <span>Uploaded {formatDateTime(task.createdAt)}</span>
                                    {task.reviewedBy?.name && (
                                      <span>
                                        Reviewed by{" "}
                                        <span className="font-semibold text-slate-700">
                                          {task.reviewedBy.name}
                                        </span>
                                      </span>
                                    )}
                                    {task.screenshotUrls[0] && (
                                      <a
                                        href={task.screenshotUrls[0]}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                                      >
                                        <FileImage className="h-3.5 w-3.5" />
                                        {task.screenshotUrls.length} screenshot
                                        {task.screenshotUrls.length === 1 ? "" : "s"}
                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                      </a>
                                    )}
                                  </div>
                                </article>
                              ))}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center">
                      <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
                      <p className="mt-3 text-sm font-semibold text-slate-700">
                        No work uploaded this month
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Day-wise uploads and review details will appear here.
                      </p>
                    </div>
                  )}
                </div>
              </article>
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default MeetingCoordinatorDashboard;
