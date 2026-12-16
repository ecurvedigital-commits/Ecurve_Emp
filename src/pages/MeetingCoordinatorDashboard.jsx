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
  RefreshCw,
  Send,
  Target,
  TrendingUp,
  UploadCloud,
  Wallet,
  XCircle,
} from "lucide-react";
import ClientPromisesBoard from "../components/ClientPromisesBoard";
import FollowUpSheet from "../components/FollowUpSheet";
import logo from "../assets/logo.png";
import {
  getMeetingCoordinatorDashboard,
  getMeetingCoordinatorLeadGeneratorSubmissions,
  getMeetingCoordinatorTasks,
  getMeetingCoordinatorTaskSummary,
  submitMeetingCoordinatorTask,
  removeMeetingCoordinatorLeadScreenshot,
  replaceMeetingCoordinatorLeadScreenshot,
  updateMeetingCoordinatorLeadStatus,
} from "../service/api/meetingCoordinator";

const LEAD_SUBMISSIONS_PAGE_SIZE = 6;

const getIndiaDateString = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return `${year}-${month}-${day}`;
};

const getCurrentIndiaMonth = () => getIndiaDateString().slice(0, 7);

const getStoredCoordinator = () => {
  try {
    return JSON.parse(localStorage.getItem("meetingCoordinator") || "null");
  } catch {
    return null;
  }
};

const unwrapDashboard = (response) => {
  if (response?.success === false || response?.data?.success === false) {
    throw new Error(
      response.message ||
        response?.data?.message ||
        "Unable to load coordinator dashboard.",
    );
  }
  const dashboard =
    response?.data?.data ||
    response?.data?.dashboard ||
    response?.dashboard ||
    response?.data ||
    response;
  if (
    !dashboard ||
    typeof dashboard !== "object" ||
    Array.isArray(dashboard)
  ) {
    throw new Error("Unexpected coordinator dashboard response.");
  }
  return dashboard;
};

const unwrapTaskSummary = (response) => {
  if (response?.success === false || response?.data?.success === false) {
    throw new Error(
      response.message ||
        response?.data?.message ||
        "Unable to load task summary.",
    );
  }
  const taskSummary =
    response?.data?.data || response?.data?.summaryData || response?.data || response;
  if (
    !taskSummary ||
    typeof taskSummary !== "object" ||
    !taskSummary.summary ||
    !Array.isArray(taskSummary.dates)
  ) {
    throw new Error("Unexpected task summary response.");
  }
  return taskSummary;
};

const unwrapTasks = (response) => {
  const tasks =
    response?.tasks ||
    response?.data?.tasks ||
    response?.data?.data?.tasks;
  if (
    response?.success === false ||
    response?.data?.success === false ||
    !Array.isArray(tasks)
  ) {
    throw new Error(
      response?.message ||
        response?.data?.message ||
        "Unexpected coordinator tasks response.",
    );
  }
  return tasks;
};

const unwrapLeadGeneratorSubmissions = (response) => {
  const data = response?.data ?? response;
  const leads = [
    Array.isArray(data) ? data : null,
    data?.submissions,
    data?.leadGeneratorSubmissions,
    data?.leads,
    data?.data,
    data?.data?.submissions,
    data?.data?.leadGeneratorSubmissions,
    data?.data?.leads,
    response?.submissions,
    response?.leadGeneratorSubmissions,
    response?.leads,
    response?.data?.submissions,
    response?.data?.data?.submissions,
  ].find(Array.isArray);
  if (
    response?.success === false ||
    response?.data?.success === false ||
    !Array.isArray(leads)
  ) {
    throw new Error(
      response?.message ||
        response?.data?.message ||
        "Unexpected lead generator submissions response.",
    );
  }
  return leads;
};

const getTaskRecords = (dashboard) =>
  [
    dashboard?.tasks,
    dashboard?.monthlyTasks,
    dashboard?.submissions,
    dashboard?.taskSubmissions,
  ].find(Array.isArray) || [];

const getNumericValue = (sources, keys) => {
  for (const source of sources) {
    if (!source || typeof source !== "object") continue;
    for (const key of keys) {
      const value = source[key];
      if (value === null || value === undefined || value === "") continue;
      const number = Number(value);
      if (Number.isFinite(number)) return number;
    }
  }
  return null;
};

const getTaskStatus = (task) =>
  String(
    task?.approvalStatus || task?.reviewStatus || task?.status || "pending",
  ).toLowerCase();

const getDashboardMetrics = (dashboard, taskSummary) => {
  const taskRecords = Array.isArray(taskSummary?.dates)
    ? taskSummary.dates.flatMap((dateGroup) =>
        Array.isArray(dateGroup?.tasks) ? dateGroup.tasks : [],
      )
    : getTaskRecords(dashboard);
  const sources = [
    taskSummary?.summary,
    dashboard?.monthlyTaskCounts,
    dashboard?.monthlyStats,
    dashboard?.taskCounts,
    dashboard?.taskSummary,
    dashboard?.summary,
    dashboard?.stats,
    dashboard,
  ];
  const countByStatus = (status) =>
    taskRecords.filter((task) => getTaskStatus(task) === status).length;
  const total =
    getNumericValue(sources, [
      "totalSubmittedTasks",
      "totalSubmitted",
      "tasksSubmitted",
      "totalTasks",
      "submittedTasks",
      "total",
    ]) ?? (taskRecords.length ? taskRecords.length : null);
  const approved =
    getNumericValue(sources, [
      "approvedTasks",
      "tasksApproved",
      "totalApprovedTasks",
      "approvedCount",
      "approved",
    ]) ?? (taskRecords.length ? countByStatus("approved") : null);
  const pending =
    getNumericValue(sources, [
      "pendingTasks",
      "tasksPending",
      "totalPendingTasks",
      "pendingCount",
      "pending",
    ]) ?? (taskRecords.length ? countByStatus("pending") : null);
  const rejected =
    getNumericValue(sources, [
      "rejectedTasks",
      "tasksRejected",
      "totalRejectedTasks",
      "rejectedCount",
      "rejected",
    ]) ?? (taskRecords.length ? countByStatus("rejected") : null);
  const responseRate = getNumericValue(sources, ["successRate"]);
  const successRate =
    total !== null && approved !== null
      ? total > 0
        ? Math.min(100, Math.round((approved / total) * 100))
        : 0
      : responseRate === null
        ? null
        : Math.min(100, Math.max(0, responseRate));

  return { total, approved, pending, rejected, successRate, taskRecords };
};

const getSalaryDetails = (dashboard) => {
  const salary =
    dashboard?.currentSalary ||
    dashboard?.latestSalary ||
    dashboard?.salaryDetails ||
    dashboard?.salary;
  if (typeof salary === "number" || typeof salary === "string") {
    return { ...dashboard, amount: salary };
  }
  if (salary && typeof salary === "object") {
    return { ...dashboard, ...salary };
  }
  return dashboard?.amount !== undefined ||
    dashboard?.formattedAmount !== undefined
    ? dashboard
    : null;
};

const formatCurrency = (formattedValue, value) => {
  if (typeof formattedValue === "string" && formattedValue.trim()) {
    return formattedValue;
  }
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `₹ ${amount.toLocaleString("en-IN")}`
    : "—";
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-IN", {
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
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
};

const formatMonth = (value) => {
  if (!value) return "Selected month";
  const [year, month] = value.split("-").map(Number);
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

const getMeetingStatusLabel = (status) =>
  status
    ? String(status)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Pending";

const getMeetingStatusStyle = (status) => {
  if (status === "successful") return "bg-emerald-50 text-emerald-700";
  if (status === "rejected") return "bg-rose-50 text-rose-700";
  return "bg-amber-50 text-amber-700";
};

const getSubmissionStatus = (lead) =>
  String(
    lead?.trainerReviewStatus ||
      lead?.reviewStatus ||
      lead?.submissionStatus ||
      lead?.status ||
      "",
  ).toLowerCase();

const isApprovedLead = (lead) => getSubmissionStatus(lead) === "approved";

const getSubmissionStatusStyle = (status) => {
  if (status === "approved") return "bg-emerald-50 text-emerald-700";
  if (status === "rejected") return "bg-rose-50 text-rose-700";
  return "bg-amber-50 text-amber-700";
};

const MeetingCoordinatorDashboard = () => {
  const navigate = useNavigate();
  const screenshotInputRef = useRef(null);
  const [coordinator] = useState(getStoredCoordinator);
  const [month, setMonth] = useState(getCurrentIndiaMonth);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dashboard, setDashboard] = useState(null);
  const [taskSummary, setTaskSummary] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [leadSubmissions, setLeadSubmissions] = useState([]);
  const [taskStatusFilter, setTaskStatusFilter] = useState("all");
  const [submissionStatusFilter, setSubmissionStatusFilter] = useState("all");
  const [submissionMonth, setSubmissionMonth] = useState("");
  const [meetingStatusFilter, setMeetingStatusFilter] = useState("all");
  const [leadSubmissionsPage, setLeadSubmissionsPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [taskSummaryLoading, setTaskSummaryLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [leadSubmissionsLoading, setLeadSubmissionsLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [taskSummaryError, setTaskSummaryError] = useState("");
  const [tasksError, setTasksError] = useState("");
  const [leadSubmissionsError, setLeadSubmissionsError] = useState("");
  const [leadMeetingStatusById, setLeadMeetingStatusById] = useState({});
  const [leadScreenshotById, setLeadScreenshotById] = useState({});
  const [leadReplacementScreenshotById, setLeadReplacementScreenshotById] =
    useState({});
  const [leadUpdateLoadingId, setLeadUpdateLoadingId] = useState(null);
  const [leadUpdateErrors, setLeadUpdateErrors] = useState({});
  const [leadUpdateMessages, setLeadUpdateMessages] = useState({});
  const [screenshotAction, setScreenshotAction] = useState(null);
  const [screenshotActionErrors, setScreenshotActionErrors] = useState({});
  const [screenshotActionMessages, setScreenshotActionMessages] = useState({});
  const [taskDate, setTaskDate] = useState(getIndiaDateString);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [screenshot, setScreenshot] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");

  useEffect(() => {
    let active = true;
    getMeetingCoordinatorDashboard(month)
      .then((response) => {
        if (!active) return;
        setDashboard(unwrapDashboard(response));
        setDashboardError("");
      })
      .catch((error) => {
        if (active) {
          setDashboard(null);
          setDashboardError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load coordinator dashboard.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    getMeetingCoordinatorTaskSummary(month)
      .then((response) => {
        if (!active) return;
        setTaskSummary(unwrapTaskSummary(response));
        setTaskSummaryError("");
      })
      .catch((error) => {
        if (active) {
          setTaskSummary(null);
          setTaskSummaryError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load task summary.",
          );
        }
      })
      .finally(() => {
        if (active) setTaskSummaryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [month, refreshKey]);

  useEffect(() => {
    let active = true;
    getMeetingCoordinatorTasks({
      month,
      status: taskStatusFilter,
    })
      .then((response) => {
        if (!active) return;
        setTasks(unwrapTasks(response));
        setTasksError("");
      })
      .catch((error) => {
        if (!active) return;
        setTasks([]);
        setTasksError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load coordinator tasks.",
        );
      })
      .finally(() => {
        if (active) setTasksLoading(false);
      });

    return () => {
      active = false;
    };
  }, [month, refreshKey, taskStatusFilter]);

  useEffect(() => {
    let active = true;
    getMeetingCoordinatorLeadGeneratorSubmissions({
      month: submissionMonth,
      status: submissionStatusFilter,
    })
      .then((response) => {
        if (!active) return;
        const leads = unwrapLeadGeneratorSubmissions(response);
        setLeadSubmissions(
          meetingStatusFilter === "all"
            ? leads
            : meetingStatusFilter === "pending"
              ? leads.filter((lead) => !lead.meetingStatus)
              : leads.filter(
                  (lead) => lead.meetingStatus === meetingStatusFilter,
                ),
        );
        setLeadSubmissionsError("");
      })
      .catch((error) => {
        if (!active) return;
        setLeadSubmissions([]);
        setLeadSubmissionsError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load lead generator submissions.",
        );
      })
      .finally(() => {
        if (active) setLeadSubmissionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey, submissionMonth, submissionStatusFilter, meetingStatusFilter]);

  const metrics = useMemo(
    () => getDashboardMetrics(dashboard, taskSummary),
    [dashboard, taskSummary],
  );
  const taskDateGroups = useMemo(
    () =>
      Array.isArray(taskSummary?.dates)
        ? [...taskSummary.dates].sort((a, b) =>
            String(b?.date || "").localeCompare(String(a?.date || "")),
          )
        : [],
    [taskSummary],
  );
  const metricsLoading = loading || taskSummaryLoading;
  const leadSubmissionsPageCount = Math.max(
    1,
    Math.ceil(leadSubmissions.length / LEAD_SUBMISSIONS_PAGE_SIZE),
  );
  const currentSubmissionsPage = Math.min(
    leadSubmissionsPage,
    leadSubmissionsPageCount,
  );
  const visibleLeadSubmissions = leadSubmissions.slice(
    (currentSubmissionsPage - 1) * LEAD_SUBMISSIONS_PAGE_SIZE,
    currentSubmissionsPage * LEAD_SUBMISSIONS_PAGE_SIZE,
  );
  const salary = useMemo(() => getSalaryDetails(dashboard), [dashboard]);
  const coordinatorName =
    dashboard?.profile?.name ||
    dashboard?.coordinator?.name ||
    coordinator?.name ||
    coordinator?.fullName ||
    "Meeting Coordinator";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("accountType");
    localStorage.removeItem("meetingCoordinator");
    navigate("/meeting-coordinator-login", { replace: true });
  };

  const handleMonthChange = (event) => {
    const value = event.target.value;
    if (!value) return;
    setMonth(value);
    setDashboard(null);
    setTaskSummary(null);
    setTasks([]);
    setDashboardError("");
    setTaskSummaryError("");
    setTasksError("");
    setLoading(true);
    setTaskSummaryLoading(true);
    setTasksLoading(true);
  };

  const handleRefresh = () => {
    setLoading(true);
    setTaskSummaryLoading(true);
    setTasksLoading(true);
    setLeadSubmissionsLoading(true);
    setDashboardError("");
    setTaskSummaryError("");
    setTasksError("");
    setLeadSubmissionsError("");
    setRefreshKey((current) => current + 1);
  };

  const handleTaskStatusFilterChange = (event) => {
    setTaskStatusFilter(event.target.value);
    setTasksLoading(true);
    setTasksError("");
  };

  const handleMeetingStatusFilterChange = (event) => {
    setMeetingStatusFilter(event.target.value);
    setLeadSubmissionsPage(1);
    setLeadSubmissionsLoading(true);
    setLeadSubmissionsError("");
  };

  const handleSubmissionStatusFilterChange = (event) => {
    setSubmissionStatusFilter(event.target.value);
    setLeadSubmissionsPage(1);
    setLeadSubmissionsLoading(true);
    setLeadSubmissionsError("");
  };

  const handleClearSubmissionMonth = () => {
    setSubmissionMonth("");
    setLeadSubmissionsPage(1);
    setLeadSubmissionsLoading(true);
    setLeadSubmissionsError("");
  };

  const handleLeadMeetingStatusUpdate = async (event, lead) => {
    event.preventDefault();
    const leadId = lead._id;
    if (!isApprovedLead(lead)) {
      setLeadUpdateErrors((current) => ({
        ...current,
        [leadId]: "Meeting status can only be updated for approved leads.",
      }));
      return;
    }
    const meetingStatus =
      leadMeetingStatusById[leadId] || lead.meetingStatus || "";
    const leadScreenshot = leadScreenshotById[leadId];
    setLeadUpdateErrors((current) => ({ ...current, [leadId]: "" }));
    setLeadUpdateMessages((current) => ({ ...current, [leadId]: "" }));

    if (!["in_discussion", "rejected", "successful"].includes(meetingStatus)) {
      setLeadUpdateErrors((current) => ({
        ...current,
        [leadId]: "Select a valid meeting status.",
      }));
      return;
    }
    if (leadScreenshot && !leadScreenshot.type.startsWith("image/")) {
      setLeadUpdateErrors((current) => ({
        ...current,
        [leadId]: "Please select a valid image screenshot.",
      }));
      return;
    }

    setLeadUpdateLoadingId(leadId);
    try {
      const response = await updateMeetingCoordinatorLeadStatus({
        leadId,
        meetingStatus,
        screenshot: leadScreenshot,
      });
      if (response?.success === false || response?.data?.success === false) {
        throw new Error(
          response.message ||
            response?.data?.message ||
            "Unable to update meeting status.",
        );
      }
      const updatedLead =
        response?.data?.data || response?.data || response;
      if (!updatedLead || typeof updatedLead !== "object") {
        throw new Error("Unexpected meeting status update response.");
      }

      setLeadSubmissions((current) =>
        current
          .map((item) =>
            item._id === leadId
              ? {
                  ...item,
                  ...updatedLead,
                  meetingStatus:
                    updatedLead.meetingStatus || meetingStatus,
                  meetingStatusScreenshotUrl:
                    updatedLead.meetingStatusScreenshotUrl ||
                    item.meetingStatusScreenshotUrl,
                  meetingStatusUpdatedAt:
                    updatedLead.meetingStatusUpdatedAt ||
                    new Date().toISOString(),
                }
              : item,
          )
          .filter(
            (item) =>
              meetingStatusFilter === "all" ||
              (meetingStatusFilter === "pending"
                ? !item.meetingStatus
                : item.meetingStatus === meetingStatusFilter),
          ),
      );
      setLeadMeetingStatusById((current) => ({
        ...current,
        [leadId]: updatedLead.meetingStatus || meetingStatus,
      }));
      setLeadScreenshotById((current) => ({ ...current, [leadId]: null }));
      setLeadUpdateMessages((current) => ({
        ...current,
        [leadId]:
          response?.message ||
          response?.data?.message ||
          "Meeting status updated successfully.",
      }));
    } catch (error) {
      setLeadUpdateErrors((current) => ({
        ...current,
        [leadId]:
          error.response?.data?.message ||
          error.message ||
          "Unable to update meeting status.",
      }));
    } finally {
      setLeadUpdateLoadingId(null);
    }
  };

  const handleLeadScreenshotReplace = async (lead) => {
    const leadId = lead._id;
    if (!isApprovedLead(lead)) return;
    const screenshotFile = leadReplacementScreenshotById[leadId];
    setScreenshotActionErrors((current) => ({ ...current, [leadId]: "" }));
    setScreenshotActionMessages((current) => ({ ...current, [leadId]: "" }));

    if (!screenshotFile || !screenshotFile.type.startsWith("image/")) {
      setScreenshotActionErrors((current) => ({
        ...current,
        [leadId]: "Select a valid image to replace the screenshot.",
      }));
      return;
    }

    setScreenshotAction({ leadId, type: "replace" });
    try {
      const response = await replaceMeetingCoordinatorLeadScreenshot({
        leadId,
        screenshot: screenshotFile,
      });
      if (response?.success === false || response?.data?.success === false) {
        throw new Error(
          response.message ||
            response?.data?.message ||
            "Unable to replace meeting screenshot.",
        );
      }
      const updatedLead =
        response?.data?.data || response?.data || response;
      if (
        !updatedLead ||
        typeof updatedLead !== "object" ||
        !("_id" in updatedLead)
      ) {
        throw new Error("Unexpected screenshot replacement response.");
      }
      setLeadSubmissions((current) =>
        current.map((item) =>
          item._id === leadId
            ? {
                ...item,
                ...updatedLead,
                meetingStatusScreenshotUrl:
                  updatedLead.meetingStatusScreenshotUrl ||
                  item.meetingStatusScreenshotUrl,
              }
            : item,
        ),
      );
      setLeadReplacementScreenshotById((current) => ({
        ...current,
        [leadId]: null,
      }));
      setScreenshotActionMessages((current) => ({
        ...current,
        [leadId]:
          response?.message ||
          response?.data?.message ||
          "Screenshot replaced successfully.",
      }));
    } catch (error) {
      setScreenshotActionErrors((current) => ({
        ...current,
        [leadId]:
          error.response?.data?.message ||
          error.message ||
          "Unable to replace meeting screenshot.",
      }));
    } finally {
      setScreenshotAction(null);
    }
  };

  const handleLeadScreenshotRemove = async (lead) => {
    const leadId = lead._id;
    if (!isApprovedLead(lead)) return;
    if (!lead.meetingStatusScreenshotUrl) return;
    if (
      !window.confirm(
        "Remove this meeting screenshot? The meeting status will stay unchanged.",
      )
    ) {
      return;
    }

    setScreenshotActionErrors((current) => ({ ...current, [leadId]: "" }));
    setScreenshotActionMessages((current) => ({ ...current, [leadId]: "" }));
    setScreenshotAction({ leadId, type: "remove" });
    try {
      const response = await removeMeetingCoordinatorLeadScreenshot(leadId);
      if (response?.success === false || response?.data?.success === false) {
        throw new Error(
          response.message ||
            response?.data?.message ||
            "Unable to remove meeting screenshot.",
        );
      }
      const updatedLead =
        response?.data?.data || response?.data || response;
      if (
        !updatedLead ||
        typeof updatedLead !== "object" ||
        !("_id" in updatedLead)
      ) {
        throw new Error("Unexpected screenshot removal response.");
      }
      setLeadSubmissions((current) =>
        current.map((item) =>
          item._id === leadId
            ? {
                ...item,
                ...updatedLead,
                meetingStatusScreenshotUrl: null,
              }
            : item,
        ),
      );
      setLeadReplacementScreenshotById((current) => ({
        ...current,
        [leadId]: null,
      }));
      setScreenshotActionMessages((current) => ({
        ...current,
        [leadId]:
          response?.message ||
          response?.data?.message ||
          "Screenshot removed successfully.",
      }));
    } catch (error) {
      setScreenshotActionErrors((current) => ({
        ...current,
        [leadId]:
          error.response?.data?.message ||
          error.message ||
          "Unable to remove meeting screenshot.",
      }));
    } finally {
      setScreenshotAction(null);
    }
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");
    setSubmitMessage("");
    if (!taskDate || !title.trim() || !description.trim()) {
      setSubmitError("Enter a task date, title and description.");
      return;
    }
    if (!screenshot || !screenshot.type.startsWith("image/")) {
      setSubmitError("Please attach a valid image screenshot.");
      return;
    }

    setUploading(true);
    try {
      const response = await submitMeetingCoordinatorTask({
        taskDate,
        title: title.trim(),
        description: description.trim(),
        screenshot,
      });
      const result =
        response?.data?.data || response?.data || response;
      if (result?.success === false) {
        throw new Error(result.message || "Unable to submit task.");
      }

      setSubmitMessage(
        result?.message ||
          "Task submitted successfully and is awaiting approval.",
      );
      setTitle("");
      setDescription("");
      setScreenshot(null);
      if (screenshotInputRef.current) screenshotInputRef.current.value = "";

      const taskMonth = taskDate.slice(0, 7);
      if (taskMonth !== month) {
        setMonth(taskMonth);
        setDashboard(null);
        setTaskSummary(null);
        setTasks([]);
        setDashboardError("");
        setTaskSummaryError("");
        setTasksError("");
        setLoading(true);
        setTaskSummaryLoading(true);
        setTasksLoading(true);
      } else {
        handleRefresh();
      }
    } catch (error) {
      setSubmitError(
        error.response?.data?.message ||
          error.message ||
          "Unable to submit task. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  };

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
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <ClientPromisesBoard
          role="coordinator"
          title="Active Client Promises"
          compact
        />
        <FollowUpSheet canAdd />
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
              Monthly overview
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Meeting Coordinator Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track task approvals, productivity and salary in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <span className="sr-only">Select dashboard month</span>
              <input
                type="month"
                value={month}
                onChange={handleMonthChange}
                aria-label="Select dashboard month"
                className="bg-transparent text-sm font-medium text-slate-700 outline-none"
              />
            </label>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              aria-label="Refresh dashboard"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading || taskSummaryLoading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </section>

        {dashboardError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {dashboardError}
          </div>
        )}

        <section className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
          <article className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-700 to-blue-800 p-5 text-white shadow-lg shadow-indigo-900/10 sm:p-7">
            <div
              aria-hidden="true"
              className="coordinator-glow pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-cyan-300/30 blur-3xl"
            />
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-indigo-100">
                  <TrendingUp className="h-5 w-5" />
                  <p className="text-sm font-semibold">Monthly productivity</p>
                </div>
                <p className="mt-4 text-5xl font-extrabold tracking-tight tabular-nums">
                  {metricsLoading
                    ? "—"
                    : metrics.successRate === null
                      ? "—"
                      : `${metrics.successRate}%`}
                </p>
                <p className="mt-2 text-sm text-indigo-100">
                  Approved tasks ÷ total submitted tasks
                </p>
                <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formatMonth(month)}
                </p>
              </div>
              <div className="w-full max-w-xs">
                <div className="mb-2 flex items-center justify-between text-xs text-indigo-100">
                  <span>Approval rate</span>
                  <span>
                    {metricsLoading || metrics.successRate === null
                      ? "—"
                      : `${metrics.successRate}%`}
                  </span>
                </div>
                <div
                  className="h-3 overflow-hidden rounded-full bg-white/20"
                  role="progressbar"
                  aria-label="Monthly task approval rate"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={metrics.successRate ?? 0}
                >
                  <div
                    className="coordinator-progress-fill h-full rounded-full bg-emerald-300"
                    style={{
                      width: `${metricsLoading ? 0 : (metrics.successRate ?? 0)}%`,
                    }}
                  />
                </div>
                <p className="mt-3 text-xs text-indigo-100">
                  {metricsLoading
                    ? "Loading monthly tasks..."
                    : `${metrics.approved ?? "—"} approved of ${metrics.total ?? "—"} submitted`}
                </p>
              </div>
            </div>
          </article>

          <article className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <Wallet className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-700">
                  Per-meeting pay
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Rate set by your administrator
                </p>
              </div>
            </div>
            {loading ? (
              <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                Loading salary...
              </div>
            ) : salary ? (
              <>
                <p className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-slate-900">
                  <span className="text-4xl font-extrabold tracking-tight">
                  {formatCurrency(
                    salary.formattedAmount || salary.formattedSalary,
                    salary.amount ?? salary.salary,
                  )}
                  </span>
                  <span className="text-base font-semibold text-slate-500">
                    / meeting
                  </span>
                </p>
                <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  Pay is shown as the full rate per meeting.
                </p>
              </>
            ) : (
              <p className="mt-6 rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                No salary record is available yet.
              </p>
            )}
          </article>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Submitted tasks",
              value: metrics.total,
              icon: Target,
              tone: "bg-sky-50 text-sky-700",
            },
            {
              label: "Approved",
              value: metrics.approved,
              icon: CheckCircle2,
              tone: "bg-emerald-50 text-emerald-700",
            },
            {
              label: "Pending review",
              value: metrics.pending,
              icon: Clock3,
              tone: "bg-amber-50 text-amber-700",
            },
            {
              label: "Rejected",
              value: metrics.rejected,
              icon: XCircle,
              tone: "bg-rose-50 text-rose-700",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-slate-500">
                    {item.label}
                  </p>
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">
                  {metricsLoading ? "—" : (item.value ?? "—")}
                </p>
              </article>
            );
          })}
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-bold text-slate-900">
                Lead generator submissions
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Review trainer decisions for all submissions and update meeting
                outcomes for approved leads.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Month
                </span>
                <input
                  type="month"
                  value={submissionMonth}
                  onChange={(event) => {
                    setSubmissionMonth(event.target.value);
                    setLeadSubmissionsPage(1);
                    setLeadSubmissionsLoading(true);
                    setLeadSubmissionsError("");
                  }}
                  aria-label="Filter submissions by month"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                />
              </label>
              <button
                type="button"
                onClick={handleClearSubmissionMonth}
                disabled={!submissionMonth}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                All months
              </button>
              <label className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Trainer review
                </span>
                <select
                  value={submissionStatusFilter}
                  onChange={handleSubmissionStatusFilterChange}
                  aria-label="Filter by trainer review status"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Meeting status
                </span>
                <select
                  value={meetingStatusFilter}
                  onChange={handleMeetingStatusFilterChange}
                  aria-label="Filter leads by meeting status"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="in_discussion">In discussion</option>
                  <option value="successful">Successful</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
            </div>
          </div>
          <div className="p-5 sm:p-6">
            {leadSubmissionsLoading ? (
              <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Loading submissions...
              </div>
            ) : leadSubmissionsError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{leadSubmissionsError}</span>
              </div>
            ) : leadSubmissions.length ? (
              <>
                <div className="grid gap-4 lg:grid-cols-2">
                  {visibleLeadSubmissions.map((lead) => {
                  const leadId = lead._id;
                  const meetingStatus =
                    leadMeetingStatusById[leadId] ??
                    lead.meetingStatus ??
                    "";
                  const selectedScreenshot = leadScreenshotById[leadId];
                  const leadGenerator =
                    (lead.leadGeneratorId &&
                    typeof lead.leadGeneratorId === "object"
                      ? lead.leadGeneratorId
                      : null) ||
                    (lead.leadGenerator &&
                    typeof lead.leadGenerator === "object"
                      ? lead.leadGenerator
                      : {});
                  const leadGeneratorName =
                    lead.leadGeneratorName ||
                    (typeof lead.leadGenerator === "string"
                      ? lead.leadGenerator
                      : "") ||
                    leadGenerator.name ||
                    leadGenerator.fullName ||
                    "—";
                  const screenshotUrl =
                    lead.screenshotUrl || lead.screenshotURL || lead.screenshot;
                  const meetingUpdatedBy = lead.meetingStatusUpdatedBy;
                  const trainerReviewer = lead.reviewedBy;
                  return (
                    <article
                      key={leadId}
                      className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="break-words text-sm font-bold text-slate-900">
                            {lead.title || "Lead submission"}
                          </h3>
                          <p className="mt-1 text-[11px] text-slate-500">
                            Lead ID: {leadId}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${getSubmissionStatusStyle(getSubmissionStatus(lead))}`}
                          aria-label={`Trainer review status: ${getMeetingStatusLabel(getSubmissionStatus(lead))}`}
                          title="Trainer review status"
                        >
                          {getMeetingStatusLabel(getSubmissionStatus(lead))}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 rounded-xl bg-white p-3 sm:grid-cols-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Lead generator
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-800">
                            {leadGeneratorName}
                          </p>
                          {leadGenerator.email && (
                            <p className="mt-0.5 break-all text-[11px] text-slate-500">
                              {leadGenerator.email}
                            </p>
                          )}
                          {leadGenerator.phone && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {leadGenerator.phone}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Lead date
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-800">
                            {formatDate(lead.taskDate)}
                          </p>
                        </div>
                      </div>

                      {lead.description && (
                        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Lead details
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-700">
                            {lead.description}
                          </p>
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        {trainerReviewer && (
                          <span>
                            Reviewed by{" "}
                            <span className="font-semibold text-slate-700">
                              {trainerReviewer.name ||
                                trainerReviewer.email ||
                                "Trainer"}
                            </span>
                            {lead.reviewedAt
                              ? ` · ${formatDateTime(lead.reviewedAt)}`
                              : ""}
                          </span>
                        )}
                      </div>
                      {typeof screenshotUrl === "string" && screenshotUrl && (
                        <div className="mt-3">
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Lead screenshot
                          </p>
                          <img
                            src={screenshotUrl}
                            alt={`Lead screenshot for ${lead.title || "lead submission"}`}
                            loading="lazy"
                            className="max-h-64 w-full rounded-xl border border-slate-200 bg-white object-contain"
                          />
                        </div>
                      )}
                      {lead.reviewComment && (
                        <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-slate-600">
                          <span className="font-semibold text-slate-700">
                            Trainer comment:{" "}
                          </span>
                          {lead.reviewComment}
                        </p>
                      )}

                      {isApprovedLead(lead) ? (
                        <>
                      <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-indigo-800">
                            Meeting outcome
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${getMeetingStatusStyle(lead.meetingStatus)}`}
                          >
                            {getMeetingStatusLabel(lead.meetingStatus)}
                          </span>
                        </div>
                        {lead.meetingStatusUpdatedAt ? (
                          <p className="mt-2 text-[11px] text-slate-600">
                            Updated{" "}
                            {formatDateTime(lead.meetingStatusUpdatedAt)}
                            {meetingUpdatedBy?.name
                              ? ` by ${meetingUpdatedBy.name}`
                              : ""}
                            {meetingUpdatedBy?.email
                              ? ` · ${meetingUpdatedBy.email}`
                              : ""}
                            {meetingUpdatedBy?.role
                              ? ` · ${meetingUpdatedBy.role}`
                              : ""}
                          </p>
                        ) : (
                          <p className="mt-2 text-[11px] text-slate-500">
                            No meeting outcome recorded yet.
                          </p>
                        )}
                        {lead.meetingStatusScreenshotUrl && (
                          <div className="mt-3">
                            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                              Meeting screenshot
                            </p>
                            <img
                              src={lead.meetingStatusScreenshotUrl}
                              alt={`Meeting screenshot for ${lead.title || "approved lead"}`}
                              loading="lazy"
                              className="max-h-64 w-full rounded-xl border border-indigo-100 bg-white object-contain"
                            />
                          </div>
                        )}
                        <div className="mt-3 space-y-3 border-t border-indigo-100 pt-3">
                          <label className="block space-y-1.5">
                            <span className="text-xs font-semibold text-slate-700">
                              Replace screenshot without changing status
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(event) => {
                                const file = event.target.files?.[0] || null;
                                setLeadReplacementScreenshotById((current) => ({
                                  ...current,
                                  [leadId]: file,
                                }));
                                event.target.value = "";
                              }}
                              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                            />
                            {leadReplacementScreenshotById[leadId] && (
                              <span className="block truncate text-[11px] text-slate-500">
                                {leadReplacementScreenshotById[leadId].name}
                              </span>
                            )}
                          </label>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleLeadScreenshotReplace(lead)}
                              disabled={
                                !leadReplacementScreenshotById[leadId] ||
                                Boolean(screenshotAction)
                              }
                              className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {screenshotAction?.leadId === leadId &&
                              screenshotAction.type === "replace"
                                ? "Replacing..."
                                : "Replace screenshot"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLeadScreenshotRemove(lead)}
                              disabled={
                                !lead.meetingStatusScreenshotUrl ||
                                Boolean(screenshotAction)
                              }
                              className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {screenshotAction?.leadId === leadId &&
                              screenshotAction.type === "remove"
                                ? "Removing..."
                                : "Remove screenshot"}
                            </button>
                          </div>
                          {screenshotActionErrors[leadId] && (
                            <p role="alert" className="text-xs text-rose-600">
                              {screenshotActionErrors[leadId]}
                            </p>
                          )}
                          {screenshotActionMessages[leadId] && (
                            <p role="status" className="text-xs text-emerald-700">
                              {screenshotActionMessages[leadId]}
                            </p>
                          )}
                        </div>
                      </div>

                      <form
                        onSubmit={(event) =>
                          handleLeadMeetingStatusUpdate(event, lead)
                        }
                        className="mt-4 space-y-3 border-t border-slate-200 pt-4"
                      >
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-600">
                            Update meeting status
                          </span>
                          <select
                            value={meetingStatus}
                            onChange={(event) =>
                              setLeadMeetingStatusById((current) => ({
                                ...current,
                                [leadId]: event.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                          >
                            <option value="">Select a status</option>
                            <option value="in_discussion">In discussion</option>
                            <option value="successful">Successful</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-600">
                            Screenshot for this status update (optional)
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(event) =>
                              setLeadScreenshotById((current) => ({
                                ...current,
                                [leadId]: event.target.files?.[0] || null,
                              }))
                            }
                            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                          />
                          {selectedScreenshot && (
                            <span className="block truncate text-[11px] text-slate-500">
                              {selectedScreenshot.name}
                            </span>
                          )}
                        </label>
                        {leadUpdateErrors[leadId] && (
                          <p role="alert" className="text-xs text-rose-600">
                            {leadUpdateErrors[leadId]}
                          </p>
                        )}
                        {leadUpdateMessages[leadId] && (
                          <p role="status" className="text-xs text-emerald-700">
                            {leadUpdateMessages[leadId]}
                          </p>
                        )}
                        <button
                          type="submit"
                          disabled={leadUpdateLoadingId === leadId}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {leadUpdateLoadingId === leadId ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          Save meeting status
                        </button>
                      </form>
                        </>
                      ) : (
                        <p className="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-500">
                          Meeting outcome updates are available only for approved submissions.
                        </p>
                      )}
                    </article>
                  );
                  })}
                </div>
                {leadSubmissions.length > LEAD_SUBMISSIONS_PAGE_SIZE && (
                  <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-500">
                      Showing{" "}
                      {(currentSubmissionsPage - 1) *
                        LEAD_SUBMISSIONS_PAGE_SIZE +
                        1}
                      –
                      {Math.min(
                        currentSubmissionsPage * LEAD_SUBMISSIONS_PAGE_SIZE,
                        leadSubmissions.length,
                      )}{" "}
                      of {leadSubmissions.length} submissions
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setLeadSubmissionsPage((current) =>
                            Math.max(1, current - 1),
                          )
                        }
                        disabled={currentSubmissionsPage === 1}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <span className="text-xs font-medium text-slate-600">
                        Page {currentSubmissionsPage} of{" "}
                        {leadSubmissionsPageCount}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLeadSubmissionsPage((current) =>
                            Math.min(leadSubmissionsPageCount, current + 1),
                          )
                        }
                        disabled={
                          currentSubmissionsPage === leadSubmissionsPageCount
                        }
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center">
                <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No submissions for this filter
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                Meeting log
              </p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                Submit a task update
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Add the meeting details and attach evidence for approval.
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
              <div className="grid gap-4 sm:grid-cols-[1fr_1.5fr]">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Task date
                  </span>
                  <input
                    type="date"
                    required
                    value={taskDate}
                    onChange={(event) => setTaskDate(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Meeting / task title
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Client project kickoff"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Description
                </span>
                <textarea
                  required
                  rows={4}
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Share the meeting outcome, decisions and next steps."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                />
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/50 px-3.5 py-3.5 transition hover:border-indigo-400 hover:bg-indigo-50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600">
                  {screenshot ? (
                    <FileImage className="h-5 w-5" />
                  ) : (
                    <UploadCloud className="h-5 w-5" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-700">
                    {screenshot?.name || "Upload meeting screenshot"}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    Image required for approval
                  </span>
                </span>
                <input
                  ref={screenshotInputRef}
                  type="file"
                  accept="image/*"
                  required
                  onChange={(event) =>
                    setScreenshot(event.target.files?.[0] || null)
                  }
                  className="sr-only"
                />
              </label>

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
                {uploading ? "Submitting task..." : "Submit for approval"}
              </button>
            </form>
          </article>

          <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">Task approval activity</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {formatMonth(month)}
                </p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ClipboardList className="h-5 w-5" />
              </span>
            </div>
            <div className="p-5 sm:p-6">
              {taskSummaryLoading ? (
                <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                  Loading task activity...
                </div>
              ) : taskSummaryError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{taskSummaryError}</span>
                </div>
              ) : taskDateGroups.length ? (
                <div className="space-y-5">
                  {taskDateGroups.map((dateGroup, dateIndex) => (
                    <section
                      key={dateGroup?.date || dateIndex}
                      className="overflow-hidden rounded-2xl border border-slate-200"
                    >
                      <div className="flex flex-col gap-3 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4 text-indigo-600" />
                          <h3 className="text-sm font-bold text-slate-800">
                            {formatDate(dateGroup?.date)}
                          </h3>
                        </div>
                        <div className="flex flex-wrap gap-2 text-[10px] font-semibold">
                          <span className="rounded-full bg-white px-2.5 py-1 text-slate-700">
                            {dateGroup?.totalTasks ?? dateGroup?.tasks?.length ?? 0} total
                          </span>
                          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                            {dateGroup?.pendingTasks ?? 0} pending
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                            {dateGroup?.approvedTasks ?? 0} approved
                          </span>
                          <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">
                            {dateGroup?.rejectedTasks ?? 0} rejected
                          </span>
                        </div>
                      </div>
                      <div className="space-y-3 p-3 sm:p-4">
                        {(Array.isArray(dateGroup?.tasks)
                          ? dateGroup.tasks
                          : []
                        ).map((task, taskIndex) => {
                          const status = getTaskStatus(task);
                          const reviewer =
                            typeof task?.reviewedBy === "object"
                              ? task.reviewedBy?.name ||
                                task.reviewedBy?.email ||
                                task.reviewedBy?._id
                              : task?.reviewedBy;
                          const reviewedAt = formatDateTime(task?.reviewedAt);

                          return (
                            <article
                              key={task?._id || task?.id || taskIndex}
                              className="rounded-xl border border-slate-100 bg-white p-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="break-words text-sm font-semibold text-slate-800">
                                    {task?.title || "Meeting task"}
                                  </p>
                                  <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">
                                    {task?.description || "No description provided."}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(status)}`}
                                >
                                  {status}
                                </span>
                              </div>
                              {task?.reviewComment && (
                                <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
                                  <span className="font-semibold text-slate-700">
                                    Review comment:{" "}
                                  </span>
                                  {task.reviewComment}
                                </p>
                              )}
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                                <div className="flex flex-wrap gap-x-4 gap-y-1">
                                  {reviewer && (
                                    <span>
                                      Reviewed by{" "}
                                      <span className="font-semibold text-slate-700">
                                        {reviewer}
                                      </span>
                                    </span>
                                  )}
                                  {reviewedAt && (
                                    <span>Reviewed {reviewedAt}</span>
                                  )}
                                </div>
                                {task?.screenshotUrl && (
                                  <a
                                    href={task.screenshotUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                                  >
                                    View screenshot
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center">
                  <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    No task activity for this month
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Date-wise submitted tasks and review details will appear here.
                  </p>
                </div>
              )}
            </div>
          </article>
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-bold text-slate-900">My submitted tasks</h2>
              <p className="mt-1 text-xs text-slate-500">
                {formatMonth(month)} · {tasks.length} task{tasks.length === 1 ? "" : "s"}
              </p>
            </div>
            <label className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">
                Approval status
              </span>
              <select
                value={taskStatusFilter}
                onChange={handleTaskStatusFilterChange}
                aria-label="Filter own tasks by approval status"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>
          </div>
          <div className="p-5 sm:p-6">
            {tasksLoading ? (
              <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Loading your tasks...
              </div>
            ) : tasksError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{tasksError}</span>
              </div>
            ) : tasks.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {tasks.map((task, index) => {
                  const status = getTaskStatus(task);
                  const taskScreenshot =
                    task?.screenshotUrl ||
                    (typeof task?.screenshot === "string"
                      ? task.screenshot
                      : null);
                  return (
                    <article
                      key={task?._id || task?.id || index}
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="break-words text-sm font-semibold text-slate-800">
                            {task?.title || "Meeting task"}
                          </h3>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {formatDate(
                              task?.taskDate || task?.date || task?.createdAt,
                            )}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(status)}`}
                        >
                          {status}
                        </span>
                      </div>
                      <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">
                        {task?.description || "No description provided."}
                      </p>
                      {task?.reviewComment && (
                        <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-slate-600">
                          <span className="font-semibold text-slate-700">
                            Review comment:{" "}
                          </span>
                          {task.reviewComment}
                        </p>
                      )}
                      {taskScreenshot && (
                        <a
                          href={taskScreenshot}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          View screenshot
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center">
                <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No tasks found for this filter
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default MeetingCoordinatorDashboard;
