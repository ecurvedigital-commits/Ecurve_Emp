import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  User,
  XCircle,
} from "lucide-react";
import logo from "../assets/logo.png";
import DailyWorkReportCard from "../components/DailyWorkReportCard";
import SubtaskBoard from "../components/SubtaskBoard";
import ProjectUpdatesBoard from "../components/ProjectUpdatesBoard";
import TeamPerformance from "../components/TeamPerformance";
import ClientPromisesBoard from "../components/ClientPromisesBoard";
import FollowUpSheet from "../components/FollowUpSheet";
import NotificationBell from "../components/NotificationBell";
import MySubtasks from "../components/MySubtasks";
import MyAttendance from "../components/MyAttendance";
import MyDocuments from "../components/MyDocuments";
import OfferLetterPanel from "../components/OfferLetterPanel";
import {
  getTrainerLeadGeneratorLeads,
  getTrainerTaskSubmissions,
  reviewTrainerTaskSubmission,
} from "../service/api/trainer";

const getLocalDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${value.split("T")[0]}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const parseSubmissions = (response) => {
  if (!response?.success || !Array.isArray(response.submissions)) {
    throw new Error(response?.message || "Unexpected task submissions response.");
  }
  return response.submissions;
};

const parseApprovedLeads = (response) => {
  const tasks =
    response?.tasks ||
    response?.data?.tasks ||
    response?.data?.data?.tasks;
  if (
    response?.success === false ||
    response?.data?.success === false ||
    !Array.isArray(tasks)
  ) {
    throw new Error(response?.message || "Unexpected approved leads response.");
  }
  return tasks;
};

const getRequestError = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Unable to load employee task submissions.";

const getMeetingStatusLabel = (status) =>
  status
    ? String(status)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Pending";

const TrainerDashboard = () => {
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState([]);
  const [approvedLeads, setApprovedLeads] = useState([]);
  const [approvedLeadsLoading, setApprovedLeadsLoading] = useState(true);
  const [approvedLeadsError, setApprovedLeadsError] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [reviewCommentById, setReviewCommentById] = useState({});
  const [reviewingSubmissionId, setReviewingSubmissionId] = useState(null);
  const [reviewErrorById, setReviewErrorById] = useState({});
  const [selectedLeadDate, setSelectedLeadDate] = useState(() =>
    getLocalDate(new Date()),
  );
  const [selectedDate, setSelectedDate] = useState(() =>
    getLocalDate(new Date()),
  );

  const loadSubmissions = async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const response = await getTrainerTaskSubmissions();
      setSubmissions(parseSubmissions(response));
    } catch (error) {
      setErrorMessage(getRequestError(error));
    } finally {
      setLoading(false);
    }
  };

  const loadApprovedLeads = async () => {
    setApprovedLeadsLoading(true);
    setApprovedLeadsError("");
    try {
      const response = await getTrainerLeadGeneratorLeads({
        status: "approved",
      });
      setApprovedLeads(parseApprovedLeads(response));
    } catch (error) {
      setApprovedLeads([]);
      setApprovedLeadsError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load approved leads.",
      );
    } finally {
      setApprovedLeadsLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    getTrainerTaskSubmissions()
      .then((response) => {
        if (mounted) setSubmissions(parseSubmissions(response));
      })
      .catch((error) => {
        if (mounted) setErrorMessage(getRequestError(error));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    getTrainerLeadGeneratorLeads({ status: "approved" })
      .then((response) => {
        if (mounted) setApprovedLeads(parseApprovedLeads(response));
      })
      .catch((error) => {
        if (mounted) {
          setApprovedLeads([]);
          setApprovedLeadsError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load approved leads.",
          );
        }
      })
      .finally(() => {
        if (mounted) setApprovedLeadsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("accountType");
    localStorage.removeItem("trainer");
    navigate("/trainer-login", { replace: true });
  };

  const handleReview = async (submission, status) => {
    const submissionId = submission.submissionId;
    const comment = reviewCommentById[submissionId] || "";
    setReviewingSubmissionId(submissionId);
    setReviewErrorById((current) => ({ ...current, [submissionId]: "" }));

    try {
      await reviewTrainerTaskSubmission({ submissionId, status, comment });
      setSubmissions((current) =>
        current.map((item) =>
          item.submissionId === submissionId
            ? {
                ...item,
                reviewStatus: status,
                reviewedAt: new Date().toISOString(),
                reviewComment: comment.trim() || item.reviewComment,
              }
            : item,
        ),
      );
      setReviewCommentById((current) => ({
        ...current,
        [submissionId]: "",
      }));
    } catch (error) {
      setReviewErrorById((current) => ({
        ...current,
        [submissionId]: getRequestError(error),
      }));
    } finally {
      setReviewingSubmissionId(null);
    }
  };

  const filteredSubmissions = submissions.filter((submission) => {
    if (!selectedDate) return true;
    if (!submission.submittedAt) return false;
    return getLocalDate(new Date(submission.submittedAt)) === selectedDate;
  });
  const filteredApprovedLeads = approvedLeads.filter((lead) => {
    if (!selectedLeadDate) return true;
    const leadDate = String(lead.taskDate || lead.createdAt || "").slice(0, 10);
    return leadDate === selectedLeadDate;
  });

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50/70 text-slate-800 antialiased">
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Ecurve Logo" className="h-9 object-contain" />
          <div className="hidden border-l border-slate-200 pl-3 sm:block">
            <h1 className="text-sm font-bold leading-tight text-slate-900">
              ECURVE DIGITAL
            </h1>
            <p className="text-[11px] text-slate-400">Trainer Workspace</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-64 border-r border-slate-200/80 bg-white p-3 lg:block">
        <p className="px-3 pb-3 pt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Trainer
        </p>
        <div className="flex items-center gap-3 rounded-xl bg-sky-500 px-3.5 py-3 text-sm font-semibold text-white shadow-sm shadow-sky-500/20">
          <ClipboardList className="h-4 w-4" />
          <span className="flex-1">Task Submissions</span>
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">
            {filteredSubmissions.length}
          </span>
        </div>
      </aside>

      <main className="min-h-screen pt-16 lg:pl-64">
        <div className="border-b border-slate-200/80 bg-white px-4 py-2.5 lg:hidden">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700">
            <ClipboardList className="h-4 w-4" />
            Task Submissions
            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px]">
              {filteredSubmissions.length}
            </span>
          </div>
        </div>

        <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-8">
          <ClientPromisesBoard
            role="trainer"
            title="Client Promises to Assign"
            subtitle="Pending promises made to active clients. Assign them to an employee."
          />
          <TeamPerformance />
          <SubtaskBoard canAssign />
          <MySubtasks />
          <MyAttendance />
          <MyDocuments />
          <OfferLetterPanel />
          <ProjectUpdatesBoard />
          <DailyWorkReportCard />
          <FollowUpSheet />
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Approved leads · Meeting Coordinator
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Trainer-approved leads and their latest meeting outcomes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <input
                    type="date"
                    value={selectedLeadDate}
                    onChange={(event) =>
                      setSelectedLeadDate(event.target.value)
                    }
                    aria-label="Filter approved leads by date"
                    className="bg-transparent text-xs font-semibold text-slate-700 outline-none"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setSelectedLeadDate("")}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  All dates
                </button>
                <button
                  type="button"
                  onClick={loadApprovedLeads}
                  disabled={approvedLeadsLoading}
                  aria-label="Refresh approved leads"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${approvedLeadsLoading ? "animate-spin" : ""}`}
                  />
                </button>
              </div>
            </div>

            {approvedLeadsError ? (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
              >
                {approvedLeadsError}
              </p>
            ) : approvedLeadsLoading ? (
              <div className="flex items-center gap-2 py-8 text-xs text-slate-500">
                <RefreshCw className="h-4 w-4 animate-spin text-sky-500" />
                Loading approved leads...
              </div>
            ) : filteredApprovedLeads.length ? (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {filteredApprovedLeads.map((lead) => {
                  const status = String(lead.meetingStatus || "").toLowerCase();
                  const reviewer = lead.meetingStatusUpdatedBy;
                  const leadGenerator =
                    lead.leadGeneratorId || lead.leadGenerator || {};
                  return (
                    <article
                      key={lead._id}
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-800">
                          {lead.title || "Approved lead"}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                            status === "successful"
                              ? "bg-emerald-100 text-emerald-700"
                              : status === "rejected"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {getMeetingStatusLabel(lead.meetingStatus)}
                        </span>
                      </div>
                      <p className="mt-2 text-[11px] font-semibold text-sky-700">
                        Approved · Assigned to Meeting Coordinator
                      </p>
                      <div className="mt-3 grid gap-2 rounded-xl bg-white p-3 sm:grid-cols-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Lead generator
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-800">
                            {leadGenerator.name || "—"}
                          </p>
                          {leadGenerator.email && (
                            <p className="mt-0.5 break-all text-[11px] text-slate-500">
                              {leadGenerator.email}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Submitted date
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-800">
                            {formatDate(lead.taskDate || lead.createdAt)}
                          </p>
                        </div>
                      </div>
                      {lead.description && (
                        <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-white p-3 text-xs leading-5 text-slate-700">
                          {lead.description}
                        </p>
                      )}
                      {lead.screenshotUrl && (
                        <div className="mt-3">
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Lead screenshot
                          </p>
                          <img
                            src={lead.screenshotUrl}
                            alt={`Lead screenshot for ${lead.title || "approved lead"}`}
                            loading="lazy"
                            className="max-h-56 w-full rounded-xl border border-slate-200 bg-white object-contain"
                          />
                        </div>
                      )}
                      {lead.meetingStatusUpdatedAt && (
                        <p className="mt-2 text-[11px] text-slate-500">
                          Updated {formatDateTime(lead.meetingStatusUpdatedAt)}
                        </p>
                      )}
                      {reviewer && (
                        <p className="mt-1 text-[11px] text-slate-500">
                          By {reviewer.name || reviewer.email || "Meeting Coordinator"}
                          {reviewer.email && reviewer.name
                            ? ` · ${reviewer.email}`
                            : ""}
                          {reviewer.role ? ` · ${reviewer.role}` : ""}
                        </p>
                      )}
                      {lead.meetingStatusScreenshotUrl && (
                        <div className="mt-3">
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Meeting screenshot
                          </p>
                          <img
                            src={lead.meetingStatusScreenshotUrl}
                            alt={`Meeting screenshot for ${lead.title || "approved lead"}`}
                            loading="lazy"
                            className="max-h-56 w-full rounded-xl border border-slate-200 bg-white object-contain"
                          />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500">
                No approved leads for this date.
              </p>
            )}
          </section>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
                Trainer workspace
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                Employee Task Submissions
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Review daily updates submitted for your assigned tasks.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
                <Calendar className="h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  aria-label="Filter submissions by date"
                  className="bg-transparent text-xs font-semibold text-slate-700 outline-none"
                />
              </label>
              <button
                onClick={() => setSelectedDate("")}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
              >
                All dates
              </button>
              <button
                onClick={loadSubmissions}
                disabled={loading}
                aria-label="Refresh task submissions"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">
                {selectedDate ? "Submissions for selected date" : "All submissions"}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {loading ? "—" : filteredSubmissions.length}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">
                Employees represented
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {loading
                  ? "—"
                  : new Set(
                      filteredSubmissions.map(
                        (submission) => submission.employee?._id,
                      ),
                    ).size}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">
                Task status updates
              </p>
              <p className="mt-2 text-sm font-bold text-slate-800">
                Newest submissions first
              </p>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button
                onClick={loadSubmissions}
                className="shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-bold text-rose-700 shadow-sm"
              >
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-20 text-xs font-medium text-slate-500">
              <RefreshCw className="h-5 w-5 animate-spin text-sky-500" />
              Loading submissions...
            </div>
          ) : errorMessage ? null : filteredSubmissions.length ? (
            <div className="space-y-4">
              {filteredSubmissions.map((submission) => (
                <article
                  key={submission.submissionId}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-sky-200 hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-sky-600">
                        {submission.projectName ||
                          submission.activeClient?.projectName ||
                          "Assigned task"}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-slate-900">
                        {submission.title || "Task update"}
                      </h3>
                    </div>
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-[10px] font-bold uppercase text-indigo-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {submission.taskStatus || "In progress"}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 border-y border-slate-100 py-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="flex items-start gap-2">
                      <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Employee
                        </p>
                        <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                          {submission.employee?.name || "Employee"}
                        </p>
                        {submission.employee?.email && (
                          <p className="truncate text-[10px] text-slate-500">
                            {submission.employee.email}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Submitted
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-slate-800">
                          {formatDateTime(submission.submittedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Deadline
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-slate-800">
                          {formatDate(submission.deadline)}
                        </p>
                      </div>
                    </div>
                    {submission.activeClient?.clientName && (
                      <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">
                        Client:{" "}
                        <span className="font-semibold text-slate-700">
                          {submission.activeClient.clientName}
                        </span>
                        {submission.activeClient.monthYear &&
                          ` · ${submission.activeClient.monthYear}`}
                      </p>
                    )}
                  </div>

                  <div className="mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Employee update
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                      {submission.description || "No update description provided."}
                    </p>
                  </div>

                  {submission.imageUrl && (
                    <a
                      href={submission.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-2 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-100"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View attachment
                    </a>
                  )}

                  <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Trainer review
                      </p>
                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                          submission.reviewStatus === "Accepted"
                            ? "bg-emerald-100 text-emerald-700"
                            : submission.reviewStatus === "Rejected"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {submission.reviewStatus || "Pending"}
                      </span>
                    </div>
                    {submission.reviewComment && (
                      <p className="mt-2 text-xs text-slate-600">
                        Comment: {submission.reviewComment}
                      </p>
                    )}
                    {submission.reviewedAt && (
                      <p className="mt-1 text-[10px] text-slate-400">
                        Reviewed {formatDateTime(submission.reviewedAt)}
                      </p>
                    )}

                    <label className="mt-3 block">
                      <span className="sr-only">Optional review comment</span>
                      <textarea
                        value={reviewCommentById[submission.submissionId] || ""}
                        onChange={(event) =>
                          setReviewCommentById((current) => ({
                            ...current,
                            [submission.submissionId]: event.target.value,
                          }))
                        }
                        rows={2}
                        placeholder="Optional comment for the employee"
                        className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>
                    {reviewErrorById[submission.submissionId] && (
                      <p role="alert" className="mt-2 text-xs text-rose-600">
                        {reviewErrorById[submission.submissionId]}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleReview(submission, "Accepted")}
                        disabled={reviewingSubmissionId === submission.submissionId}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {reviewingSubmissionId === submission.submissionId ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(submission, "Rejected")}
                        disabled={reviewingSubmissionId === submission.submissionId}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </section>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
              <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-700">
                No submissions for this date
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Choose another date or view all dates.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default TrainerDashboard;
