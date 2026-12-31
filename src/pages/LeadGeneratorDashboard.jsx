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
  Clock3,
  FileImage,
  Loader2,
  LogOut,
  RefreshCw,
  Send,
  Target,
  UploadCloud,
  UsersRound,
  Wallet,
  XCircle,
} from "lucide-react";
import logo from "../assets/logo.png";
import {
  getLeadGeneratorDashboard,
  getLeadGeneratorLeads,
  getLeadGeneratorSalary,
  submitLeadGeneratorLead,
} from "../service/api/leadGenerator";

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

const getStoredLeadGenerator = () => {
  try {
    return JSON.parse(localStorage.getItem("leadGenerator") || "null");
  } catch {
    return null;
  }
};

const unwrapDashboard = (response) => {
  if (response?.success === false || response?.data?.success === false) {
    throw new Error(
      response.message ||
        response?.data?.message ||
        "Unable to load lead dashboard.",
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
    throw new Error("Unexpected lead dashboard response.");
  }
  return dashboard;
};

const findLeadRecords = (value, depth = 0) => {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object" || depth > 5) return null;

  const collectionKeys = [
    "leads",
    "recentLeads",
    "leadHistory",
    "leadTasks",
    "history",
    "tasks",
    "records",
    "results",
    "result",
    "items",
    "docs",
    "list",
  ];
  const collections = collectionKeys
    .map((key) => value[key])
    .filter(Array.isArray);
  const populatedCollection = collections.find((collection) => collection.length);
  if (populatedCollection) return populatedCollection;

  let emptyCollection = collections[0] || null;
  for (const key of [
    "data",
    "payload",
    "result",
    "response",
    ...collectionKeys,
  ]) {
    const records = findLeadRecords(value[key], depth + 1);
    if (records?.length) return records;
    if (Array.isArray(records) && !emptyCollection) {
      emptyCollection = records;
    }
  }
  return emptyCollection;
};

const unwrapLeadHistory = (response) => {
  if (
    response?.success === false ||
    response?.data?.success === false ||
    response?.data?.data?.success === false
  ) {
    throw new Error(
      response.message ||
        response?.data?.message ||
        response?.data?.data?.message ||
        "Unable to load lead history.",
    );
  }
  const records = findLeadRecords(response);
  if (!records) {
    throw new Error(
      "Lead history response did not contain a leads array. Showing recent dashboard leads when available.",
    );
  }
  return records;
};

const unwrapSalary = (response) => {
  let payload = response;
  for (let depth = 0; depth < 3; depth += 1) {
    if (payload?.success === false) {
      throw new Error(payload.message || "Unable to load salary.");
    }
    if (
      typeof payload?.hasSalary === "boolean" ||
      payload?.amount !== undefined ||
      payload?.formattedAmount !== undefined ||
      !payload?.data ||
      typeof payload.data !== "object"
    ) {
      break;
    }
    payload = payload.data;
  }
  if (payload?.success === false) {
    throw new Error(payload.message || "Unable to load salary.");
  }

  const details =
    payload?.data && typeof payload.data === "object"
      ? payload.data
      : payload;
  const hasSalary =
    typeof payload?.hasSalary === "boolean"
      ? payload.hasSalary
      : typeof details?.hasSalary === "boolean"
        ? details.hasSalary
        : details?.amount !== null && details?.amount !== undefined;

  return { hasSalary, details };
};

const getDashboardSalary = (dashboard) => {
  const salary = dashboard?.salary;
  const adminUpdatedSalary = salary?.adminUpdatedSalary;
  if (!salary || typeof salary !== "object") return null;
  const salaryAmount =
    adminUpdatedSalary &&
    typeof adminUpdatedSalary === "object"
      ? adminUpdatedSalary.amount ??
        adminUpdatedSalary.salary ??
        adminUpdatedSalary.value
      : adminUpdatedSalary;
  return {
    ...salary,
    amount: salaryAmount ?? salary.monthlyBaseSalary ?? null,
    updatedAt:
      (adminUpdatedSalary && typeof adminUpdatedSalary === "object"
        ? adminUpdatedSalary.updatedAt
        : null) || salary.updatedAt,
  };
};

const getLeadRecords = (dashboard) =>
  [
    dashboard?.leads,
    dashboard?.monthlyLeads,
    dashboard?.leadSubmissions,
    dashboard?.submissions,
    dashboard?.recentLeads,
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

const getLeadStatus = (lead) =>
  String(lead?.status || lead?.leadStatus || lead?.approvalStatus || "submitted")
    .toLowerCase()
    .replace(/_/g, " ");

const getDashboardMetrics = (dashboard) => {
  const records = getLeadRecords(dashboard);
  const earnings = dashboard?.earnings || dashboard?.data?.earnings || {};
  const sources = [
    earnings,
    dashboard?.monthly,
    dashboard?.monthlyStats,
    dashboard?.leadStats,
    dashboard?.leadSummary,
    dashboard?.summary,
    dashboard?.stats,
    dashboard,
  ];
  const countByStatus = (status) =>
    records.filter((lead) => getLeadStatus(lead) === status).length;
  const total =
    getNumericValue(sources, [
      "totalLeads",
      "submittedLeads",
      "leadsSubmitted",
      "leadCount",
      "totalSubmissions",
      "total",
    ]);
  const approved =
    getNumericValue(sources, [
      "approvedLeads",
      "leadsApproved",
      "approvedCount",
      "approved",
    ]) ?? (records.length ? countByStatus("approved") : null);
  const pending =
    getNumericValue(sources, [
      "pendingLeads",
      "leadsPending",
      "pendingCount",
      "pending",
    ]) ?? (records.length ? countByStatus("pending") : null);
  const rejected =
    getNumericValue(sources, [
      "rejectedLeads",
      "leadsRejected",
      "rejectedCount",
      "rejected",
    ]) ?? (records.length ? countByStatus("rejected") : null);

  const totalLeads =
    total ??
    (approved !== null && pending !== null && rejected !== null
      ? approved + pending + rejected
      : records.length
        ? records.length
        : null);
  const perLeadAmount = getNumericValue(
    [earnings, dashboard],
    ["perLeadAmount", "perLeadRate"],
  );
  const approvedLeadEarnings = getNumericValue([earnings], [
    "approvedLeadEarnings",
  ]);

  return {
    total: totalLeads,
    approved,
    pending,
    rejected,
    perLeadAmount,
    approvedLeadEarnings,
    records,
  };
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

const formatSalaryAmount = (formattedAmount, amount) => {
  if (typeof formattedAmount === "string" && formattedAmount.trim()) {
    return formattedAmount;
  }
  const numericAmount = Number(amount);
  return Number.isFinite(numericAmount)
    ? `₹ ${numericAmount.toLocaleString("en-IN")}`
    : "—";
};

const formatMonth = (value) => {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

const getStatusStyle = (status) => {
  if (status === "approved") return "bg-emerald-50 text-emerald-700";
  if (status === "rejected") return "bg-rose-50 text-rose-700";
  if (status === "pending") return "bg-amber-50 text-amber-700";
  return "bg-violet-50 text-violet-700";
};

const LeadGeneratorDashboard = () => {
  const navigate = useNavigate();
  const screenshotInputRef = useRef(null);
  const [leadGenerator] = useState(getStoredLeadGenerator);
  const [month, setMonth] = useState(() => getIndiaDateString().slice(0, 7));
  const [refreshKey, setRefreshKey] = useState(0);
  const [salaryRefreshKey, setSalaryRefreshKey] = useState(0);
  const [dashboard, setDashboard] = useState(null);
  const [leadHistory, setLeadHistory] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [salaryDetails, setSalaryDetails] = useState(null);
  const [salaryExists, setSalaryExists] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [salaryLoading, setSalaryLoading] = useState(true);
  const [salaryError, setSalaryError] = useState("");
  const [taskDate, setTaskDate] = useState(getIndiaDateString);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [screenshot, setScreenshot] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");

  useEffect(() => {
    let active = true;
    getLeadGeneratorDashboard(month)
      .then((response) => {
        if (!active) return;
        setDashboard(unwrapDashboard(response));
        setDashboardError("");
      })
      .catch((error) => {
        if (!active) return;
        setDashboard(null);
        setDashboardError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load lead dashboard.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [month, refreshKey]);

  useEffect(() => {
    let active = true;
    getLeadGeneratorLeads({ month, status: statusFilter })
      .then((response) => {
        if (!active) return;
        setLeadHistory(unwrapLeadHistory(response));
        setHistoryError("");
      })
      .catch((error) => {
        if (!active) return;
        setLeadHistory([]);
        setHistoryError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load lead history.",
        );
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [month, refreshKey, statusFilter]);

  useEffect(() => {
    let active = true;
    getLeadGeneratorSalary()
      .then((response) => {
        if (!active) return;
        const salary = unwrapSalary(response);
        setSalaryExists(salary.hasSalary);
        setSalaryDetails(salary.hasSalary ? salary.details : null);
        setSalaryError("");
      })
      .catch((error) => {
        if (!active) return;
        setSalaryExists(null);
        setSalaryDetails(null);
        setSalaryError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load salary.",
        );
      })
      .finally(() => {
        if (active) setSalaryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [salaryRefreshKey]);

  const metrics = useMemo(() => getDashboardMetrics(dashboard), [dashboard]);
  const dashboardSalary = useMemo(
    () => getDashboardSalary(dashboard),
    [dashboard],
  );
  const visibleSalary = useMemo(() => {
    if (salaryExists === false || (!salaryDetails && !dashboardSalary)) {
      return null;
    }
    return {
      ...(dashboardSalary || {}),
      ...(salaryDetails || {}),
      amount: salaryDetails?.amount ?? dashboardSalary?.amount,
      formattedAmount:
        salaryDetails?.formattedAmount ?? dashboardSalary?.formattedAmount,
      updatedAt: salaryDetails?.updatedAt ?? dashboardSalary?.updatedAt,
    };
  }, [dashboardSalary, salaryDetails, salaryExists]);
  const salaryBreakdown = [
    {
      label: "Monthly base",
      value: visibleSalary?.monthlyBaseSalary,
    },
    {
      label: "Monthly incentive",
      value: visibleSalary?.monthlyIncentive,
    },
    {
      label: "Estimated total",
      value: visibleSalary?.estimatedMonthlyTotal,
    },
  ].filter((item) => item.value !== null && item.value !== undefined);
  const dashboardRecentLeads = useMemo(
    () => (Array.isArray(dashboard?.recentLeads) ? dashboard.recentLeads : []),
    [dashboard],
  );
  const visibleLeadHistory = useMemo(() => {
    const records =
      statusFilter === "all"
        ? [...leadHistory, ...dashboardRecentLeads]
        : leadHistory;
    const seenIds = new Set();
    return records.filter((lead) => {
      const id = lead?._id || lead?.id;
      if (!id) return true;
      if (seenIds.has(String(id))) return false;
      seenIds.add(String(id));
      return true;
    }).sort((a, b) =>
      String(b?.taskDate || b?.createdAt || "").localeCompare(
        String(a?.taskDate || a?.createdAt || ""),
      ),
    );
  }, [dashboardRecentLeads, leadHistory, statusFilter]);
  const profile = dashboard?.profile || leadGenerator || {};
  const productivity = dashboard?.productivity || {};
  const rateSetBy = dashboard?.rateSetBy;
  const leadGeneratorName =
    dashboard?.profile?.name ||
    dashboard?.leadGenerator?.name ||
    leadGenerator?.name ||
    leadGenerator?.fullName ||
    "Lead Generator";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("accountType");
    localStorage.removeItem("leadGenerator");
    navigate("/lead-generator-login", { replace: true });
  };

  const handleMonthChange = (event) => {
    const value = event.target.value;
    if (!value) return;
    setMonth(value);
    setDashboard(null);
    setLeadHistory([]);
    setDashboardError("");
    setHistoryError("");
    setLoading(true);
    setHistoryLoading(true);
  };

  const handleRefresh = () => {
    setLoading(true);
    setHistoryLoading(true);
    setDashboardError("");
    setHistoryError("");
    setRefreshKey((current) => current + 1);
    setSalaryLoading(true);
    setSalaryError("");
    setSalaryRefreshKey((current) => current + 1);
  };

  const handleSalaryRefresh = () => {
    setSalaryLoading(true);
    setSalaryError("");
    setSalaryRefreshKey((current) => current + 1);
  };

  const handleStatusFilterChange = (event) => {
    setStatusFilter(event.target.value);
    setLeadHistory([]);
    setHistoryError("");
    setHistoryLoading(true);
  };

  const handleLeadSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");
    setSubmitMessage("");
    if (!taskDate || !title.trim() || !description.trim()) {
      setSubmitError("Enter a date, lead title and description.");
      return;
    }
    if (!screenshot || !screenshot.type.startsWith("image/")) {
      setSubmitError("Please attach a valid image screenshot.");
      return;
    }

    setUploading(true);
    try {
      const response = await submitLeadGeneratorLead({
        taskDate,
        title: title.trim(),
        description: description.trim(),
        screenshot,
      });
      const result = response?.data?.data || response?.data || response;
      if (
        response?.success === false ||
        response?.data?.success === false ||
        result?.success === false
      ) {
        throw new Error(
          response?.message ||
            response?.data?.message ||
            result?.message ||
            "Unable to upload lead.",
        );
      }

      setSubmitMessage(
        response?.message ||
          response?.data?.message ||
          result?.message ||
          "Lead update submitted successfully.",
      );
      setTitle("");
      setDescription("");
      setScreenshot(null);
      if (screenshotInputRef.current) screenshotInputRef.current.value = "";

      const taskMonth = taskDate.slice(0, 7);
      if (taskMonth !== month) {
        setMonth(taskMonth);
        setDashboard(null);
        setLeadHistory([]);
        setDashboardError("");
        setHistoryError("");
        setLoading(true);
        setHistoryLoading(true);
      } else {
        handleRefresh();
      }
    } catch (error) {
      setSubmitError(
        error.response?.data?.message ||
          error.message ||
          "Unable to upload lead. Please try again.",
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
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600">
                Lead Generator workspace
              </p>
              <p className="truncate text-sm font-semibold text-slate-900">
                {leadGeneratorName}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
          <NotificationBell />
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Log out</span>
          </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <MySubtasks />
        <MyAttendance />
        <MyDocuments />
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">
              Monthly overview
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Lead Generator Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Capture lead updates and track your monthly submissions.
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
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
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

        <section className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
          <article className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-violet-700 via-indigo-700 to-blue-800 p-5 text-white shadow-lg shadow-indigo-900/10 sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-cyan-300/25 blur-3xl"
            />
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-indigo-100">
                  <UsersRound className="h-5 w-5" />
                  <p className="text-sm font-semibold">Your lead activity</p>
                </div>
                <p className="mt-4 text-5xl font-extrabold tracking-tight tabular-nums">
                  {loading ? "—" : (metrics.total ?? "—")}
                </p>
                <p className="mt-2 text-sm text-indigo-100">
                  Leads submitted in {formatMonth(month)}
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                  <Target className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs text-indigo-100">Selected period</p>
                  <p className="mt-0.5 font-bold">{formatMonth(month)}</p>
                </div>
              </div>
            </div>
          </article>

          <article className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Wallet className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-700">
                    Your salary
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Latest salary set by your administrator
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSalaryRefresh}
                disabled={salaryLoading}
                aria-label="Refresh salary"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${salaryLoading ? "animate-spin" : ""}`}
                />
              </button>
            </div>
            {salaryLoading && !visibleSalary ? (
              <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                Loading salary...
              </div>
            ) : visibleSalary ? (
              <>
                <p className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-slate-900">
                  <span className="text-4xl font-extrabold tracking-tight">
                    {formatSalaryAmount(
                      visibleSalary.formattedAmount,
                      visibleSalary.amount ??
                        visibleSalary.salary ??
                        visibleSalary.value,
                    )}
                  </span>
                </p>
                {visibleSalary.updatedAt && (
                  <p className="mt-2 text-xs text-slate-500">
                    Updated {formatDateTime(visibleSalary.updatedAt)}
                  </p>
                )}
                {salaryBreakdown.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
                    {salaryBreakdown.map((item) => (
                        <div key={item.label} className="min-w-0">
                          <p className="text-[10px] font-semibold text-slate-500">
                            {item.label}
                          </p>
                          <p className="mt-1 break-words text-xs font-bold text-slate-800">
                            {formatSalaryAmount(null, item.value)}
                          </p>
                        </div>
                    ))}
                  </div>
                )}
                {salaryError && (
                  <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                    Could not refresh salary. Showing the dashboard salary
                    record.
                  </p>
                )}
              </>
            ) : salaryExists === false ? (
              <p className="mt-5 rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                No salary has been assigned by your administrator yet.
              </p>
            ) : salaryError ? (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
              >
                {salaryError}
              </p>
            ) : (
              <p className="mt-5 rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                No salary record is available yet.
              </p>
            )}
          </article>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total leads",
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
              label: "Pending",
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
                  {loading ? "—" : (item.value ?? "—")}
                </p>
              </article>
            );
          })}
        </section>

        <section className="grid gap-4 md:grid-cols-[1.25fr_0.75fr]">
          <article className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 to-teal-700 p-5 text-white shadow-lg shadow-emerald-900/10 sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-lime-200/20 blur-3xl"
            />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-100">
                  Approved lead earnings
                </p>
                <p className="mt-3 text-3xl font-extrabold tabular-nums sm:text-4xl">
                  {loading
                    ? "—"
                    : formatSalaryAmount(null, metrics.approvedLeadEarnings)}
                </p>
                <p className="mt-2 text-xs leading-5 text-emerald-100">
                  Only approved leads count toward earnings. Pending and
                  rejected leads are excluded.
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <Wallet className="h-5 w-5" />
              </span>
            </div>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <Target className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Per-lead rate
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {loading
                    ? "—"
                    : formatSalaryAmount(null, metrics.perLeadAmount)}
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-500">
              Earnings use each approved lead&apos;s rate at submission.
            </p>
            {rateSetBy && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Rate set by
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {rateSetBy.name || "Administrator"}
                </p>
                {rateSetBy.email && (
                  <p className="mt-0.5 break-all text-[11px] text-slate-500">
                    {rateSetBy.email}
                  </p>
                )}
              </div>
            )}
          </article>
        </section>

        <section className="grid items-start gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              {profile.profilePhoto ? (
                <img
                  src={profile.profilePhoto}
                  alt={`${leadGeneratorName} profile`}
                  className="h-14 w-14 rounded-2xl object-cover"
                />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-lg font-bold text-violet-700">
                  {leadGeneratorName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-violet-600">
                  Account profile
                </p>
                <h2 className="mt-1 truncate text-lg font-bold text-slate-900">
                  {leadGeneratorName}
                </h2>
                {profile.role && (
                  <p className="text-xs capitalize text-slate-500">
                    {String(profile.role).replace(/_/g, " ")}
                  </p>
                )}
              </div>
            </div>
            <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              {[
                { label: "Email", value: profile.email },
                { label: "Phone", value: profile.phone },
                { label: "Designation", value: profile.designation },
                { label: "Department", value: profile.department },
                {
                  label: "Account created",
                  value: formatDateTime(profile.createdAt),
                },
              ]
                .filter((item) => item.value)
                .map((item) => (
                  <div key={item.label} className="min-w-0">
                    <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      {item.label}
                    </dt>
                    <dd className="mt-1 break-words text-xs font-medium text-slate-700">
                      {item.value}
                    </dd>
                  </div>
                ))}
            </dl>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">
                  Productivity
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  Monthly performance
                </h2>
              </div>
              <Target className="h-5 w-5 text-indigo-600" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Daily target", value: productivity.dailyTarget },
                { label: "Cumulative score", value: productivity.cumulativeScore },
                { label: "Month score", value: productivity.monthScore },
                {
                  label: "Productive days",
                  value: productivity.monthProductiveDays,
                },
                { label: "Missed days", value: productivity.monthMissedDays },
                { label: "All-time productive", value: productivity.productiveDays },
                { label: "All-time missed", value: productivity.missedDays },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-slate-50 p-3"
                >
                  <p className="text-[10px] font-semibold leading-4 text-slate-500">
                    {item.label}
                  </p>
                  <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900">
                    {loading ? "—" : (item.value ?? "—")}
                  </p>
                </div>
              ))}
            </div>
            {productivity.scoreRule && (
              <p className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-xs leading-5 text-indigo-900">
                <span className="font-bold">Score rule: </span>
                {productivity.scoreRule}
              </p>
            )}
          </article>
        </section>

        <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
          <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                Lead log
              </p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                Submit a lead update
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Add lead details and attach a screenshot for reference.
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

            <form onSubmit={handleLeadSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_1.5fr]">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Lead date
                  </span>
                  <input
                    type="date"
                    required
                    value={taskDate}
                    onChange={(event) => setTaskDate(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Lead title
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="New client inquiry"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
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
                  placeholder="Add lead source, contact context and next steps."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                />
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-violet-200 bg-violet-50/50 px-3.5 py-3.5 transition hover:border-violet-400 hover:bg-violet-50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600">
                  {screenshot ? (
                    <FileImage className="h-5 w-5" />
                  ) : (
                    <UploadCloud className="h-5 w-5" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-700">
                    {screenshot?.name || "Upload lead screenshot"}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    Image required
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
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {uploading ? "Submitting lead..." : "Submit lead update"}
              </button>
            </form>
          </article>

          <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">My lead history</h2>
                <p className="mt-1 text-xs text-slate-500">{formatMonth(month)}</p>
              </div>
              <label className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Status
                </span>
                <select
                  value={statusFilter}
                  onChange={handleStatusFilterChange}
                  aria-label="Filter lead history by status"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                >
                  <option value="all">All leads</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
            </div>
            <div className="p-5 sm:p-6">
              {historyLoading && !visibleLeadHistory.length ? (
                <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
                  Loading lead activity...
                </div>
              ) : historyError && !visibleLeadHistory.length ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{historyError}</span>
                </div>
              ) : visibleLeadHistory.length ? (
                <div className="space-y-3">
                  {historyError && (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                      Could not load full history. Showing the dashboard&apos;s
                      recent lead records.
                    </p>
                  )}
                  {visibleLeadHistory.map((lead, index) => {
                    const status = getLeadStatus(lead);
                    const screenshotUrl =
                      lead?.screenshotUrl ||
                      (typeof lead?.screenshot === "string"
                        ? lead.screenshot
                        : null);
                    const reviewer =
                      typeof lead?.reviewedBy === "object"
                        ? lead.reviewedBy?.name ||
                          lead.reviewedBy?.email ||
                          lead.reviewedBy?._id
                        : lead?.reviewedBy;
                    return (
                      <article
                        key={lead?._id || lead?.id || index}
                        className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-semibold text-slate-800">
                              {lead?.title || lead?.name || "Lead update"}
                            </p>
                            <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">
                              {lead?.description || "No description provided."}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(status)}`}
                          >
                            {status}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3.5 w-3.5" />
                            {formatDate(
                              lead?.taskDate || lead?.date || lead?.createdAt,
                            )}
                          </span>
                          {lead?.createdAt && (
                            <span>
                              Submitted {formatDateTime(lead.createdAt)}
                            </span>
                          )}
                          {screenshotUrl && (
                            <a
                              href={screenshotUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:text-violet-700"
                            >
                              View screenshot
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                        {(lead?.rateAtSubmission !== null &&
                          lead?.rateAtSubmission !== undefined) ||
                        (lead?.incentiveAmount !== null &&
                          lead?.incentiveAmount !== undefined) ? (
                          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                            {lead?.rateAtSubmission !== null &&
                              lead?.rateAtSubmission !== undefined && (
                                <span>
                                  Rate at submission:{" "}
                                  <span className="font-semibold text-slate-700">
                                    {formatSalaryAmount(
                                      null,
                                      lead.rateAtSubmission,
                                    )}
                                  </span>
                                </span>
                              )}
                            {lead?.incentiveAmount !== null &&
                              lead?.incentiveAmount !== undefined && (
                                <span>
                                  Incentive:{" "}
                                  <span className="font-semibold text-slate-700">
                                    {formatSalaryAmount(
                                      null,
                                      lead.incentiveAmount,
                                    )}
                                  </span>
                                </span>
                              )}
                          </div>
                        ) : null}
                        {(reviewer ||
                          lead?.reviewedAt ||
                          lead?.reviewComment ||
                          lead?.updatedAt) && (
                          <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                            {reviewer && (
                              <p>
                                Reviewed by{" "}
                                <span className="font-semibold text-slate-700">
                                  {reviewer}
                                </span>
                              </p>
                            )}
                            {lead?.reviewedAt && (
                              <p>Reviewed {formatDateTime(lead.reviewedAt)}</p>
                            )}
                            {lead?.updatedAt && (
                              <p>Last updated {formatDateTime(lead.updatedAt)}</p>
                            )}
                            {lead?.reviewComment && (
                              <p className="whitespace-pre-wrap break-words rounded-lg bg-white p-2 text-slate-600">
                                <span className="font-semibold text-slate-700">
                                  Review comment:{" "}
                                </span>
                                {lead.reviewComment}
                              </p>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center">
                  <UsersRound className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    No {statusFilter === "all" ? "" : `${statusFilter} `}leads
                    for this month
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Lead submissions and their approval status will appear here.
                  </p>
                </div>
              )}
            </div>
          </article>
        </section>
      </main>
    </div>
  );
};

export default LeadGeneratorDashboard;
