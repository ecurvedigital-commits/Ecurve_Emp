import NotificationBell from "../components/NotificationBell";
import MySubtasks from "../components/MySubtasks";
import MyAttendance from "../components/MyAttendance";
import MyDocuments from "../components/MyDocuments";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clapperboard,
  Clock3,
  LayoutDashboard,
  Loader2,
  ListTodo,
  LogOut,
  RefreshCw,
  Target,
  Video,
  XCircle,
} from "lucide-react";
import logo from "../assets/logo.png";
import {
  getContentCreatorDashboard,
  getContentCreatorProfile,
  submitContentCreatorVideo,
} from "../service/api/contentCreator";

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const getTaskId = (taskId) =>
  typeof taskId === "string" ? taskId : taskId?._id || "";

const getTaskKey = (task) => {
  const taskId = getTaskId(task);
  if (taskId) return taskId;
  if (!task || typeof task !== "object") return "";
  const topic = task.topic || "";
  const taskDate = String(task.taskDate || "").slice(0, 10);
  return topic || taskDate ? `${topic}|${taskDate}` : "";
};

const getTaskTitle = (task) => task?.title || task?.topic || "Untitled task";

const getTaskScript = (task) => task?.script || task?.description || "";

const getTaskLogo = (task) => {
  const logo = task?.logoUrl || task?.logo || task?.clientLogoUrl;
  return typeof logo === "string" ? logo : logo?.url || "";
};

const getTaskProgress = (task) => {
  const progress = task?.progress || {};
  const required = Number(
    progress.required ??
      progress.requiredVideos ??
      task?.requiredVideos ??
      task?.videoCount ??
      0,
  );
  const approved = Number(progress.approved ?? progress.approvedVideos ?? 0);
  const pendingReview = Number(
    progress.pendingReview ??
      progress.pendingReviewVideos ??
      progress.pending ??
      progress.pendingVideos ??
      0,
  );
  const rejected = Number(progress.rejected ?? progress.rejectedVideos ?? 0);
  const remaining = Number(
    progress.remaining ??
      progress.remainingVideos ??
      Math.max(0, required - approved - pendingReview),
  );

  return { required, approved, pendingReview, rejected, remaining };
};

const getTaskScheduleDate = (task) =>
  task?.date || task?.taskDate || task?.period || task?.schedulePeriod || "";

const formatDate = (value) => {
  if (!value) return "Date not set";
  const date = new Date(`${value.split("T")[0]}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "Date not set"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const formatTaskDate = (value) => {
  if (!value) return "Date not set";
  if (typeof value === "object") {
    const start = value.startDate || value.start;
    const end = value.endDate || value.end;
    if (start && end) {
      return `${formatDate(String(start))} - ${formatDate(String(end))}`;
    }
    value = value.label || value.name || "";
  }
  const period = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(period)) return formatDate(period);
  return period || "Date not set";
};

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const statusDetails = {
  approved: {
    label: "Approved",
    icon: CheckCircle2,
    styles: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  pending: {
    label: "Pending review",
    icon: Clock3,
    styles: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  rejected: {
    label: "Rejected",
    icon: XCircle,
    styles: "bg-rose-50 text-rose-700 ring-rose-200",
  },
};

const taskStatusDetails = {
  assigned: {
    label: "Assigned",
    styles: "bg-sky-50 text-sky-700 ring-sky-200",
  },
  "in progress": {
    label: "In Progress",
    styles: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  completed: {
    label: "Completed",
    styles: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
};

const EMPTY_ARRAY = [];
const SCHEDULES = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
];
const CREATOR_SECTION_STORAGE_KEY = "contentCreatorActiveSection";
const CREATOR_SECTIONS = ["dashboard", "daily-task"];

const normalizeStatus = (status) =>
  String(status || "pending").toLowerCase();

const getSavedSection = () => {
  const savedSection = localStorage.getItem(CREATOR_SECTION_STORAGE_KEY);
  return CREATOR_SECTIONS.includes(savedSection) ? savedSection : "dashboard";
};

const getRequestError = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Unable to load creator dashboard.";

const getProfileRequestError = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Unable to load creator profile.";

const ContentCreatorDashboard = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState(getSavedSection);
  const [activeSchedule, setActiveSchedule] = useState("daily");
  const [month, setMonth] = useState(getCurrentMonth);
  const [dashboard, setDashboard] = useState(null);
  const [creatorProfile, setCreatorProfile] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const response = await getContentCreatorDashboard(month);
      if (!response?.success || !response?.data) {
        throw new Error(response?.message || "Unexpected dashboard response.");
      }
      setDashboard(response.data);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(getRequestError(error));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    let active = true;

    getContentCreatorProfile()
      .then((response) => {
        if (!response?.success || !response?.data?.profile) {
          throw new Error(
            response?.message || "Unexpected creator profile response.",
          );
        }
        if (active) {
          setCreatorProfile(response.data);
          setProfileError("");
        }
      })
      .catch((error) => {
        if (active) setProfileError(getProfileRequestError(error));
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    getContentCreatorDashboard(month)
      .then((response) => {
        if (!response?.success || !response?.data) {
          throw new Error(
            response?.message || "Unexpected dashboard response.",
          );
        }
        if (active) {
          setDashboard(response.data);
          setErrorMessage("");
        }
      })
      .catch((error) => {
        if (active) setErrorMessage(getRequestError(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [month]);

  const hasScheduleResponse = SCHEDULES.some((schedule) =>
    Array.isArray(dashboard?.tasksBySchedule?.[schedule.key]),
  );
  const scheduleTasks = SCHEDULES.map((schedule) => ({
    ...schedule,
    tasks: hasScheduleResponse
      ? Array.isArray(dashboard?.tasksBySchedule?.[schedule.key])
        ? dashboard.tasksBySchedule[schedule.key]
        : EMPTY_ARRAY
      : schedule.key === "daily" && Array.isArray(dashboard?.tasks)
        ? dashboard.tasks
        : EMPTY_ARRAY,
  }));
  const hasScheduledTasks = scheduleTasks.some((schedule) => schedule.tasks.length);
  const tasks = hasScheduledTasks
    ? scheduleTasks.flatMap((schedule) => schedule.tasks)
    : Array.isArray(dashboard?.tasks)
      ? dashboard.tasks
      : EMPTY_ARRAY;
  const taskVideos = tasks.flatMap((task) =>
    Array.isArray(task.videos) ? task.videos : EMPTY_ARRAY,
  );
  const videos = Array.isArray(dashboard?.videos) && dashboard.videos.length
    ? dashboard.videos
    : taskVideos;
  const latestVideoByTask = useMemo(() => {
    const result = new Map();
    [...videos]
      .sort(
        (a, b) =>
          new Date(b.submittedAt || 0).getTime() -
          new Date(a.submittedAt || 0).getTime(),
      )
      .forEach((video) => {
        const taskKey = getTaskKey(video.taskId);
        if (taskKey && !result.has(taskKey)) result.set(taskKey, video);
      });
    return result;
  }, [videos]);

  const eligibleTasks = tasks.filter((task) => {
    const progress = getTaskProgress(task);
    if (task?.progress && Number.isFinite(progress.remaining)) {
      return progress.remaining > 0;
    }
    const taskKey = getTaskKey(task);
    const status = normalizeStatus(latestVideoByTask.get(taskKey)?.reviewStatus);
    return !latestVideoByTask.has(taskKey) || status === "rejected";
  });
  const activeSelectedTaskId = eligibleTasks.some(
    (task) => task._id === selectedTaskId,
  )
    ? selectedTaskId
    : eligibleTasks[0]?._id || "";

  const summary = dashboard?.monthlySummary || {};
  const taskSummary = dashboard?.taskSummary || {};
  const targetValue =
    creatorProfile?.contract?.monthlyVideoTarget ??
      dashboard?.contract?.monthlyVideoTarget ??
      summary.monthlyVideoTarget;
  const monthlySalary =
    creatorProfile?.contract?.monthlySalary ??
    dashboard?.contract?.monthlySalary ??
    summary.monthlySalary;
  const assignedTrainer =
    creatorProfile?.contract?.trainer || dashboard?.contract?.trainerId;
  const hasContract = Boolean(
    creatorProfile?.contract || dashboard?.contract,
  );
  const hasTarget =
    targetValue !== null &&
    targetValue !== undefined &&
    Number.isFinite(Number(targetValue)) &&
    Number(targetValue) > 0;
  const target = hasTarget ? Number(targetValue) : 0;
  const hasSalary =
    monthlySalary !== null &&
    monthlySalary !== undefined &&
    Number.isFinite(Number(monthlySalary)) &&
    (Number(monthlySalary) > 0 || hasContract);
  const allTaskProgress = tasks.reduce(
    (totals, task) => {
      const progress = getTaskProgress(task);
      totals.approved += progress.approved;
      totals.pendingReview += progress.pendingReview;
      totals.rejected += progress.rejected;
      return totals;
    },
    { approved: 0, pendingReview: 0, rejected: 0 },
  );
  const approved = Number(
    summary.approvedVideos ??
      taskSummary.approvedVideos ??
      taskSummary.approved ??
      allTaskProgress.approved,
  );
  const pendingVideos = Number(
    summary.pendingVideos ??
      taskSummary.pendingVideos ??
      taskSummary.pendingReview ??
      allTaskProgress.pendingReview,
  );
  const rejectedVideos = Number(
    summary.rejectedVideos ??
      taskSummary.rejectedVideos ??
      taskSummary.rejected ??
      allTaskProgress.rejected,
  );
  const remainingToTarget = Number(
    summary.remainingVideosToTarget ??
      taskSummary.remainingVideosToTarget ??
      Math.max(0, target - approved),
  );
  const progress = target > 0 ? Math.min((approved / target) * 100, 100) : 0;

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("accountType");
    localStorage.removeItem("contentCreator");
    localStorage.removeItem(CREATOR_SECTION_STORAGE_KEY);
    navigate("/content-creator-login", { replace: true });
  };

  const changeSection = (section) => {
    setActiveSection(section);
    localStorage.setItem(CREATOR_SECTION_STORAGE_KEY, section);
  };

  const handleSubmitVideo = async (event) => {
    event.preventDefault();
    setSubmitError("");
    setSuccessMessage("");
    if (!activeSelectedTaskId) {
      setSubmitError("Choose an assigned task before submitting a video.");
      return;
    }

    try {
      const parsedUrl = new URL(videoUrl);
      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Enter a valid http or https video URL.");
      }
    } catch (error) {
      setSubmitError(
        error.message === "Enter a valid http or https video URL."
          ? error.message
          : "Enter a valid http or https video URL.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitContentCreatorVideo({
        taskId: activeSelectedTaskId,
        videoUrl: videoUrl.trim(),
      });
      if (!response?.success) {
        throw new Error(response?.message || "Video submission failed.");
      }
      setSuccessMessage(response.message || "Video sent for trainer review.");
      setVideoUrl("");
      await loadDashboard();
    } catch (error) {
      setSubmitError(getRequestError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Ecurve Logo" className="h-9 object-contain" />
          <div className="hidden border-l border-slate-200 pl-3 sm:block">
            <h1 className="text-sm font-bold leading-tight text-slate-900">
              ECURVE DIGITAL
            </h1>
            <p className="text-[11px] text-slate-400">Welcome to Ecurve</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
        <NotificationBell />
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-64 border-r border-slate-200 bg-white p-3 lg:block">
        <p className="px-3 pb-3 pt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Creator workspace
        </p>
        <CreatorNavButton
          active={activeSection === "dashboard"}
          icon={LayoutDashboard}
          label="Dashboard"
          onClick={() => changeSection("dashboard")}
        />
        <CreatorNavButton
          active={activeSection === "daily-task"}
          icon={ListTodo}
          label="Daily Task"
          onClick={() => changeSection("daily-task")}
        />
      </aside>

      <main className="min-h-screen pt-16 lg:pl-64">
        <nav className="flex gap-2 border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden">
          <CreatorNavButton
            active={activeSection === "dashboard"}
            icon={LayoutDashboard}
            label="Dashboard"
            onClick={() => changeSection("dashboard")}
          />
          <CreatorNavButton
            active={activeSection === "daily-task"}
            icon={ListTodo}
            label="Daily Task"
            onClick={() => changeSection("daily-task")}
          />
        </nav>

        <div className="mx-auto max-w-7xl space-y-6 px-4 pb-10 pt-6 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">
              Content creator workspace
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Welcome to Ecurve
              {(creatorProfile?.profile?.name || dashboard?.creator?.name)
                ? `, ${creatorProfile?.profile?.name || dashboard.creator.name}`
                : ""}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {activeSection === "dashboard"
                ? "Your salary and monthly video progress at a glance."
                : "Your assigned reel topics and video submission status."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="creator-month" className="sr-only">
              Select report month
            </label>
            <input
              id="creator-month"
              type="month"
              value={month}
              onChange={(event) => {
                setLoading(true);
                setMonth(event.target.value);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
            />
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadDashboard();
              }}
              disabled={loading}
              aria-label="Refresh dashboard"
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {errorMessage}
            </span>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadDashboard();
              }}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {profileError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              Creator profile details could not be loaded: {profileError}
            </span>
          </div>
        )}
        {creatorProfile && !hasContract && !profileError && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              No creator contract is assigned yet. Monthly video target and
              salary will appear here after a contract is assigned.
            </span>
          </div>
        )}

        {loading && !dashboard ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm font-medium text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
            Loading your creator dashboard...
          </div>
        ) : dashboard ? (
          <>
            {activeSection === "dashboard" ? (
              <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <article className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-600 to-indigo-600 p-5 text-white shadow-lg shadow-violet-900/10">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-violet-100">
                    Monthly video deal
                  </p>
                  <Target className="h-5 w-5 text-violet-200" />
                </div>
                <p className="mt-4 text-3xl font-bold">
                  {hasTarget ? (
                    <>
                      {approved}
                      <span className="ml-1 text-lg font-medium text-violet-200">
                        / {target}
                      </span>
                    </>
                  ) : (
                    <span className="text-xl">Not assigned</span>
                  )}
                </p>
                {hasTarget && (
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-700"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
                <p className="mt-2 text-xs text-violet-100">
                  {hasTarget
                    ? `${target} videos/month · ${remainingToTarget} videos left`
                    : "Monthly deal target unavailable"}
                </p>
              </article>

              <MetricCard
                icon={CircleDollarSign}
                label="Fixed monthly salary"
                value={
                  hasSalary ? formatCurrency(monthlySalary) : "Not assigned"
                }
                detail={
                  hasSalary
                    ? "As per your creator profile contract"
                    : "No active creator contract found"
                }
                iconClass="bg-emerald-50 text-emerald-600"
              />
              <MetricCard
                icon={Clock3}
                label="Pending review"
                value={pendingVideos}
                detail="Videos waiting for trainer review"
                iconClass="bg-amber-50 text-amber-600"
              />
              <MetricCard
                icon={XCircle}
                label="Rejected videos"
                value={rejectedVideos}
                detail="You can resubmit on rejected tasks"
                iconClass="bg-rose-50 text-rose-600"
              />
            </section>

            {assignedTrainer && (
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Contract trainer
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {assignedTrainer.name || "Trainer"}
                  {assignedTrainer.email
                    ? ` · ${assignedTrainer.email}`
                    : ""}
                </p>
              </div>
            )}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">Video submissions</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Current month review summary
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => changeSection("daily-task")}
                  className="text-xs font-semibold text-violet-700 hover:text-violet-800"
                >
                  Open Daily Task
                </button>
              </div>
              {videos.length ? (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {videos.slice(0, 4).map((video) => {
                    const status =
                      normalizeStatus(video.reviewStatus);
                    const details =
                      statusDetails[status] || statusDetails.pending;
                    const StatusIcon = details.icon;
                    return (
                      <article
                        key={video._id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {video.taskId?.title ||
                              video.taskId?.topic ||
                              "Submitted reel"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Submitted {formatDate(video.submittedAt)}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${details.styles}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" />
                          {details.label}
                        </span>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <EmptyState message="No videos submitted for this month yet." />
              )}
            </section>
              </>
            ) : (

            <div className="grid items-start gap-6 xl:grid-cols-[1.2fr_0.8fr]">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Assigned video tasks
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      View the script, required videos, progress, and uploads.
                    </p>
                  </div>
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                    {tasks.length} tasks
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {scheduleTasks.map((schedule) => (
                    <button
                      key={schedule.key}
                      type="button"
                      onClick={() => setActiveSchedule(schedule.key)}
                      className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                        activeSchedule === schedule.key
                          ? "bg-violet-600 text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700"
                      }`}
                    >
                      {schedule.label}
                      <span className="ml-2 rounded-full bg-black/5 px-2 py-0.5 text-xs">
                        {schedule.tasks.length}
                      </span>
                    </button>
                  ))}
                </div>

                {scheduleTasks.find(
                  (schedule) => schedule.key === activeSchedule,
                )?.tasks.length ? (
                  <div className="mt-4 space-y-4">
                    {scheduleTasks
                      .find((schedule) => schedule.key === activeSchedule)
                      .tasks.map((task) => {
                      const taskKey = getTaskKey(task);
                      const taskProgress = getTaskProgress(task);
                      const taskStatus = String(task.status || "Assigned");
                      const taskStatusStyle =
                        taskStatusDetails[taskStatus.toLowerCase()]?.styles ||
                        "bg-slate-100 text-slate-700 ring-slate-200";
                      const taskVideos = Array.isArray(task.videos)
                        ? task.videos
                        : videos.filter(
                            (video) =>
                              getTaskKey(video.taskId) === taskKey,
                          );
                      const taskLogo = getTaskLogo(task);
                      const canSubmit = eligibleTasks.some(
                        (eligibleTask) =>
                          getTaskKey(eligibleTask) === taskKey,
                      );
                      const selected = activeSelectedTaskId === task._id;

                      return (
                        <article
                          key={task._id}
                          className="rounded-xl border border-slate-200 bg-white p-4"
                        >
                          <div className="flex flex-col gap-4 sm:flex-row">
                            {taskLogo && (
                              <img
                                src={taskLogo}
                                alt={`${getTaskTitle(task)} logo`}
                                className="h-14 w-14 rounded-xl border border-slate-100 object-contain p-1"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-semibold text-slate-900">
                                  {getTaskTitle(task)}
                                </h4>
                                <span
                                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${taskStatusStyle}`}
                                >
                                  {taskStatus}
                                </span>
                              </div>
                              {getTaskScript(task) && (
                                <p className="mt-1.5 text-sm leading-6 text-slate-600">
                                  {getTaskScript(task)}
                                </p>
                              )}
                              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                                <CalendarDays className="h-3.5 w-3.5" />
                                {formatTaskDate(getTaskScheduleDate(task))}
                              </p>

                              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                                <ProgressChip
                                  label="Required"
                                  value={taskProgress.required}
                                />
                                <ProgressChip
                                  label="Approved"
                                  value={taskProgress.approved}
                                  color="text-emerald-700"
                                />
                                <ProgressChip
                                  label="Pending"
                                  value={taskProgress.pendingReview}
                                  color="text-amber-700"
                                />
                                <ProgressChip
                                  label="Rejected"
                                  value={taskProgress.rejected}
                                  color="text-rose-700"
                                />
                                <ProgressChip
                                  label="Remaining"
                                  value={taskProgress.remaining}
                                  color="text-violet-700"
                                />
                              </div>

                              {taskProgress.required > 0 && (
                                <div className="mt-3">
                                  <div className="mb-1 flex justify-between text-[11px] text-slate-500">
                                    <span>Approved video progress</span>
                                    <span>
                                      {Math.min(
                                        (taskProgress.approved /
                                          taskProgress.required) *
                                          100,
                                        100,
                                      ).toFixed(0)}
                                      %
                                    </span>
                                  </div>
                                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                      className="h-full rounded-full bg-violet-500 transition-all"
                                      style={{
                                        width: `${Math.min(
                                          (taskProgress.approved /
                                            taskProgress.required) *
                                            100,
                                          100,
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              )}

                              {taskVideos.length > 0 && (
                                <div className="mt-4 border-t border-slate-100 pt-3">
                                  <p className="mb-2 text-xs font-semibold text-slate-600">
                                    Submitted videos
                                  </p>
                                  <div className="space-y-2">
                                    {taskVideos.map((video, index) => {
                                      const videoStatus = normalizeStatus(
                                        video.reviewStatus || video.status,
                                      );
                                      const videoDetails =
                                        statusDetails[videoStatus] ||
                                        statusDetails.pending;
                                      const videoUrl =
                                        video.videoUrl || video.url;
                                      return (
                                        <div
                                          key={video._id || `${taskKey}-${index}`}
                                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
                                        >
                                          {videoUrl ? (
                                            <a
                                              href={videoUrl}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="max-w-full truncate text-xs font-medium text-violet-700 underline"
                                            >
                                            Video {index + 1}:{" "}
                                            {videoUrl || "URL unavailable"}
                                            </a>
                                          ) : (
                                            <span className="text-xs text-slate-500">
                                              Video {index + 1}: URL unavailable
                                            </span>
                                          )}
                                          <span
                                            className={`rounded-full px-2 py-1 text-[10px] font-semibold ring-1 ring-inset ${videoDetails.styles}`}
                                          >
                                            {videoDetails.label}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                            {canSubmit && (
                              <button
                                type="button"
                                onClick={() => setSelectedTaskId(task._id)}
                                className={`h-fit shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                                  selected
                                    ? "bg-violet-600 text-white"
                                    : "border border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700"
                                }`}
                              >
                                {selected ? "Selected" : "Submit video"}
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    message={`No ${activeSchedule} tasks have been assigned for this month.`}
                  />
                )}
              </section>

              <section className="space-y-6">
                <form
                  onSubmit={handleSubmitVideo}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
                      <Clapperboard className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Submit a video
                      </h3>
                      <p className="text-xs text-slate-500">
                        Paste the URL of your completed reel or video.
                      </p>
                    </div>
                  </div>

                  {submitError && (
                    <p
                      role="alert"
                      className="mt-4 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-700"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {submitError}
                    </p>
                  )}
                  {successMessage && (
                    <p
                      role="status"
                      className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {successMessage}
                    </p>
                  )}

                  <label
                    htmlFor="creator-task"
                    className="mb-1.5 mt-5 block text-xs font-semibold text-slate-700"
                  >
                    Assigned task
                  </label>
                  <select
                    id="creator-task"
                    required
                    value={activeSelectedTaskId}
                    onChange={(event) => setSelectedTaskId(event.target.value)}
                    disabled={!eligibleTasks.length}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 disabled:bg-slate-50"
                  >
                    {!eligibleTasks.length ? (
                      <option value="">No task available for submission</option>
                    ) : (
                      eligibleTasks.map((task) => (
                        <option key={task._id} value={task._id}>
                          {getTaskTitle(task)}
                          {latestVideoByTask.has(getTaskKey(task))
                            ? ` (${getTaskProgress(task).remaining} videos remaining)`
                            : ""}
                        </option>
                      ))
                    )}
                  </select>

                  <label
                    htmlFor="creator-video-url"
                    className="mb-1.5 mt-4 block text-xs font-semibold text-slate-700"
                  >
                    Video URL
                  </label>
                  <input
                    id="creator-video-url"
                    type="url"
                    required
                    value={videoUrl}
                    onChange={(event) => setVideoUrl(event.target.value)}
                    placeholder="https://instagram.com/reel/... or https://..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !eligibleTasks.length}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Video className="h-4 w-4" />
                    )}
                    {submitting ? "Submitting..." : "Submit for review"}
                  </button>
                </form>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Submitted videos
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Trainer review status for this month.
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      {videos.length}
                    </span>
                  </div>
                  {videos.length ? (
                    <div className="mt-4 space-y-3">
                      {videos.map((video) => {
                        const status = normalizeStatus(video.reviewStatus);
                        const details = statusDetails[status] || statusDetails.pending;
                        const StatusIcon = details.icon;
                        const task = tasks.find(
                          (candidate) =>
                            getTaskKey(candidate) === getTaskKey(video.taskId),
                        );
                        const topic =
                          typeof video.taskId === "object"
                            ? video.taskId?.title ||
                              video.taskId?.topic ||
                              getTaskTitle(task)
                            : getTaskTitle(task);
                        return (
                          <article
                            key={video._id}
                            className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-800">
                                  {topic || "Submitted video"}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Submitted{" "}
                                  {formatDate(video.submittedAt)}
                                </p>
                                {video.reviewComment && (
                                  <p className="mt-2 text-xs text-slate-600">
                                    {video.reviewComment}
                                  </p>
                                )}
                              </div>
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${details.styles}`}
                              >
                                <StatusIcon className="h-3.5 w-3.5" />
                                {details.label}
                              </span>
                            </div>
                            {video.videoUrl && (
                              <a
                                href={video.videoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 inline-block max-w-full truncate text-xs font-medium text-violet-700 underline"
                              >
                                Open submitted video
                              </a>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState message="No videos submitted for this month." />
                  )}
                </section>
              </section>
            </div>
            )}
          </>
        ) : (
          !errorMessage && (
            <EmptyState message="Creator dashboard data is unavailable." />
          )
        )}
        <MySubtasks />
        <MyAttendance />
        <MyDocuments />
        </div>
      </main>
    </div>
  );
};

const MetricCard = ({ icon: Icon, label, value, detail, iconClass }) => (
  <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <span className={`rounded-xl p-2.5 ${iconClass}`}>
        <Icon className="h-5 w-5" />
      </span>
    </div>
    <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
    <p className="mt-1 text-xs text-slate-400">{detail}</p>
  </article>
);

const ProgressChip = ({ label, value, color = "text-slate-700" }) => (
  <div className="rounded-lg bg-slate-50 px-2.5 py-2">
    <p className="text-[10px] font-medium text-slate-400">{label}</p>
    <p className={`mt-0.5 text-sm font-bold ${color}`}>{value}</p>
  </div>
);

const EmptyState = ({ message }) => (
  <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
    {message}
  </div>
);

const CreatorNavButton = ({ active, icon: Icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors ${
      active
        ? "bg-violet-600 text-white shadow-sm shadow-violet-500/20"
        : "text-slate-600 hover:bg-violet-50 hover:text-violet-700"
    }`}
  >
    <Icon className="h-4 w-4" />
    <span>{label}</span>
  </button>
);

export default ContentCreatorDashboard;
