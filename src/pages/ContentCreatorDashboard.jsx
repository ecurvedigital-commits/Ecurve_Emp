import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clapperboard,
  Clock3,
  Loader2,
  LogOut,
  RefreshCw,
  Target,
  Video,
  XCircle,
} from "lucide-react";
import logo from "../assets/logo.png";
import {
  getContentCreatorDashboard,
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

const EMPTY_ARRAY = [];

const normalizeStatus = (status) =>
  String(status || "pending").toLowerCase();

const getRequestError = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Unable to load creator dashboard.";

const ContentCreatorDashboard = () => {
  const navigate = useNavigate();
  const [month, setMonth] = useState(getCurrentMonth);
  const [dashboard, setDashboard] = useState(null);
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

  const tasks = Array.isArray(dashboard?.tasks) ? dashboard.tasks : EMPTY_ARRAY;
  const videos = Array.isArray(dashboard?.videos)
    ? dashboard.videos
    : EMPTY_ARRAY;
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
  const target = Number(
    summary.monthlyVideoTarget ?? dashboard?.contract?.monthlyVideoTarget ?? 0,
  );
  const approved = Number(summary.approvedVideos || 0);
  const progress = target > 0 ? Math.min((approved / target) * 100, 100) : 0;

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("accountType");
    localStorage.removeItem("contentCreator");
    navigate("/content-creator-login", { replace: true });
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
            <p className="text-[11px] text-slate-400">Creator Workspace</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 pb-10 pt-24 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">
              Content creator workspace
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Hello, {dashboard?.creator?.name || "Creator"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Track your monthly video target, assigned topics, and reviews.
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

        {loading && !dashboard ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm font-medium text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
            Loading your creator dashboard...
          </div>
        ) : dashboard ? (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <article className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-600 to-indigo-600 p-5 text-white shadow-lg shadow-violet-900/10">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-violet-100">
                    Monthly video target
                  </p>
                  <Target className="h-5 w-5 text-violet-200" />
                </div>
                <p className="mt-4 text-3xl font-bold">
                  {approved}
                  <span className="ml-1 text-lg font-medium text-violet-200">
                    / {target}
                  </span>
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-700"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-violet-100">
                  {Number(summary.remainingVideosToTarget || 0)} videos left to target
                </p>
              </article>

              <MetricCard
                icon={CircleDollarSign}
                label="Fixed monthly salary"
                value={formatCurrency(
                  dashboard.contract?.monthlySalary ??
                    summary.monthlySalary,
                )}
                detail="As per your creator contract"
                iconClass="bg-emerald-50 text-emerald-600"
              />
              <MetricCard
                icon={Clock3}
                label="Pending review"
                value={Number(summary.pendingVideos || 0)}
                detail="Videos waiting for trainer review"
                iconClass="bg-amber-50 text-amber-600"
              />
              <MetricCard
                icon={XCircle}
                label="Rejected videos"
                value={Number(summary.rejectedVideos || 0)}
                detail="You can resubmit on rejected tasks"
                iconClass="bg-rose-50 text-rose-600"
              />
            </section>

            {dashboard.contract?.trainerId && (
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Contract trainer
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {dashboard.contract.trainerId.name || "Trainer"}
                  {dashboard.contract.trainerId.email
                    ? ` · ${dashboard.contract.trainerId.email}`
                    : ""}
                </p>
              </div>
            )}

            <div className="grid items-start gap-6 xl:grid-cols-[1.2fr_0.8fr]">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Assigned topics
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Select a task to submit its video link.
                    </p>
                  </div>
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                    {tasks.length} tasks
                  </span>
                </div>

                {tasks.length ? (
                  <div className="mt-5 space-y-3">
                    {tasks.map((task) => {
                      const taskKey = getTaskKey(task);
                      const submittedVideo = latestVideoByTask.get(taskKey);
                      const status = submittedVideo
                        ? normalizeStatus(submittedVideo.reviewStatus)
                        : "";
                      const details = statusDetails[status];
                      const StatusIcon = details?.icon;

                      return (
                        <article
                          key={task._id}
                          className={`rounded-xl border p-4 transition-colors ${
                            activeSelectedTaskId === task._id
                              ? "border-violet-300 bg-violet-50/60"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-semibold text-slate-900">
                                  {task.topic || "Untitled topic"}
                                </h4>
                                {details && (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${details.styles}`}
                                  >
                                    <StatusIcon className="h-3.5 w-3.5" />
                                    {details.label}
                                  </span>
                                )}
                              </div>
                              {task.description && (
                                <p className="mt-1.5 text-sm leading-6 text-slate-600">
                                  {task.description}
                                </p>
                              )}
                              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                                <CalendarDays className="h-3.5 w-3.5" />
                                {formatDate(task.taskDate)}
                              </p>
                              {submittedVideo?.reviewComment && (
                                <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                                  Trainer comment: {submittedVideo.reviewComment}
                                </p>
                              )}
                            </div>
                            {(!submittedVideo || status === "rejected") && (
                              <button
                                type="button"
                                onClick={() => setSelectedTaskId(task._id)}
                                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                                  activeSelectedTaskId === task._id
                                    ? "bg-violet-600 text-white"
                                    : "border border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700"
                                }`}
                              >
                                {status === "rejected"
                                  ? "Resubmit video"
                                  : "Select task"}
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState message="No tasks have been assigned for this month yet." />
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
                        Share an http or https video link.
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
                          {task.topic || "Untitled topic"}
                          {latestVideoByTask.has(getTaskKey(task))
                            ? " (resubmission)"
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
                    placeholder="https://example.com/my-video.mp4"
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
                            ? video.taskId?.topic || task?.topic
                            : task?.topic;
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
          </>
        ) : (
          !errorMessage && (
            <EmptyState message="Creator dashboard data is unavailable." />
          )
        )}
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

const EmptyState = ({ message }) => (
  <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
    {message}
  </div>
);

export default ContentCreatorDashboard;
