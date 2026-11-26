import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import {
  User,
  CreditCard,
  Briefcase,
  CheckSquare,
  TrendingUp,
  CalendarOff,
  LogOut,
  QrCode,
  Download,
  CheckCircle,
  Clock,
  Send,
  Calendar,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Paperclip,
  Image as ImageIcon,
  FileText,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Camera,
  X,
  Building2,
  UploadCloud,
  Eye,
  LayoutDashboard,
  ListTodo,
  RefreshCw,
  ClipboardList,
} from "lucide-react";
import {
  getTodayAttendance,
  punchOutEmployee,
} from "../service/api/attendance";
import { getEmployeeProfile } from "../service/api/auth";
import { applyEmployeeLeave, getEmployeeLeaves } from "../service/api/leave";
import { getMonthlyHRMSReport, getYearlyHRMSReport } from "../service/api/hrms";
import {
  submitAssignedTaskUpdate,
  getAssignedTasks,
  getEmployeeTaskSubmissions,
} from "../service/api/task";
import { getMySalary } from "../service/api/salary";
import {
  getEmployeeAssignedProjects,
  submitDailyResponsibility,
} from "../service/api/activeClient";
import logo from "../assets/logo.png";

const getIndiaDateString = () => {
  const parts = new Intl.DateTimeFormat("en-IN", {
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

const formatIndiaDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
};

const formatIndiaClock = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(value);

const getMonthInputValue = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const isCasualLeaveType = (type) =>
  ["cl", "casual leave"].includes(type.trim().toLowerCase());

const formatReportLabel = (value) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const ReportValue = ({ value, excludeKeys = [] }) => {
  if (value === null || value === undefined || value === "") {
    return <span className="text-slate-400">—</span>;
  }
  if (typeof value === "boolean") {
    return <span>{value ? "Yes" : "No"}</span>;
  }
  if (Array.isArray(value)) {
    return value.length ? (
      <div className="space-y-2">
        {value.map((item, index) => (
          <div
            key={item?._id || item?.date || index}
            className="rounded-xl border border-slate-100 bg-slate-50 p-3"
          >
            <ReportValue value={item} />
          </div>
        ))}
      </div>
    ) : (
      <span className="text-slate-400">No records</span>
    );
  }
  if (typeof value === "object") {
    const entries = Object.entries(value).filter(
      ([key]) =>
        !["success", "message"].includes(key) && !excludeKeys.includes(key),
    );
    return entries.length ? (
      <dl className="grid gap-2 sm:grid-cols-2">
        {entries.map(([key, item]) => (
          <div
            key={key}
            className="min-w-0 rounded-lg border border-slate-100 bg-white p-2.5"
          >
            <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {formatReportLabel(key)}
            </dt>
            <dd className="mt-1 break-words text-xs font-medium text-slate-700">
              <ReportValue value={item} />
            </dd>
          </div>
        ))}
      </dl>
    ) : (
      <span className="text-slate-400">No data</span>
    );
  }
  return <span>{String(value)}</span>;
};

const getCalendarEntries = (calendar) => {
  let entries = calendar;
  if (calendar && typeof calendar === "object" && !Array.isArray(calendar)) {
    const listKey = [
      "days",
      "records",
      "attendance",
      "entries",
      "calendar",
      "data",
      "dailyRecords",
    ].find((key) => calendar[key] && typeof calendar[key] === "object");
    if (listKey) {
      entries = calendar[listKey];
    }
  }

  if (Array.isArray(entries)) {
    return entries.map((entry) =>
      entry && typeof entry === "object"
        ? entry
        : { date: entry, status: "Recorded" },
    );
  }
  if (entries && typeof entries === "object") {
    return Object.entries(entries).map(([date, entry]) =>
      entry && typeof entry === "object"
        ? { ...entry, _calendarKey: date }
        : { date, status: entry || "Recorded" },
    );
  }
  return [];
};

const getCalendarEntryDay = (entry, year, monthIndex) => {
  const dateValues = [
    entry.date,
    entry.attendanceDate,
    entry.dayDate,
    entry.dateOfMonth,
    entry.day,
    entry._calendarKey,
  ];
  for (const value of dateValues) {
    if (typeof value === "number" && Number.isInteger(value)) {
      return value;
    }
    if (typeof value !== "string") continue;
    if (/^\d{1,2}$/.test(value)) return Number(value);
    const isoDate = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoDate) {
      if (
        Number(isoDate[1]) === year &&
        Number(isoDate[2]) === monthIndex + 1
      ) {
        return Number(isoDate[3]);
      }
      continue;
    }
    const parsedDate = new Date(value);
    if (
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.getFullYear() === year &&
      parsedDate.getMonth() === monthIndex
    ) {
      return parsedDate.getDate();
    }
  }
  return null;
};

const getCalendarStatus = (entry) => {
  const statusFields = [
    "status",
    "attendanceStatus",
    "dayStatus",
    "leaveStatus",
    "attendance",
    "type",
  ];
  const status = statusFields
    .map((field) => entry[field])
    .find((value) => typeof value === "string" && value.trim());
  return status || "Recorded";
};

const getCalendarStatusClass = (status) => {
  const value = status.toLowerCase();
  if (value.includes("present") || value.includes("approved")) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (value.includes("absent") || value.includes("reject")) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (
    value.includes("leave") ||
    value.includes("holiday") ||
    value.includes("off")
  ) {
    return "border-violet-200 bg-violet-50 text-violet-700";
  }
  if (value.includes("late") || value.includes("half")) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  return "border-slate-200 bg-slate-100 text-slate-600";
};

const HRMSMonthlyCalendar = ({ calendar, month }) => {
  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1;
  if (!year || monthIndex < 0 || monthIndex > 11) return null;

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const entriesByDay = new Map();
  getCalendarEntries(calendar).forEach((entry) => {
    const day = getCalendarEntryDay(entry, year, monthIndex);
    if (day >= 1 && day <= daysInMonth) entriesByDay.set(day, entry);
  });

  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const excludedFields = new Set([
    "_calendarKey",
    "_id",
    "date",
    "attendanceDate",
    "dayDate",
    "dateOfMonth",
    "day",
    "status",
    "attendanceStatus",
    "dayStatus",
    "leaveStatus",
    "attendance",
    "type",
  ]);
  const displayMonth = new Date(year, monthIndex, 1).toLocaleDateString(
    "en-IN",
    { month: "long", year: "numeric" },
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-800">{displayMonth}</p>
        <div className="flex flex-wrap gap-2 text-[10px] font-semibold">
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-emerald-700">
            Present
          </span>
          <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-1 text-rose-700">
            Absent
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-1 text-slate-600">
            No record
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[700px]">
          <div className="grid grid-cols-7 gap-1.5">
            {weekdays.map((weekday) => (
              <div
                key={weekday}
                className="py-2 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400"
              >
                {weekday}
              </div>
            ))}
            {cells.map((day, index) => {
              if (!day) {
                return <div key={`empty-${index}`} aria-hidden="true" />;
              }
              const entry = entriesByDay.get(day);
              const status = entry ? getCalendarStatus(entry) : "No record";
              const details = entry
                ? Object.entries(entry)
                    .filter(
                      ([key, value]) =>
                        !excludedFields.has(key) &&
                        value !== null &&
                        value !== undefined &&
                        typeof value !== "object",
                    )
                    .slice(0, 3)
                : [];

              return (
                <div
                  key={day}
                  className={`min-h-28 rounded-xl border p-2 ${
                    entry
                      ? "border-slate-200 bg-white"
                      : "border-slate-100 bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-xs font-bold text-slate-800">
                      {day}
                    </span>
                    <span
                      className={`max-w-[78%] truncate rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${getCalendarStatusClass(status)}`}
                      title={status}
                    >
                      {status}
                    </span>
                  </div>
                  {details.length ? (
                    <dl className="mt-2 space-y-1">
                      {details.map(([key, value]) => (
                        <div
                          key={key}
                          className="flex items-baseline justify-between gap-1 text-[9px]"
                        >
                          <dt className="truncate text-slate-400">
                            {formatReportLabel(key)}
                          </dt>
                          <dd className="truncate font-semibold text-slate-600">
                            {String(value)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="mt-2 text-[9px] text-slate-400">
                      {entry ? "Attendance recorded" : "—"}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const parseMonthlyReport = (response) => {
  if (response?.success === false || response?.data?.success === false) {
    throw new Error(
      response.message ||
        response?.data?.message ||
        "Unable to load monthly report.",
    );
  }
  const requiredFields = ["calendar", "salary", "summary", "leaveQuota"];
  const report = [response?.data?.data, response?.data, response].find(
    (candidate) =>
      candidate &&
      typeof candidate === "object" &&
      !Array.isArray(candidate) &&
      requiredFields.every((field) =>
        Object.prototype.hasOwnProperty.call(candidate, field),
      ),
  );
  if (!report || report.success === false) {
    throw new Error("Unexpected monthly report response.");
  }
  return report;
};

const parseYearlyReport = (response) => {
  if (response?.success === false || response?.data?.success === false) {
    throw new Error(
      response.message ||
        response?.data?.message ||
        "Unable to load yearly report.",
    );
  }
  const report = response?.data?.data || response?.data || response;
  if (
    !report ||
    typeof report !== "object" ||
    Array.isArray(report) ||
    report.success === false
  ) {
    throw new Error("Unexpected yearly report response.");
  }
  return report;
};

const getHRMSReportError = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const getCLQuotaDetails = (quota) => {
  return {
    available: quota?.casualLeaveRemaining ?? null,
    allowance: quota?.casualLeaveAllowance,
    carriedForward: quota?.casualLeaveCarriedForward,
    used: quota?.casualLeaveUsed,
    pending: quota?.casualLeavePending,
  };
};

const CLQuotaSummary = ({
  quota,
  loading,
  description = "Available CL balance from selected HRMS report.",
}) => {
  const details = getCLQuotaDetails(quota);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
          Casual Leave (CL) balance
        </p>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
      {details.available !== null ? (
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-emerald-700">
            {details.available}
          </span>
          <span className="text-xs font-semibold text-emerald-700">
            available
          </span>
        </div>
      ) : loading ? (
        <span className="text-xs font-medium text-slate-500">
          Loading CL balance...
        </span>
      ) : quota ? (
        <div className="max-w-2xl text-sm">
          <ReportValue value={quota} />
        </div>
      ) : (
        <span className="text-xs font-medium text-slate-500">
          CL quota is not available.
        </span>
      )}
      {(details.allowance !== undefined ||
        details.used !== undefined ||
        details.carriedForward !== undefined ||
        details.pending !== undefined) && (
        <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
          {details.allowance !== undefined && (
            <span>
              Allowance:{" "}
              <strong className="text-slate-700">{details.allowance}</strong>
            </span>
          )}
          {details.carriedForward !== undefined && (
            <span>
              Carried:{" "}
              <strong className="text-slate-700">
                {details.carriedForward}
              </strong>
            </span>
          )}
          {details.used !== undefined && (
            <span>
              Used: <strong className="text-slate-700">{details.used}</strong>
            </span>
          )}
          {details.pending !== undefined && (
            <span>
              Pending:{" "}
              <strong className="text-slate-700">{details.pending}</strong>
            </span>
          )}
        </div>
      )}
    </div>
  );
};

const dashboardTabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "assigned-tasks", label: "Assigned Tasks", icon: ListTodo },
  { id: "my-submissions", label: "My Submissions", icon: ClipboardList },
  { id: "tasks", label: "Daily Tasks", icon: CheckSquare },
  { id: "client-projects", label: "Client Projects", icon: Building2 },
  { id: "profile", label: "Profile & ID Card", icon: User },
  { id: "projects", label: "Total Projects", icon: Briefcase },
  { id: "hrms-reports", label: "HRMS Reports", icon: FileText },
  { id: "salary", label: "Salary Slip", icon: CreditCard },
  { id: "performance", label: "Performance", icon: TrendingUp },
  { id: "leave", label: "Apply Leave", icon: CalendarOff },
];

const getInitialDashboardTab = () => {
  const savedTab = localStorage.getItem("employeeDashboardTab");
  return dashboardTabs.some((tab) => tab.id === savedTab)
    ? savedTab
    : "dashboard";
};

const Dashboard = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const punchOutWebcamRef = useRef(null);
  const submissionRequestIdRef = useRef(0);

  const [activeTab, setActiveTab] = useState(getInitialDashboardTab);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [assignedTasksLoading, setAssignedTasksLoading] = useState(true);
  const [assignedTasksError, setAssignedTasksError] = useState("");
  const [assignedDateFilter, setAssignedDateFilter] = useState("");
  const [employeeSubmissions, setEmployeeSubmissions] = useState([]);
  const [employeeSubmissionsLoading, setEmployeeSubmissionsLoading] = useState(
    () => localStorage.getItem("employeeDashboardTab") === "my-submissions",
  );
  const [employeeSubmissionsError, setEmployeeSubmissionsError] = useState("");
  const [submissionDate, setSubmissionDate] = useState(getIndiaDateString);
  const [submissionStatusFilter, setSubmissionStatusFilter] = useState("all");
  const [punchInTime, setPunchInTime] = useState("");
  const [workSeconds, setWorkSeconds] = useState(0);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [employee, setEmployee] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);

  const [showPunchOutCamera, setShowPunchOutCamera] = useState(false);
  const [punchOutLoading, setPunchOutLoading] = useState(false);
  const [showLogoutOption, setShowLogoutOption] = useState(false);

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const [taskSubmitLoading, setTaskSubmitLoading] = useState(false);
  const [selectedFilterDate, setSelectedFilterDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [salaryData, setSalaryData] = useState(null);
  const [salaryLoading, setSalaryLoading] = useState(false);
  const [reportPeriod, setReportPeriod] = useState("monthly");
  const [monthlyReportMonth, setMonthlyReportMonth] =
    useState(getMonthInputValue);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [monthlyReportLoading, setMonthlyReportLoading] = useState(
    () => localStorage.getItem("employeeDashboardTab") === "hrms-reports",
  );
  const [monthlyReportError, setMonthlyReportError] = useState("");
  const [yearlyReportYear, setYearlyReportYear] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [yearlyReport, setYearlyReport] = useState(null);
  const [yearlyReportLoading, setYearlyReportLoading] = useState(false);
  const [yearlyReportError, setYearlyReportError] = useState("");

  const [clientProjects, setClientProjects] = useState([]);
  const [clientProjectsLoading, setClientProjectsLoading] = useState(false);
  const [submittingTaskId, setSubmittingTaskId] = useState(null);
  const [clientComment, setClientComment] = useState("");
  const [clientScreenshot, setClientScreenshot] = useState(null);
  const [modalImage, setModalImage] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);

  const [taskForm, setTaskForm] = useState({
    taskId: "",
    description: "",
    image: null,
  });
  const [previewImage, setPreviewImage] = useState(null);

  const [leaveForm, setLeaveForm] = useState({
    type: "CL",
    from: "",
    to: "",
    reason: "",
  });
  const [leaveHistory, setLeaveHistory] = useState([]);
  const [leaveQuota, setLeaveQuota] = useState(null);
  const [leaveHistoryLoading, setLeaveHistoryLoading] = useState(false);
  const [leaveHistoryError, setLeaveHistoryError] = useState("");
  const [leaveSubmitting, setLeaveSubmitting] = useState(false);

  const showNotification = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3500);
  };

  const fetchAssignedTasks = async () => {
    setAssignedTasksLoading(true);
    setAssignedTasksError("");
    try {
      const res = await getAssignedTasks();
      if (res?.success && Array.isArray(res.tasks)) {
        setAssignedTasks(res.tasks);
      } else {
        throw new Error(res?.message || "Unexpected assigned tasks response");
      }
    } catch (err) {
      setAssignedTasksError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load assigned tasks.",
      );
    } finally {
      setAssignedTasksLoading(false);
    }
  };

  const fetchEmployeeSubmissions = async (date = submissionDate) => {
    const requestId = ++submissionRequestIdRef.current;
    setEmployeeSubmissionsLoading(true);
    setEmployeeSubmissionsError("");
    try {
      const res = await getEmployeeTaskSubmissions(date);
      if (res?.success && Array.isArray(res.submissions)) {
        if (requestId === submissionRequestIdRef.current) {
          setEmployeeSubmissions(res.submissions);
        }
      } else {
        throw new Error(res?.message || "Unexpected submissions response");
      }
    } catch (err) {
      if (requestId === submissionRequestIdRef.current) {
        setEmployeeSubmissionsError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load your daily submissions.",
        );
        setEmployeeSubmissions([]);
      }
    } finally {
      if (requestId === submissionRequestIdRef.current) {
        setEmployeeSubmissionsLoading(false);
      }
    }
  };

  const fetchLeaveHistory = async () => {
    setLeaveHistoryLoading(true);
    setLeaveHistoryError("");
    try {
      const response = await getEmployeeLeaves();
      const leaveData = response?.data || response;
      if (response?.success === false || leaveData?.success === false) {
        throw new Error(
          response.message ||
            leaveData?.message ||
            "Unable to load leave history.",
        );
      }
      if (!Array.isArray(leaveData?.leaves)) {
        throw new Error("Unexpected leave history response.");
      }
      setLeaveQuota(leaveData.leaveQuota || null);
      setLeaveHistory(
        leaveData.leaves.map((leave) => ({
          id: leave._id || leave.id,
          type: leave.leaveType || leave.type || "Leave",
          from: leave.startDate || leave.from || "",
          to: leave.endDate || leave.to || "",
          reason: leave.reason || "",
          status: leave.status || "Pending",
        })),
      );
    } catch (error) {
      setLeaveHistoryError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load leave history.",
      );
      setLeaveHistory([]);
    } finally {
      setLeaveHistoryLoading(false);
    }
  };

  const loadMonthlyReport = async (monthValue) => {
    if (typeof monthValue !== "string" || !monthValue) {
      setMonthlyReportError("Select a valid month for the report.");
      return;
    }
    const [year, monthNumber] = monthValue.split("-");
    const monthIndex = Number(monthNumber) - 1;
    if (!year || !monthNames[monthIndex]) {
      setMonthlyReportError("Select a valid month for the report.");
      return;
    }

    setMonthlyReportLoading(true);
    setMonthlyReportError("");
    try {
      const report = parseMonthlyReport(
        await getMonthlyHRMSReport({
          month: monthNames[monthIndex],
          year,
        }),
      );
      setMonthlyReport(report);
    } catch (error) {
      setMonthlyReport(null);
      setMonthlyReportError(
        getHRMSReportError(error, "Unable to load monthly report."),
      );
    } finally {
      setMonthlyReportLoading(false);
    }
  };

  const loadYearlyReport = async (yearValue) => {
    const year = Number(yearValue);
    if (!Number.isInteger(year) || year < 2000 || year > 9999) {
      setYearlyReportError("Enter a valid report year.");
      return;
    }

    setYearlyReportLoading(true);
    setYearlyReportError("");
    try {
      const report = parseYearlyReport(await getYearlyHRMSReport(year));
      setYearlyReport(report);
    } catch (error) {
      setYearlyReport(null);
      setYearlyReportError(
        getHRMSReportError(error, "Unable to load yearly report."),
      );
    } finally {
      setYearlyReportLoading(false);
    }
  };

  const handleTabChange = (tabId) => {
    const alreadyActive = activeTab === tabId;
    localStorage.setItem("employeeDashboardTab", tabId);
    setActiveTab(tabId);
    if (tabId === "hrms-reports") {
      if (alreadyActive) {
        loadMonthlyReport(monthlyReportMonth);
        if (reportPeriod === "yearly") {
          loadYearlyReport(yearlyReportYear);
        }
      } else {
        setMonthlyReportLoading(Boolean(monthlyReportMonth));
        const year = Number(yearlyReportYear);
        setYearlyReportLoading(
          reportPeriod === "yearly" &&
            Number.isInteger(year) &&
            year >= 2000 &&
            year <= 9999,
        );
      }
    }
    if (tabId === "my-submissions") {
      fetchEmployeeSubmissions(submissionDate);
    }
  };

  const fetchSalary = async () => {
    setSalaryLoading(true);
    try {
      const res = await getMySalary();
      if (res?.success && res?.hasSalary && res?.data) {
        setSalaryData(res.data);
      } else {
        setSalaryData(null);
      }
    } catch (err) {
      setSalaryData(null);
    } finally {
      setSalaryLoading(false);
    }
  };

  const fetchClientProjects = async () => {
    setClientProjectsLoading(true);
    try {
      const res = await getEmployeeAssignedProjects();
      if (res?.success && Array.isArray(res?.data)) {
        setClientProjects(res.data);
      } else {
        setClientProjects([]);
      }
    } catch (err) {
      setClientProjects([]);
    } finally {
      setClientProjectsLoading(false);
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await getEmployeeProfile();
        if (res?.success && res?.data) {
          setEmployee(res.data);
          localStorage.setItem("employee", JSON.stringify(res.data));
        }
      } catch (err) {
        const savedEmp = localStorage.getItem("employee");
        if (savedEmp) {
          try {
            setEmployee(JSON.parse(savedEmp));
          } catch (e) {
            setEmployee(null);
          }
        }
      }
    };

    const fetchTodayAttendanceData = async () => {
      try {
        const res = await getTodayAttendance();
        if (res?.success && res?.data) {
          const data = res.data;
          setTodayAttendance(data);
          setPunchInTime(data.time || "");

          if (data.punchInTime) {
            const punchDate = new Date(data.punchInTime).getTime();
            const diffSeconds = Math.floor((Date.now() - punchDate) / 1000);
            setWorkSeconds(diffSeconds > 0 ? diffSeconds : 0);
          }

          if (data.status !== "punched-in") {
            setShowLogoutOption(true);
          }
        } else {
          setShowLogoutOption(true);
        }
      } catch (err) {
        const savedPunch = localStorage.getItem("punchInTime") || "09:30:00 AM";
        setPunchInTime(savedPunch);

        const savedTimestamp = localStorage.getItem("punchInTimestamp");
        if (savedTimestamp) {
          const diff = Math.floor(
            (Date.now() - parseInt(savedTimestamp, 10)) / 1000,
          );
          setWorkSeconds(diff > 0 ? diff : 0);
        }
      }
    };

    fetchProfile();
    fetchTodayAttendanceData();
    fetchAssignedTasks();
    fetchSalary();
    fetchClientProjects();

    const interval = setInterval(() => {
      setWorkSeconds((prev) => prev + 1);
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedFilterDate]);

  useEffect(() => {
    if (activeTab === "salary") {
      fetchSalary();
    } else if (activeTab === "client-projects") {
      fetchClientProjects();
    } else if (activeTab === "leave") {
      fetchLeaveHistory();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === "hrms-reports") {
      const [year, monthNumber] = monthlyReportMonth.split("-");
      const monthIndex = Number(monthNumber) - 1;
      if (!year || !monthNames[monthIndex]) return;

      let active = true;
      getMonthlyHRMSReport({ month: monthNames[monthIndex], year })
        .then((response) => {
          if (active) {
            setMonthlyReport(parseMonthlyReport(response));
            setMonthlyReportError("");
          }
        })
        .catch((error) => {
          if (active) {
            setMonthlyReport(null);
            setMonthlyReportError(
              getHRMSReportError(error, "Unable to load monthly report."),
            );
          }
        })
        .finally(() => {
          if (active) setMonthlyReportLoading(false);
        });

      return () => {
        active = false;
      };
    }
  }, [activeTab, monthlyReportMonth, reportPeriod]);

  useEffect(() => {
    if (activeTab === "hrms-reports" && reportPeriod === "yearly") {
      const year = Number(yearlyReportYear);
      if (!Number.isInteger(year) || year < 2000 || year > 9999) return;

      let active = true;
      getYearlyHRMSReport(year)
        .then((response) => {
          if (active) {
            setYearlyReport(parseYearlyReport(response));
            setYearlyReportError("");
          }
        })
        .catch((error) => {
          if (active) {
            setYearlyReport(null);
            setYearlyReportError(
              getHRMSReportError(error, "Unable to load yearly report."),
            );
          }
        })
        .finally(() => {
          if (active) setYearlyReportLoading(false);
        });

      return () => {
        active = false;
      };
    }
  }, [activeTab, reportPeriod, yearlyReportYear]);

  useEffect(() => {
    if (localStorage.getItem("employeeDashboardTab") !== "my-submissions") {
      return;
    }

    let mounted = true;
    const requestId = ++submissionRequestIdRef.current;
    const initialDate = getIndiaDateString();

    getEmployeeTaskSubmissions(initialDate)
      .then((res) => {
        if (!res?.success || !Array.isArray(res.submissions)) {
          throw new Error(res?.message || "Unexpected submissions response");
        }
        if (mounted && requestId === submissionRequestIdRef.current) {
          setEmployeeSubmissions(res.submissions);
        }
      })
      .catch((err) => {
        if (mounted && requestId === submissionRequestIdRef.current) {
          setEmployeeSubmissionsError(
            err.response?.data?.message ||
              err.message ||
              "Unable to load your daily submissions.",
          );
          setEmployeeSubmissions([]);
        }
      })
      .finally(() => {
        if (mounted && requestId === submissionRequestIdRef.current) {
          setEmployeeSubmissionsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const formatTimer = (totalSec) => {
    const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const s = String(totalSec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const handlePunchOutClick = () => {
    setShowPunchOutCamera(true);
  };

  const createWhiteImage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg");
  };

  const confirmPunchOut = async () => {
    let imageSrc = punchOutWebcamRef.current?.getScreenshot();

    if (!imageSrc) {
      imageSrc = createWhiteImage();
    }

    setPunchOutLoading(true);
    try {
      const arr = imageSrc.split(",");
      const mime = arr[0].match(/:(.*?);/)[1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const file = new File([u8arr], "punch-out.jpg", { type: mime });

      const formData = new FormData();
      formData.append("image", file);

      const result = await punchOutEmployee(formData);

      showNotification(
        result?.message || "Punched out successfully!",
        "success",
      );
      localStorage.removeItem("punchInTime");
      localStorage.removeItem("punchInTimestamp");

      setShowPunchOutCamera(false);

      setTimeout(() => {
        navigate("/punch-in");
      }, 1800);
    } catch (err) {
      const errorMsg =
        err.response?.data?.message || "Failed to punch out. Please try again.";
      showNotification(errorMsg, "error");

      if (
        errorMsg.toLowerCase().includes("no active punch-in") ||
        errorMsg.toLowerCase().includes("no active punch") ||
        errorMsg.toLowerCase().includes("already punched out") ||
        errorMsg.toLowerCase().includes("already logged out")
      ) {
        setShowLogoutOption(true);
      }

      setShowPunchOutCamera(false);
    } finally {
      setPunchOutLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setTaskForm({ ...taskForm, image: file });
      setPreviewImage(
        file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      );
    }
  };

  const handleRemoveImage = () => {
    setTaskForm({ ...taskForm, image: null });
    setPreviewImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmitDailyUpdate = async (e) => {
    e.preventDefault();

    if (!taskForm.taskId || !taskForm.description.trim()) {
      showNotification("Select a task and enter today's update", "error");
      return;
    }

    setTaskSubmitLoading(true);
    try {
      const res = await submitAssignedTaskUpdate({
        taskId: taskForm.taskId,
        description: taskForm.description.trim(),
        image: taskForm.image,
      });

      if (res?.success) {
        showNotification(
          res?.message || "Daily update submitted successfully!",
        );
        setTaskForm({
          taskId: "",
          description: "",
          image: null,
        });
        setPreviewImage(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        await fetchAssignedTasks();
      } else {
        showNotification(
          res?.message || "Failed to submit daily update",
          "error",
        );
      }
    } catch (err) {
      showNotification(
        err.response?.data?.message || "Error submitting daily update",
        "error",
      );
    } finally {
      setTaskSubmitLoading(false);
    }
  };

  const handleClientTaskSubmit = async (e, projectId, taskId) => {
    e.preventDefault();

    setSubmittingTaskId(taskId);
    try {
      const formData = new FormData();
      formData.append("projectId", projectId);
      formData.append("taskId", taskId);
      formData.append("comment", clientComment.trim());
      if (clientScreenshot) {
        formData.append("screenshot", clientScreenshot);
      }

      const res = await submitDailyResponsibility(formData);
      if (res?.success) {
        showNotification("Daily responsibility submitted successfully!");
        setClientComment("");
        setClientScreenshot(null);
        setSubmittingTaskId(null);
        fetchClientProjects();
      } else {
        showNotification(res?.message || "Submission failed", "error");
      }
    } catch (err) {
      showNotification(
        err.response?.data?.message || "Error submitting responsibility",
        "error",
      );
    } finally {
      setSubmittingTaskId(null);
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    if (leaveForm.to < leaveForm.from) {
      showNotification("End date must be on or after the start date.", "error");
      return;
    }
    if (isCasualLeaveType(leaveForm.type) && leaveForm.from !== leaveForm.to) {
      showNotification("CL/Casual Leave must be for a single day.", "error");
      return;
    }
    if (!leaveForm.reason.trim()) {
      showNotification("Please enter a reason for your leave.", "error");
      return;
    }

    setLeaveSubmitting(true);
    try {
      const response = await applyEmployeeLeave({
        leaveType: leaveForm.type,
        startDate: leaveForm.from,
        endDate: leaveForm.to,
        reason: leaveForm.reason.trim(),
      });
      const leaveResponse = response?.data || response;
      if (response?.success === false || leaveResponse?.success === false) {
        throw new Error(
          response.message ||
            leaveResponse?.message ||
            "Unable to submit leave request.",
        );
      }
      if (leaveResponse?.leaveQuota) {
        setLeaveQuota(leaveResponse.leaveQuota);
      }
      setLeaveForm({
        type: "CL",
        from: "",
        to: "",
        reason: "",
      });
      showNotification(
        response?.message ||
          leaveResponse?.message ||
          "Leave request submitted.",
      );
      await fetchLeaveHistory();
    } catch (error) {
      showNotification(
        error.response?.data?.message ||
          error.message ||
          "Unable to submit leave request.",
        "error",
      );
    } finally {
      setLeaveSubmitting(false);
    }
  };

  const filteredTasks = assignedTasks.filter((t) => {
    if (!selectedFilterDate) return true;
    const taskDate = (t.dueDate || t.createdAt || "").split("T")[0];
    return taskDate ? taskDate === selectedFilterDate : true;
  });

  const totalPages = Math.ceil(filteredTasks.length / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentTasks = filteredTasks.slice(indexOfFirstItem, indexOfLastItem);

  const completedCount = filteredTasks.filter(
    (t) => t.status === "Completed",
  ).length;
  const completedAssignedTasks = assignedTasks.filter(
    (task) => task.status === "Completed",
  );
  const pendingAssignedTasks = assignedTasks.filter(
    (task) => task.status !== "Completed",
  );
  const productivityPercent = assignedTasks.length
    ? Math.round((completedAssignedTasks.length / assignedTasks.length) * 100)
    : 0;
  const productivityCircumference = 2 * Math.PI * 42;
  const productivityStroke =
    (productivityCircumference * productivityPercent) / 100;
  const visibleAssignedTasks = assignedTasks.filter((task) => {
    if (!assignedDateFilter) return true;
    return (task.dueDate || "").split("T")[0] === assignedDateFilter;
  });
  const dashboardAssignedTasks = [...pendingAssignedTasks].sort((a, b) => {
    const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
    const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
    return dateA - dateB;
  });
  // The API is newest-first, so each task's first submission has its latest status.
  const taskStatusById = new Map();
  employeeSubmissions.forEach((submission) => {
    const taskId = submission.taskId || submission.submissionId;
    if (!taskStatusById.has(taskId)) {
      taskStatusById.set(
        taskId,
        (submission.taskStatus || "Pending").toLowerCase(),
      );
    }
  });
  const completedSubmissionTaskCount = [...taskStatusById.values()].filter(
    (status) => status === "completed",
  ).length;
  const pendingSubmissionTaskCount =
    taskStatusById.size - completedSubmissionTaskCount;
  const visibleEmployeeSubmissions = employeeSubmissions.filter(
    (submission) => {
      if (submissionStatusFilter === "all") return true;
      const completed =
        (submission.taskStatus || "").toLowerCase() === "completed";
      return submissionStatusFilter === "completed" ? completed : !completed;
    },
  );

  const empName = employee?.name || "Rahul Sharma";
  const empDesignation = employee?.designation || "Full Stack Developer";
  const empEmail = employee?.email || "rahul.dev@example.com";
  const empDept = employee?.department || "Engineering";
  const empPhone = employee?.phone
    ? `+91 ${employee.phone}`
    : "+91 98765 43210";
  const empId = employee?._id
    ? `EC-${employee._id.slice(-6).toUpperCase()}`
    : employee?.id
      ? `EC-${employee.id.slice(-6).toUpperCase()}`
      : "EC-2026-049";

  const empJoiningDate = employee?.createdAt
    ? new Date(employee.createdAt).toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "20 Sep 2026";
  const reportLeaveQuota =
    yearlyReport?.leaveQuota || monthlyReport?.leaveQuota;
  const indiaDateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(currentTime);
  const indiaYear = Number(
    indiaDateParts.find((part) => part.type === "year")?.value,
  );
  const indiaMonth = Number(
    indiaDateParts.find((part) => part.type === "month")?.value,
  );
  const indiaDay = Number(
    indiaDateParts.find((part) => part.type === "day")?.value,
  );
  const calendarFirstWeekday = new Date(indiaYear, indiaMonth - 1, 1).getDay();
  const calendarDaysInMonth = new Date(indiaYear, indiaMonth, 0).getDate();
  const calendarCellCount =
    Math.ceil((calendarFirstWeekday + calendarDaysInMonth) / 7) * 7;
  const calendarCells = Array.from({ length: calendarCellCount }, (_, index) => {
    const day = index - calendarFirstWeekday + 1;
    return day > 0 && day <= calendarDaysInMonth ? day : null;
  });
  const calendarMonthLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    month: "long",
    year: "numeric",
  }).format(currentTime);
  const fullIndiaDate = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(currentTime);

  return (
    <div className="min-h-screen w-full bg-slate-50/50 flex flex-col overflow-x-hidden relative text-slate-800 antialiased">
      {toast.show && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-[9999] flex items-center gap-3 bg-white px-5 py-3.5 rounded-2xl shadow-xl transition-all duration-300 border border-slate-100">
          <div
            className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
              toast.type === "success"
                ? "bg-emerald-50 text-emerald-600"
                : "bg-rose-50 text-rose-600"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">
              {toast.type === "success" ? "Success" : "Notification"}
            </p>
            <p className="text-xs text-slate-500 font-medium">
              {toast.message}
            </p>
          </div>
        </div>
      )}

      {showPunchOutCamera && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 transition-all duration-300">
          <div className="bg-white p-5 sm:p-6 rounded-3xl w-full max-w-sm shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Punch Out Photo
                </h3>
                <p className="text-xs text-slate-500">
                  Capture photo to complete shift
                </p>
              </div>
              <button
                onClick={() => setShowPunchOutCamera(false)}
                className="h-8 w-8 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black mb-5 border-2 border-slate-100 shadow-inner">
              <Webcam
                audio={false}
                ref={punchOutWebcamRef}
                screenshotFormat="image/jpeg"
                videoConstraints={{ facingMode: "user" }}
                className="w-full h-auto object-cover aspect-square"
              />
            </div>

            <button
              onClick={confirmPunchOut}
              disabled={punchOutLoading}
              className="w-full py-3.5 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-rose-500/25"
            >
              {punchOutLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Camera className="h-5 w-5" />
                  <span>Capture & Punch Out</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 top-0 z-30 h-16 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Ecurve Logo" className="h-9 object-contain" />
          <div className="hidden md:block pl-3 border-l border-slate-200">
            <h1 className="text-sm font-bold text-slate-900 leading-tight">
              ECURVE DIGITAL
            </h1>
            <p className="text-[11px] text-slate-400">
              Enterprise Resource Planning
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 bg-slate-100/70 border border-slate-200/80 px-3.5 py-1.5 rounded-xl text-xs font-medium text-slate-600">
            <Clock className="h-3.5 w-3.5 text-sky-500" />
            <span>
              Shift:{" "}
              <strong className="font-mono text-slate-900">
                {formatTimer(workSeconds)}
              </strong>
            </span>
          </div>

          {showLogoutOption && (
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white border border-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm shadow-slate-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          )}

          <button
            onClick={handlePunchOutClick}
            disabled={punchOutLoading}
            className="flex items-center gap-2 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 text-xs font-bold rounded-xl transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {punchOutLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            <span>{punchOutLoading ? "Processing..." : "Punch Out"}</span>
          </button>
        </div>
      </nav>

      <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-64 flex-col border-r border-slate-200/80 bg-white lg:flex">
        <p className="px-6 pb-3 pt-6 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Workspace
        </p>
        <div className="flex flex-col gap-1 px-3">
          {dashboardTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-sky-500 text-white shadow-sm shadow-sky-500/20"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{tab.label}</span>
                {tab.id === "assigned-tasks" &&
                  pendingAssignedTasks.length > 0 && (
                    <span
                      className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-rose-100 text-rose-600"
                      }`}
                    >
                      {pendingAssignedTasks.length}
                    </span>
                  )}
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col pt-16 lg:pl-64">
        <div className="sticky top-16 z-20 w-full overflow-x-auto border-b border-slate-200/80 bg-white px-4 lg:hidden">
          <div className="flex items-center gap-2 py-2.5">
            {dashboardTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? "bg-sky-500 text-white shadow-sm shadow-sky-500/20"
                      : "border border-slate-200/70 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === "assigned-tasks" &&
                    pendingAssignedTasks.length > 0 && (
                      <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                        {pendingAssignedTasks.length}
                      </span>
                    )}
                </button>
              );
            })}
          </div>
        </div>

        <main className="flex-1 max-w-6xl mx-auto w-full p-4 sm:p-8 space-y-6">
          <div className="w-full bg-gradient-to-r from-emerald-50/70 via-white to-sky-50/60 border border-emerald-200/70 rounded-3xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative flex items-center justify-center">
                  <span className="absolute inline-flex h-12 w-12 rounded-full bg-emerald-400 opacity-30 animate-ping"></span>
                  <div className="relative h-11 w-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                    <Clock className="h-6 w-6" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <span className="text-[11px] uppercase tracking-wider font-bold text-emerald-700">
                      {todayAttendance?.status === "punched-in"
                        ? "Punched In & Active"
                        : "Attendance Active"}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                    Welcome back, {empName}
                  </h3>
                  {todayAttendance?.fullDateString && (
                    <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      <span>{todayAttendance.fullDateString}</span>
                    </p>
                  )}
                  {!todayAttendance && (
                    <button
                      onClick={() => navigate("/punch-in")}
                      className="mt-3 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition-colors hover:bg-sky-600"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Punch In
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="col-span-2 rounded-2xl border border-white/80 bg-white px-4 py-2.5 shadow-sm sm:col-span-1">
                  <span className="block text-[11px] font-semibold text-slate-400">
                    India time
                  </span>
                  <span
                    className="mt-0.5 block font-mono text-lg font-extrabold tabular-nums text-sky-700"
                    aria-label={`Current India time ${formatIndiaClock(currentTime)}`}
                  >
                    {formatIndiaClock(currentTime)}
                  </span>
                </div>
                <div className="bg-white border border-emerald-100 rounded-2xl px-4 py-2.5 shadow-sm">
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    Today's Punch In
                  </span>
                  <span className="text-sm font-mono font-extrabold text-emerald-600 block mt-0.5">
                    {punchInTime || todayAttendance?.time || "--:--:--"}
                  </span>
                </div>

                <div className="bg-white border border-slate-200/70 rounded-2xl px-4 py-2.5 shadow-sm">
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    Active Time
                  </span>
                  <span className="text-sm font-mono font-extrabold text-slate-800 block mt-0.5">
                    {formatTimer(workSeconds)}
                  </span>
                </div>

                <div className="bg-white border border-slate-200/70 rounded-2xl px-4 py-2.5 shadow-sm flex flex-col justify-center">
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    Current Status
                  </span>
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 mt-0.5 uppercase tracking-wide">
                    <CheckCircle className="h-3.5 w-3.5" />
                    <span>{todayAttendance?.status || "On Duty"}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {activeTab === "dashboard" && (
            <div className="space-y-6">
              <div className="dashboard-enter flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
                    Your workspace
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                    Productivity overview
                  </h2>
                </div>
                <p className="text-xs font-medium text-slate-500">
                  Based on your assigned tasks
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div className="dashboard-enter dashboard-enter-delay-1 rounded-3xl border border-sky-100 bg-gradient-to-br from-white to-sky-50 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      Productivity
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
                      <TrendingUp className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-4 text-3xl font-extrabold text-slate-900">
                    {assignedTasksLoading ? "—" : `${productivityPercent}%`}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {assignedTasksLoading
                      ? "Loading assigned tasks..."
                      : `${completedAssignedTasks.length} of ${assignedTasks.length} tasks completed`}
                  </p>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-sky-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-1000"
                      style={{ width: `${productivityPercent}%` }}
                    />
                  </div>
                </div>

                <div className="dashboard-enter dashboard-enter-delay-2 rounded-3xl border border-amber-100 bg-gradient-to-br from-white to-amber-50 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      Pending tasks
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
                      <AlertTriangle className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-4 text-3xl font-extrabold text-slate-900">
                    {assignedTasksLoading ? "—" : pendingAssignedTasks.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Assigned tasks still needing attention
                  </p>
                </div>

                <div className="dashboard-enter dashboard-enter-delay-3 rounded-3xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50 p-5 shadow-sm sm:col-span-2 xl:col-span-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      Working hours
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                      <Clock className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-4 font-mono text-3xl font-extrabold text-slate-900">
                    {formatTimer(workSeconds)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Time tracked for your current shift
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
                <section className="dashboard-enter dashboard-enter-delay-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-7">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Productivity graph
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Completed and pending tasks
                      </p>
                    </div>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-500">
                      All assigned tasks
                    </span>
                  </div>

                  <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-[180px_1fr]">
                    <div className="relative mx-auto h-40 w-40">
                      <svg
                        viewBox="0 0 100 100"
                        className="h-full w-full -rotate-90"
                        role="img"
                        aria-label={`Task productivity ${productivityPercent}%`}
                      >
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="#e2e8f0"
                          strokeWidth="9"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="#0ea5e9"
                          strokeWidth="9"
                          strokeLinecap="round"
                          style={{
                            "--productivity-stroke": productivityStroke,
                            "--productivity-circumference":
                              productivityCircumference,
                          }}
                          className="dashboard-productivity-ring"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-extrabold text-slate-900">
                          {assignedTasksLoading
                            ? "—"
                            : `${productivityPercent}%`}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          complete
                        </span>
                      </div>
                    </div>

                    <div className="flex h-44 items-end justify-around gap-5 border-b border-l border-slate-200 px-4 pb-0">
                      {[
                        {
                          label: "Completed",
                          value: completedAssignedTasks.length,
                          barColor: "from-emerald-400 to-emerald-600",
                        },
                        {
                          label: "Pending",
                          value: pendingAssignedTasks.length,
                          barColor: "from-amber-300 to-orange-500",
                        },
                        {
                          label: "All tasks",
                          value: assignedTasks.length,
                          barColor: "from-sky-400 to-indigo-500",
                        },
                      ].map((bar, index) => {
                        const height =
                          assignedTasks.length > 0
                            ? Math.max(
                                8,
                                (bar.value / assignedTasks.length) * 100,
                              )
                            : 8;
                        return (
                          <div
                            key={bar.label}
                            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                          >
                            <span className="text-xs font-bold text-slate-700">
                              {assignedTasksLoading ? "—" : bar.value}
                            </span>
                            <div
                              className={`dashboard-chart-bar w-full max-w-12 rounded-t-xl bg-gradient-to-t ${bar.barColor}`}
                              style={{
                                height: `${height}%`,
                                animationDelay: `${index * 120}ms`,
                              }}
                            />
                            <span className="mb-2 text-center text-[10px] font-semibold text-slate-500">
                              {bar.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                <section className="dashboard-enter dashboard-enter-delay-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Pending tasks
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Your next items to focus on
                      </p>
                    </div>
                    <button
                      onClick={() => handleTabChange("assigned-tasks")}
                      className="shrink-0 rounded-xl px-3 py-2 text-xs font-bold text-sky-600 transition-colors hover:bg-sky-50"
                    >
                      View all
                    </button>
                  </div>

                  <div className="mt-5 space-y-3">
                    {assignedTasksLoading ? (
                      <div className="flex items-center justify-center gap-2 py-8 text-xs font-medium text-slate-500">
                        <Loader2 className="h-4 w-4 animate-spin text-sky-500" />
                        Loading tasks...
                      </div>
                    ) : assignedTasksError ? (
                      <p className="rounded-2xl bg-rose-50 p-4 text-xs text-rose-700">
                        {assignedTasksError}
                      </p>
                    ) : dashboardAssignedTasks.length ? (
                      dashboardAssignedTasks.slice(0, 4).map((task) => (
                        <div
                          key={task._id || task.id || task.title}
                          className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 transition-colors hover:border-sky-100 hover:bg-sky-50/50"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                            <ListTodo className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-800">
                              {task.title || "Untitled task"}
                            </p>
                            <p className="mt-1 truncate text-[11px] text-slate-500">
                              {task.projectName || "General"}
                              {task.dueDate &&
                                ` · Due ${new Date(`${task.dueDate.split("T")[0]}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-1 text-[9px] font-bold uppercase text-amber-700">
                            {task.status || "Pending"}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/60 px-4 py-8 text-center">
                        <CheckCircle className="mx-auto h-7 w-7 text-emerald-500" />
                        <p className="mt-2 text-xs font-bold text-slate-700">
                          All caught up!
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          No pending assigned tasks.
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <section className="dashboard-enter rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-600">
                        Your calendar
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-slate-900">
                        {calendarMonthLabel}
                      </h3>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                      <Calendar className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{fullIndiaDate}</p>
                  <div className="mt-4 grid grid-cols-7 gap-1 text-center">
                    {["S", "M", "T", "W", "T", "F", "S"].map(
                      (weekday, index) => (
                        <span
                          key={`${weekday}-${index}`}
                          className="py-1 text-[10px] font-bold uppercase text-slate-400"
                        >
                          {weekday}
                        </span>
                      ),
                    )}
                    {calendarCells.map((day, index) =>
                      day ? (
                        <span
                          key={day}
                          aria-current={day === indiaDay ? "date" : undefined}
                          className={`mx-auto flex h-8 w-8 items-center justify-center rounded-xl text-xs font-semibold ${
                            day === indiaDay
                              ? "bg-sky-600 text-white shadow-sm shadow-sky-600/25"
                              : "text-slate-600"
                          }`}
                        >
                          {day}
                        </span>
                      ) : (
                        <span key={`empty-${index}`} aria-hidden="true" />
                      ),
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange("hrms-reports")}
                    className="mt-4 flex w-full items-center justify-between rounded-xl border border-sky-100 bg-sky-50/70 px-3.5 py-3 text-left text-xs font-bold text-sky-700 transition-colors hover:bg-sky-100"
                  >
                    <span>View attendance calendar</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </section>

                <section className="dashboard-enter dashboard-enter-delay-1 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-7">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600">
                      People & operations
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">
                      HRMS quick access
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Attendance, leave and payroll in one place.
                    </p>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    {[
                      {
                        id: "hrms-reports",
                        title: "Attendance",
                        detail: "Monthly calendar & reports",
                        icon: Calendar,
                        color: "bg-sky-50 text-sky-600",
                      },
                      {
                        id: "leave",
                        title: "Leave",
                        detail: "Apply and track requests",
                        icon: CalendarOff,
                        color: "bg-violet-50 text-violet-600",
                      },
                      {
                        id: "salary",
                        title: "Salary slips",
                        detail: "View compensation details",
                        icon: CreditCard,
                        color: "bg-emerald-50 text-emerald-600",
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleTabChange(item.id)}
                          className="group rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-sky-200 hover:bg-white hover:shadow-md"
                        >
                          <span
                            className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="mt-3 block text-sm font-bold text-slate-800">
                            {item.title}
                          </span>
                          <span className="mt-1 block text-[11px] text-slate-500">
                            {item.detail}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeTab === "assigned-tasks" && (
            <section className="space-y-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
                    Your workload
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                    Assigned Tasks
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    All tasks assigned to you. Filter by due date if needed.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      value={assignedDateFilter}
                      onChange={(event) =>
                        setAssignedDateFilter(event.target.value)
                      }
                      aria-label="Filter assigned tasks by due date"
                      className="bg-transparent text-xs font-semibold text-slate-700 outline-none"
                    />
                  </label>
                  <button
                    onClick={() => setAssignedDateFilter("")}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                  >
                    All dates
                  </button>
                  <button
                    onClick={fetchAssignedTasks}
                    disabled={assignedTasksLoading}
                    aria-label="Refresh assigned tasks"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${assignedTasksLoading ? "animate-spin" : ""}`}
                    />
                  </button>
                </div>
              </div>

              {assignedTasksError && (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span>{assignedTasksError}</span>
                  <button
                    onClick={fetchAssignedTasks}
                    className="shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-bold text-rose-700 shadow-sm"
                  >
                    Try again
                  </button>
                </div>
              )}

              {assignedTasksLoading ? (
                <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-16 text-xs font-medium text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
                  Loading assigned tasks...
                </div>
              ) : assignedTasksError ? null : visibleAssignedTasks.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {visibleAssignedTasks.map((task) => {
                    const dueDate = task.dueDate?.split("T")[0];
                    const formattedDueDate = dueDate
                      ? new Date(`${dueDate}T00:00:00`).toLocaleDateString(
                          "en-IN",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )
                      : "No due date";
                    const trainerName = task.trainerId?.name || "Trainer";
                    const trainerEmail = task.trainerId?.email;
                    const clientName = task.activeClientId?.clientName;

                    return (
                      <article
                        key={task._id || task.id}
                        className="dashboard-enter rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-sky-600">
                              {task.projectName ||
                                task.activeClientId?.projectName ||
                                "Assigned project"}
                            </p>
                            <h3 className="mt-1 text-base font-bold text-slate-900">
                              {task.title || "Untitled task"}
                            </h3>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                              task.status === "Completed"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {task.status || "Pending"}
                          </span>
                        </div>

                        {task.description && (
                          <p className="mt-3 text-xs leading-relaxed text-slate-600">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
                          <div className="flex items-start gap-2">
                            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                Due date
                              </p>
                              <p className="mt-0.5 text-xs font-semibold text-slate-700">
                                {formattedDueDate}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                Assigned by trainer
                              </p>
                              <p className="mt-0.5 truncate text-xs font-semibold text-slate-700">
                                {trainerName}
                              </p>
                              {trainerEmail && (
                                <p className="truncate text-[10px] text-slate-500">
                                  {trainerEmail}
                                </p>
                              )}
                            </div>
                          </div>
                          {clientName && (
                            <div className="flex items-start gap-2 sm:col-span-2">
                              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                  Client
                                </p>
                                <p className="mt-0.5 text-xs font-semibold text-slate-700">
                                  {clientName}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
                  <ListTodo className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-bold text-slate-700">
                    No assigned tasks found
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Assigned tasks will appear here.
                  </p>
                </div>
              )}
            </section>
          )}

          {activeTab === "my-submissions" && (
            <section className="space-y-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
                    Your activity
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                    My Daily Updates
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    View daily updates and files you submitted for assigned
                    tasks.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      value={submissionDate}
                      onChange={(event) => {
                        const date = event.target.value || getIndiaDateString();
                        setSubmissionDate(date);
                        setSubmissionStatusFilter("all");
                        fetchEmployeeSubmissions(date);
                      }}
                      aria-label="Filter my submissions by date"
                      className="bg-transparent text-xs font-semibold text-slate-700 outline-none"
                    />
                  </label>
                  <button
                    onClick={() => fetchEmployeeSubmissions(submissionDate)}
                    disabled={employeeSubmissionsLoading}
                    aria-label="Refresh my submissions"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${employeeSubmissionsLoading ? "animate-spin" : ""}`}
                    />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">
                    Total updates · {submissionDate}
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900">
                    {employeeSubmissionsLoading
                      ? "—"
                      : employeeSubmissions.length}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">India time</p>
                </div>
                <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">
                    Total completed tasks
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-emerald-600">
                    {employeeSubmissionsLoading
                      ? "—"
                      : completedSubmissionTaskCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">
                    Total pending tasks
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-amber-600">
                    {employeeSubmissionsLoading
                      ? "—"
                      : pendingSubmissionTaskCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Includes tasks still in progress
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <span className="mr-1 text-xs font-semibold text-slate-500">
                  Show:
                </span>
                {[
                  {
                    id: "all",
                    label: "All updates",
                    count: employeeSubmissions.length,
                  },
                  {
                    id: "pending",
                    label: "Pending",
                    count: pendingSubmissionTaskCount,
                  },
                  {
                    id: "completed",
                    label: "Completed",
                    count: completedSubmissionTaskCount,
                  },
                ].map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => setSubmissionStatusFilter(filter.id)}
                    aria-pressed={submissionStatusFilter === filter.id}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                      submissionStatusFilter === filter.id
                        ? "bg-sky-500 text-white"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {filter.label} ({filter.count})
                  </button>
                ))}
              </div>

              {employeeSubmissionsError && (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span>{employeeSubmissionsError}</span>
                  <button
                    onClick={() => fetchEmployeeSubmissions(submissionDate)}
                    className="shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-bold text-rose-700 shadow-sm"
                  >
                    Try again
                  </button>
                </div>
              )}

              {employeeSubmissionsLoading ? (
                <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-16 text-xs font-medium text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
                  Loading your submissions...
                </div>
              ) : employeeSubmissionsError ? null : visibleEmployeeSubmissions.length ? (
                <div className="space-y-4">
                  {visibleEmployeeSubmissions.map((submission) => {
                    const status = submission.taskStatus || "In progress";
                    const statusClass =
                      status.toLowerCase() === "completed"
                        ? "bg-emerald-50 text-emerald-700"
                        : status.toLowerCase() === "pending"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-sky-50 text-sky-700";

                    return (
                      <article
                        key={submission.submissionId}
                        className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all hover:border-sky-200 hover:shadow-md"
                      >
                        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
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
                          <span
                            className={`w-fit rounded-full px-3 py-1.5 text-[10px] font-bold uppercase ${statusClass}`}
                          >
                            {status}
                          </span>
                        </div>

                        <div className="mx-5 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:mx-6 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                              Trainer review
                            </p>
                            <span
                              className={`mt-1 inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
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
                          <div className="sm:max-w-[70%] sm:text-right">
                            {submission.reviewComment && (
                              <p className="text-xs text-slate-600">
                                {submission.reviewComment}
                              </p>
                            )}
                            {submission.reviewedAt && (
                              <p className="mt-1 text-[10px] text-slate-400">
                                Reviewed{" "}
                                {formatIndiaDateTime(submission.reviewedAt)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mx-5 rounded-2xl bg-slate-50 p-4 sm:mx-6">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Your daily update
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                            {submission.description ||
                              "No update description provided."}
                          </p>
                        </div>

                        <div className="mx-5 mt-4 grid gap-3 sm:mx-6 sm:grid-cols-2 lg:grid-cols-3">
                          <div className="flex items-start gap-2 rounded-xl border border-slate-100 p-3">
                            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                Submitted
                              </p>
                              <p className="mt-0.5 text-xs font-semibold text-slate-700">
                                {formatIndiaDateTime(submission.submittedAt)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-start gap-2 rounded-xl border border-slate-100 p-3">
                            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                Deadline
                              </p>
                              <p className="mt-0.5 text-xs font-semibold text-slate-700">
                                {submission.deadline
                                  ? new Date(
                                      `${submission.deadline.split("T")[0]}T00:00:00`,
                                    ).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })
                                  : "—"}
                              </p>
                            </div>
                          </div>
                          {submission.trainer?.name && (
                            <div className="flex items-start gap-2 rounded-xl border border-slate-100 p-3">
                              <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                  Trainer
                                </p>
                                <p className="mt-0.5 truncate text-xs font-semibold text-slate-700">
                                  {submission.trainer.name}
                                </p>
                                {submission.trainer.email && (
                                  <p className="truncate text-[10px] text-slate-500">
                                    {submission.trainer.email}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                          {submission.activeClient?.clientName && (
                            <div className="rounded-xl border border-slate-100 p-3 text-xs text-slate-500 sm:col-span-2 lg:col-span-3">
                              Client:{" "}
                              <span className="font-semibold text-slate-700">
                                {submission.activeClient.clientName}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="mx-5 mb-5 mt-4 sm:mx-6 sm:mb-6">
                          <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Uploaded photo / file
                          </p>
                          {submission.imageUrl ? (
                            <div className="w-fit max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
                              <img
                                src={submission.imageUrl}
                                alt={`Upload for ${submission.title || "task"}`}
                                loading="lazy"
                                className="h-48 w-64 max-w-full object-contain"
                              />
                            </div>
                          ) : (
                            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-xs text-slate-400">
                              No photo or file was uploaded with this update.
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
                  <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-bold text-slate-700">
                    {employeeSubmissions.length
                      ? `No ${submissionStatusFilter} tasks on this date`
                      : "No daily updates on this date"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {employeeSubmissions.length
                      ? "Choose another status filter to see other updates."
                      : "Submitted updates and attachments will appear here."}
                  </p>
                </div>
              )}
            </section>
          )}

          {activeTab === "client-projects" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Assigned Client Projects & Week-Wise Schedule
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review your assigned week and day-wise tasks and submit work
                  proofs.
                </p>
              </div>

              {clientProjectsLoading ? (
                <div className="py-20 flex justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
                </div>
              ) : clientProjects.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400 bg-white rounded-3xl border border-slate-200 shadow-sm">
                  No active client projects assigned to you yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {clientProjects.map((proj) => (
                    <div
                      key={proj._id}
                      className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 bg-sky-100 text-sky-700 rounded-lg flex items-center gap-1.5">
                            <Building2 className="h-3 w-3" />
                            {proj.clientName}
                          </span>
                          {proj.monthYear && (
                            <span className="text-[11px] font-mono text-slate-400">
                              Month/Year: {proj.monthYear}
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900">
                          {proj.projectName}
                        </h3>
                        {proj.description && (
                          <p className="text-xs text-slate-600">
                            {proj.description}
                          </p>
                        )}

                        <div className="pt-2 border-t border-slate-100 space-y-3">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                            Assigned Week & Day Schedule:
                          </span>
                          <div className="space-y-2.5">
                            {proj.tasks?.map((t) => {
                              const isTaskSubmitted = (
                                proj.submissions || []
                              ).some(
                                (sub) =>
                                  sub.taskId?.toString() === t._id?.toString(),
                              );

                              return (
                                <div
                                  key={t._id}
                                  className="text-xs bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                                      {t.week}
                                    </span>
                                    {isTaskSubmitted ? (
                                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                                        <CheckCircle className="h-3 w-3" />{" "}
                                        Submitted
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                        Pending
                                      </span>
                                    )}
                                  </div>

                                  <p className="text-slate-900 font-semibold">
                                    {t.text}
                                  </p>

                                  <div className="flex flex-wrap gap-1 pt-1">
                                    {t.days?.map((day, dIdx) => (
                                      <span
                                        key={dIdx}
                                        className="text-[10px] bg-sky-50 text-sky-700 border border-sky-100 px-2 py-0.5 rounded-md font-semibold"
                                      >
                                        {day}
                                      </span>
                                    ))}
                                  </div>

                                  {!isTaskSubmitted && (
                                    <form
                                      onSubmit={(e) =>
                                        handleClientTaskSubmit(
                                          e,
                                          proj._id,
                                          t._id,
                                        )
                                      }
                                      className="pt-2 border-t border-slate-200 space-y-2 mt-2"
                                    >
                                      <input
                                        type="text"
                                        placeholder="Remarks / comments (optional)"
                                        value={clientComment}
                                        onChange={(e) =>
                                          setClientComment(e.target.value)
                                        }
                                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-sky-500"
                                      />
                                      <div className="flex items-center gap-2">
                                        <input
                                          type="file"
                                          accept="image/*"
                                          onChange={(e) =>
                                            setClientScreenshot(
                                              e.target.files[0],
                                            )
                                          }
                                          className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-[10px] file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
                                        />
                                        <button
                                          type="submit"
                                          disabled={submittingTaskId === t._id}
                                          className="px-4 py-1.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-sm shadow-sky-500/20 flex items-center justify-center gap-1 cursor-pointer shrink-0"
                                        >
                                          {submittingTaskId === t._id && (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                          )}
                                          <span>Submit</span>
                                        </button>
                                      </div>
                                    </form>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 space-y-2">
                          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wide">
                            Your Submissions History:
                          </span>

                          {proj.submissions?.length > 0 ? (
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                              {proj.submissions.map((sub, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100 text-xs space-y-1"
                                >
                                  <p className="font-bold text-slate-800">
                                    {sub.taskText}
                                  </p>
                                  {sub.comment && (
                                    <p className="text-slate-500 italic">
                                      "{sub.comment}"
                                    </p>
                                  )}
                                  {sub.screenshot && (
                                    <button
                                      onClick={() =>
                                        setModalImage(sub.screenshot)
                                      }
                                      className="text-[11px] font-bold text-sky-600 hover:underline flex items-center gap-1 cursor-pointer pt-0.5"
                                    >
                                      <Eye className="h-3 w-3" /> View
                                      Screenshot Proof
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400 italic">
                              No submissions made yet.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "tasks" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Daily Task Update
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Share today's progress on a trainer-assigned task
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      value={selectedFilterDate}
                      onChange={(e) => setSelectedFilterDate(e.target.value)}
                      className="text-xs font-semibold text-slate-700 outline-none bg-transparent cursor-pointer"
                    />
                  </div>

                  <div className="text-xs font-semibold px-3 py-2 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 shrink-0">
                    {completedCount} / {filteredTasks.length} Completed
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleSubmitDailyUpdate}
                className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-sky-500" />
                    <span>Submit today's work update</span>
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    multipart/form-data
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                      Assigned task <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={taskForm.taskId}
                      onChange={(event) =>
                        setTaskForm({ ...taskForm, taskId: event.target.value })
                      }
                      disabled={
                        assignedTasksLoading || assignedTasks.length === 0
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 outline-none transition-colors focus:border-sky-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="">
                        {assignedTasksLoading
                          ? "Loading assigned tasks..."
                          : assignedTasks.length
                            ? "Select an assigned task"
                            : "No assigned tasks available"}
                      </option>
                      {assignedTasks.map((task) => (
                        <option key={task._id} value={task._id}>
                          {task.projectName || "Project"} — {task.title}
                        </option>
                      ))}
                    </select>
                    {!assignedTasksLoading &&
                      !assignedTasksError &&
                      assignedTasks.length === 0 && (
                        <p className="mt-1.5 text-[11px] text-slate-500">
                          Tasks assigned to you by your trainer will appear
                          here.
                        </p>
                      )}
                    {assignedTasksError && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <p className="text-[11px] text-rose-600">
                          {assignedTasksError}
                        </p>
                        <button
                          type="button"
                          onClick={fetchAssignedTasks}
                          className="shrink-0 text-[11px] font-bold text-sky-600 hover:underline"
                        >
                          Retry
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                      Screenshot / file (optional)
                    </label>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      id="task-image-input"
                    />
                    <label
                      htmlFor="task-image-input"
                      className="w-full px-3.5 py-2 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-xs text-slate-600 flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-colors"
                    >
                      <span className="truncate">
                        {taskForm.image
                          ? taskForm.image.name
                          : "Choose a screenshot or file..."}
                      </span>
                      <Paperclip className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-2" />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Today's work update <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe the work you completed on this assigned task today..."
                    value={taskForm.description}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, description: e.target.value })
                    }
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-sky-500 resize-none transition-colors"
                  />
                </div>

                {taskForm.image && (
                  <div className="flex items-center gap-3 p-2 bg-slate-50 border border-slate-200 rounded-xl w-fit">
                    {previewImage ? (
                      <img
                        src={previewImage}
                        alt="Upload preview"
                        className="h-12 w-12 object-cover rounded-lg border border-slate-200"
                      />
                    ) : (
                      <Paperclip className="ml-2 h-5 w-5 text-slate-500" />
                    )}
                    <div className="pr-2">
                      <p className="text-[11px] font-bold text-slate-700 truncate max-w-[200px]">
                        {taskForm.image?.name}
                      </p>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="text-[10px] text-rose-500 hover:underline font-semibold cursor-pointer"
                      >
                        Remove File
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={taskSubmitLoading}
                    className="px-5 py-2.5 bg-sky-500 hover:bg-sky-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl shadow-sm shadow-sky-500/20 flex items-center gap-2 cursor-pointer transition-all"
                  >
                    {taskSubmitLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span>
                      {taskSubmitLoading
                        ? "Submitting update..."
                        : "Submit daily update"}
                    </span>
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                    Assigned tasks due: {selectedFilterDate}
                  </h3>
                  <span className="text-xs text-slate-400">
                    Total: {filteredTasks.length}
                  </span>
                </div>

                {assignedTasksLoading ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                    <Loader2 className="h-6 w-6 text-sky-500 animate-spin mx-auto mb-2" />
                    <p className="text-xs text-slate-500 font-medium">
                      Loading assigned tasks...
                    </p>
                  </div>
                ) : assignedTasksError ? (
                  <div
                    role="alert"
                    className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center"
                  >
                    <p className="text-xs font-semibold text-rose-700">
                      {assignedTasksError}
                    </p>
                    <button
                      type="button"
                      onClick={fetchAssignedTasks}
                      className="mt-3 rounded-xl bg-white px-3 py-2 text-xs font-bold text-rose-700 shadow-sm"
                    >
                      Reload assigned tasks
                    </button>
                  </div>
                ) : currentTasks.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                    <CheckSquare className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-700">
                      No tasks found for this date
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Select a different due date to see other assigned tasks.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {currentTasks.map((task) => {
                      const taskId = task._id || task.id;
                      const isDone = task.status === "Completed";
                      const imageUrl = task.imageUrl || task.image || null;

                      return (
                        <div
                          key={taskId}
                          className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                            isDone
                              ? "bg-slate-50 border-slate-200/80 opacity-75"
                              : "bg-white border-slate-200 shadow-sm hover:border-slate-300"
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                              <div className="mt-0.5 shrink-0">
                                {isDone ? (
                                  <CheckCircle className="h-5 w-5 text-emerald-500" />
                                ) : (
                                  <div className="h-5 w-5 rounded-full border-2 border-slate-300 flex items-center justify-center">
                                    <div className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                                  </div>
                                )}
                              </div>

                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200/60">
                                    {task.projectName}
                                  </span>
                                  <h4
                                    className={`text-sm font-bold ${
                                      isDone
                                        ? "line-through text-slate-400"
                                        : "text-slate-800"
                                    }`}
                                  >
                                    {task.title}
                                  </h4>
                                </div>

                                <p
                                  className={`text-xs ${
                                    isDone ? "text-slate-400" : "text-slate-600"
                                  } leading-relaxed`}
                                >
                                  {task.description}
                                </p>

                                {imageUrl && typeof imageUrl === "string" && (
                                  <div className="mt-2 pt-1">
                                    <a
                                      href={imageUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 text-xs text-sky-600 hover:underline font-semibold bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100"
                                    >
                                      <ImageIcon className="h-3.5 w-3.5" />
                                      <span>View Proof Attachment</span>
                                    </a>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-md ${
                                    task.status === "Pending"
                                      ? "bg-amber-50 text-amber-600 border border-amber-200"
                                      : "bg-emerald-50 text-emerald-600 border border-emerald-200"
                                  }`}
                                >
                                  {task.status || "Pending"}
                                </span>
                              </div>

                              <div className="flex items-center gap-3">
                                {task.dueDate && (
                                  <span className="text-[11px] text-slate-400 font-mono">
                                    Due: {task.dueDate.split("T")[0]}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {filteredTasks.length > itemsPerPage && (
                  <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm mt-4">
                    <div className="text-xs text-slate-500">
                      Showing{" "}
                      <strong className="text-slate-800">
                        {indexOfFirstItem + 1}
                      </strong>{" "}
                      to{" "}
                      <strong className="text-slate-800">
                        {Math.min(indexOfLastItem, filteredTasks.length)}
                      </strong>{" "}
                      of{" "}
                      <strong className="text-slate-800">
                        {filteredTasks.length}
                      </strong>{" "}
                      tasks
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() =>
                          setCurrentPage((prev) => Math.max(prev - 1, 1))
                        }
                        disabled={currentPage === 1}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (num) => (
                          <button
                            key={num}
                            onClick={() => setCurrentPage(num)}
                            className={`h-7 w-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              currentPage === num
                                ? "bg-sky-500 text-white shadow-sm"
                                : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {num}
                          </button>
                        ),
                      )}

                      <button
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(prev + 1, totalPages),
                          )
                        }
                        disabled={currentPage === totalPages}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "profile" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden relative">
                  <div className="h-3 bg-gradient-to-r from-sky-400 via-emerald-400 to-pink-500" />
                  <div className="w-16 h-3 bg-slate-200 rounded-full mx-auto mt-2" />

                  <div className="p-6 flex flex-col items-center text-center">
                    <img
                      src={logo}
                      alt="Ecurve"
                      className="h-10 object-contain mb-4"
                    />

                    <div className="w-24 h-24 rounded-full border-4 border-sky-100 p-1 bg-gradient-to-tr from-sky-400 to-emerald-400 mb-3 shadow-md overflow-hidden">
                      {employee?.profilePhoto ? (
                        <img
                          src={employee.profilePhoto}
                          alt={empName}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center font-bold text-2xl text-slate-700 uppercase">
                          {empName.slice(0, 2)}
                        </div>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900">
                      {empName}
                    </h3>
                    <p className="text-xs font-semibold text-sky-600 bg-sky-50 px-3 py-1 rounded-full mt-1">
                      {empDesignation}
                    </p>

                    <div className="w-full mt-6 space-y-2.5 text-xs text-left border-t border-b border-slate-100 py-4">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Employee ID</span>
                        <span className="font-bold text-slate-800">
                          {empId}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Department</span>
                        <span className="font-semibold text-slate-700">
                          {empDept}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Joining Date</span>
                        <span className="font-semibold text-slate-700">
                          {empJoiningDate}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Blood Group</span>
                        <span className="font-semibold text-slate-700">
                          O+ Positive
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Today's Punch In</span>
                        <span className="font-mono font-bold text-emerald-600 animate-pulse">
                          {punchInTime || todayAttendance?.time || "--:--:--"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-col items-center">
                      <QrCode className="h-12 w-12 text-slate-700" />
                      <span className="text-[10px] text-slate-400 font-mono mt-1">
                        AUTH-ECURVE-SECURE
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Personal Information
                  </h3>
                  <p className="text-xs text-slate-500">
                    Official employee credentials in Ecurve database
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-slate-400">Full Name</span>
                    <p className="font-bold text-slate-800 mt-1">{empName}</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-slate-400">Official Email</span>
                    <p className="font-bold text-slate-800 mt-1">{empEmail}</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-slate-400">Phone Number</span>
                    <p className="font-bold text-slate-800 mt-1">{empPhone}</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-slate-400">Department</span>
                    <p className="font-bold text-slate-800 mt-1">{empDept}</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-slate-400">Designation</span>
                    <p className="font-bold text-slate-800 mt-1">
                      {empDesignation}
                    </p>
                  </div>
                  <div className="p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-xl">
                    <span className="text-emerald-600 font-medium">
                      Today's Status
                    </span>
                    <p className="font-bold text-emerald-700 mt-1 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                      <span>
                        Punched In at{" "}
                        {punchInTime || todayAttendance?.time || "--:--:--"}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "projects" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Assigned Projects
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Overview of active digital solutions
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    title: "Ecurve ERP Platform",
                    status: "In Progress",
                    progress: 78,
                    team: 6,
                    due: "15 Oct 2026",
                  },
                  {
                    title: "Fintech Mobile App UI",
                    status: "In Review",
                    progress: 92,
                    team: 4,
                    due: "28 Sep 2026",
                  },
                  {
                    title: "Cloud Data Pipeline",
                    status: "Started",
                    progress: 34,
                    team: 5,
                    due: "10 Nov 2026",
                  },
                ].map((proj, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-[11px] font-bold text-sky-600 bg-sky-50 px-2.5 py-1 rounded-md">
                        {proj.status}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">
                        Due: {proj.due}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-sm">
                      {proj.title}
                    </h4>

                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                        <span>Progress</span>
                        <span>{proj.progress}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 rounded-full"
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex justify-between text-xs text-slate-500">
                      <span>Team Members</span>
                      <span className="font-bold text-slate-700">
                        {proj.team} Active
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "hrms-reports" && (
            <section className="space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
                  Employee reports
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                  HRMS Reports
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Select a month or year to view your HRMS report.
                </p>
              </div>

              <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Attendance & Payroll Report
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Choose one period; the report updates in this view.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={reportPeriod}
                      onChange={(event) => {
                        const nextPeriod = event.target.value;
                        setReportPeriod(nextPeriod);
                        setMonthlyReportLoading(Boolean(monthlyReportMonth));
                        setMonthlyReportError("");
                        const year = Number(yearlyReportYear);
                        setYearlyReportLoading(
                          nextPeriod === "yearly" &&
                            Number.isInteger(year) &&
                            year >= 2000 &&
                            year <= 9999,
                        );
                        setYearlyReportError("");
                      }}
                      aria-label="Choose report period"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-sky-400"
                    >
                      <option value="monthly">Month-wise</option>
                      <option value="yearly">Year-wise</option>
                    </select>

                    {reportPeriod === "monthly" ? (
                      <input
                        type="month"
                        value={monthlyReportMonth}
                        disabled={monthlyReportLoading}
                        onChange={(event) => {
                          const value = event.target.value;
                          setMonthlyReportMonth(value);
                          setMonthlyReport(null);
                          setMonthlyReportLoading(Boolean(value));
                          setMonthlyReportError(
                            value ? "" : "Select a month for the report.",
                          );
                        }}
                        aria-label="Select report month"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-sky-400"
                      />
                    ) : (
                      <input
                        type="number"
                        min="2000"
                        max="9999"
                        value={yearlyReportYear}
                        disabled={yearlyReportLoading}
                        onChange={(event) => {
                          const value = event.target.value;
                          const year = Number(value);
                          const validYear =
                            Number.isInteger(year) &&
                            year >= 2000 &&
                            year <= 9999;
                          setYearlyReportYear(value);
                          setYearlyReport(null);
                          setYearlyReportLoading(validYear);
                          setYearlyReportError(
                            validYear ? "" : "Enter a valid report year.",
                          );
                        }}
                        aria-label="Select report year"
                        className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-sky-400"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        reportPeriod === "monthly"
                          ? loadMonthlyReport(monthlyReportMonth)
                          : loadYearlyReport(yearlyReportYear)
                      }
                      disabled={
                        reportPeriod === "monthly"
                          ? monthlyReportLoading || !monthlyReportMonth
                          : yearlyReportLoading || !yearlyReportYear
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-sky-600 disabled:opacity-50"
                    >
                      {(
                        reportPeriod === "monthly"
                          ? monthlyReportLoading
                          : yearlyReportLoading
                      ) ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      Show Report
                    </button>
                  </div>
                </div>

                <CLQuotaSummary
                  quota={reportLeaveQuota}
                  loading={monthlyReportLoading}
                />

                {reportPeriod === "monthly" ? (
                  <>
                    {monthlyReportError && (
                      <p
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
                      >
                        {monthlyReportError}
                      </p>
                    )}
                    {monthlyReportLoading ? (
                      <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
                        <Loader2 className="h-4 w-4 animate-spin text-sky-500" />
                        Loading report...
                      </div>
                    ) : monthlyReport ? (
                      <div className="grid gap-3">
                        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                          <h4 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-600">
                            Daily Attendance Calendar
                          </h4>
                          <HRMSMonthlyCalendar
                            calendar={monthlyReport.calendar}
                            month={monthlyReportMonth}
                          />
                        </div>
                        {(monthlyReport.summary?.sundayDeductionTriggered !==
                          undefined ||
                          monthlyReport.summary?.sundayDeductionDays !==
                            undefined ||
                          monthlyReport.salary?.sundayDeduction !== undefined) && (
                          <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                            <h4 className="text-xs font-bold uppercase tracking-wide text-amber-800">
                              Sunday Deduction
                            </h4>
                            <div className="mt-3 grid gap-3 sm:grid-cols-3">
                              {monthlyReport.summary?.sundayDeductionTriggered !==
                                undefined && (
                                <div className="rounded-xl bg-white/80 p-3">
                                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                                    Status
                                  </p>
                                  <p className="mt-1 text-sm font-bold text-slate-800">
                                    {monthlyReport.summary
                                      .sundayDeductionTriggered
                                      ? "Deduction triggered"
                                      : "No deduction triggered"}
                                  </p>
                                </div>
                              )}
                              {monthlyReport.summary?.sundayDeductionDays !==
                                undefined && (
                                <div className="rounded-xl bg-white/80 p-3">
                                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                                    Deduction days
                                  </p>
                                  <p className="mt-1 text-sm font-bold text-slate-800">
                                    {monthlyReport.summary.sundayDeductionDays}
                                  </p>
                                </div>
                              )}
                              {monthlyReport.salary?.sundayDeduction !==
                                undefined && (
                                <div className="rounded-xl bg-white/80 p-3">
                                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                                    Amount
                                  </p>
                                  <p className="mt-1 text-sm font-bold text-slate-800">
                                    {typeof monthlyReport.salary
                                      .sundayDeduction === "number"
                                      ? `₹${monthlyReport.salary.sundayDeduction.toLocaleString("en-IN")}`
                                      : monthlyReport.salary.sundayDeduction}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                        {[
                          [
                            "Salary",
                            monthlyReport.salary,
                            ["sundayDeduction"],
                          ],
                          [
                            "Summary",
                            monthlyReport.summary,
                            ["sundayDeductionTriggered", "sundayDeductionDays"],
                          ],
                        ].map(([label, value, excludeKeys]) => (
                          <div
                            key={label}
                            className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                          >
                            <h4 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-600">
                              {label}
                            </h4>
                            <ReportValue value={value} excludeKeys={excludeKeys} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      !monthlyReportError && (
                        <p className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
                          Select a month to view your report.
                        </p>
                      )
                    )}
                  </>
                ) : (
                  <>
                    {yearlyReportError && (
                      <p
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
                      >
                        {yearlyReportError}
                      </p>
                    )}
                    {yearlyReportLoading ? (
                      <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
                        <Loader2 className="h-4 w-4 animate-spin text-sky-500" />
                        Loading report...
                      </div>
                    ) : yearlyReport ? (
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <ReportValue value={yearlyReport} />
                      </div>
                    ) : (
                      !yearlyReportError && (
                        <p className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
                          Select a year to view your report.
                        </p>
                      )
                    )}
                  </>
                )}
              </section>
            </section>
          )}

          {activeTab === "salary" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Salary & Compensation
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Monthly compensation configured by Administration
                </p>
              </div>

              {salaryLoading ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                  <Loader2 className="h-6 w-6 text-sky-500 animate-spin mx-auto mb-2" />
                  <p className="text-xs text-slate-500 font-medium">
                    Loading salary details...
                  </p>
                </div>
              ) : !salaryData ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                  <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                  <h3 className="text-sm font-bold text-slate-800">
                    No Salary Found
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Your salary has not been configured by the admin yet. Please
                    contact HR or administration.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                      <span className="text-xs text-slate-400 font-medium">
                        Monthly Gross (CTC)
                      </span>
                      <p className="text-2xl font-bold text-slate-900 mt-1">
                        {salaryData.formattedAmount}
                      </p>
                      <span className="text-[11px] text-emerald-600 font-semibold">
                        Configured by Administration
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                      <span className="text-xs text-slate-400 font-medium">
                        Estimated Take Home
                      </span>
                      <p className="text-2xl font-bold text-sky-600 mt-1">
                        {salaryData.formattedInHand}
                      </p>
                      <span className="text-[11px] text-slate-400">
                        After PF & Tax deductions
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                      <span className="text-xs text-slate-400 font-medium">
                        Estimated Deductions
                      </span>
                      <p className="text-2xl font-bold text-rose-500 mt-1">
                        {salaryData.formattedDeductions}
                      </p>
                      <span className="text-[11px] text-slate-400">
                        EPF: ₹{salaryData.epf.toLocaleString("en-IN")} | Tax: ₹
                        {salaryData.tax.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                    <h3 className="text-sm font-bold text-slate-900">
                      Salary Overview Breakdown
                    </h3>
                    <div className="divide-y divide-slate-100 text-xs">
                      <div className="py-2.5 flex justify-between">
                        <span className="text-slate-500">Base Salary</span>
                        <span className="font-bold text-slate-800">
                          {salaryData.formattedAmount}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span className="text-slate-500">
                          Provident Fund (EPF ~5%)
                        </span>
                        <span className="font-bold text-rose-500">
                          - ₹{salaryData.epf.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span className="text-slate-500">
                          Tax Deduction (~3%)
                        </span>
                        <span className="font-bold text-rose-500">
                          - ₹{salaryData.tax.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="py-3 flex justify-between text-sm font-bold bg-slate-50/50 px-2 rounded-xl">
                        <span className="text-slate-900">Net Disbursable</span>
                        <span className="text-emerald-600 font-mono">
                          {salaryData.formattedInHand}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "performance" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Performance Metrics
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Evaluation & Key Performance Indicators (KPIs)
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <h3 className="text-sm font-bold text-slate-800">
                    Sprint Delivery Efficiency
                  </h3>
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="flex justify-between font-semibold mb-1 text-slate-700">
                        <span>Code Quality Score</span>
                        <span>96%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 w-[96%]" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-semibold mb-1 text-slate-700">
                        <span>Task Completion Rate</span>
                        <span>88%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-500 w-[88%]" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-semibold mb-1 text-slate-700">
                        <span>On-Time Attendance</span>
                        <span>98%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 w-[98%]" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      Quarterly Appraisal Rating
                    </h3>
                    <div className="flex items-baseline gap-2 mt-4">
                      <span className="text-4xl font-extrabold text-slate-900">
                        4.8
                      </span>
                      <span className="text-sm text-slate-400 font-semibold">
                        / 5.0 Star
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      Ranked in Top 5% performance band across Ecurve Digital
                      Engineering division.
                    </p>
                  </div>
                  <div className="mt-4 p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-700 font-medium">
                    Eligibility for Annual Performance Bonus: Confirmed
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "leave" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">
                  Apply for Leave
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-5">
                  Submit your time off request with reason
                </p>

                <div className="mb-5">
                  <CLQuotaSummary
                    quota={leaveQuota}
                    loading={leaveHistoryLoading}
                    description="Current-month balance; future-date requests are checked by the server."
                  />
                </div>

                <form onSubmit={handleApplyLeave} className="space-y-4 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Leave Category
                    </label>
                    <select
                      value={leaveForm.type}
                      onChange={(event) =>
                        setLeaveForm((current) => ({
                          ...current,
                          type: event.target.value,
                          ...(isCasualLeaveType(event.target.value) &&
                          current.from
                            ? { to: current.from }
                            : {}),
                        }))
                      }
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-none focus:border-sky-500"
                    >
                      <option value="CL">Casual Leave (CL)</option>
                      <option value="Medical Leave">Medical Leave</option>
                      <option value="Earned Leave">Earned Leave</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">
                        Start Date
                      </label>
                      <input
                        type="date"
                        required
                        value={leaveForm.from}
                        onChange={(event) =>
                          setLeaveForm((current) => ({
                            ...current,
                            from: event.target.value,
                            ...(isCasualLeaveType(current.type)
                              ? { to: event.target.value }
                              : {}),
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">
                        End Date
                      </label>
                      <input
                        type="date"
                        required
                        value={leaveForm.to}
                        min={leaveForm.from || undefined}
                        max={
                          isCasualLeaveType(leaveForm.type)
                            ? leaveForm.from || undefined
                            : undefined
                        }
                        onChange={(event) =>
                          setLeaveForm((current) => ({
                            ...current,
                            to: event.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Reason for Leave
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Briefly state reason for taking leave..."
                      value={leaveForm.reason}
                      onChange={(e) =>
                        setLeaveForm({ ...leaveForm, reason: e.target.value })
                      }
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-none focus:border-sky-500 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={leaveSubmitting}
                    className="w-full py-3 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm shadow-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {leaveSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span>
                      {leaveSubmitting
                        ? "Submitting..."
                        : "Submit Leave Request"}
                    </span>
                  </button>
                </form>
              </div>

              <div className="lg:col-span-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-slate-900">
                    Leave History & Status
                  </h3>
                  <button
                    type="button"
                    onClick={fetchLeaveHistory}
                    disabled={leaveHistoryLoading}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    {leaveHistoryLoading ? "Refreshing..." : "Refresh"}
                  </button>
                </div>
                {leaveHistoryError && (
                  <div
                    role="alert"
                    className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span>{leaveHistoryError}</span>
                    <button
                      type="button"
                      onClick={fetchLeaveHistory}
                      className="shrink-0 rounded-lg bg-white px-3 py-2 font-bold text-rose-700 shadow-sm"
                    >
                      Try again
                    </button>
                  </div>
                )}
                {leaveHistoryLoading ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-sky-500" />
                    Loading leave history...
                  </div>
                ) : leaveHistoryError ? null : leaveHistory.length ? (
                  <div className="space-y-3 text-xs">
                    {leaveHistory.map((lh, index) => (
                      <div
                        key={lh.id || `${lh.from}-${lh.to}-${index}`}
                        className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl flex justify-between items-start"
                      >
                        <div className="space-y-1">
                          <p className="font-bold text-slate-800">{lh.type}</p>
                          <p className="text-slate-500 font-mono text-[11px]">
                            {lh.from} to {lh.to}
                          </p>
                          <p className="text-slate-400 italic">"{lh.reason}"</p>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                            ["approved", "accepted"].includes(
                              (lh.status || "").toLowerCase(),
                            )
                              ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                              : (lh.status || "").toLowerCase() === "rejected"
                                ? "bg-rose-50 text-rose-600 border border-rose-100"
                                : "bg-amber-50 text-amber-600 border border-amber-100"
                          }`}
                        >
                          {lh.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-xs text-slate-500">
                    No leave requests found.
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {modalImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative max-w-lg w-full bg-white rounded-3xl p-4 shadow-2xl flex flex-col items-center">
            <button
              onClick={() => setModalImage(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-sm font-bold text-slate-800 mb-3 self-start pl-2">
              Submission Screenshot Proof
            </h3>
            <img
              src={modalImage}
              alt="Preview"
              className="max-h-[75vh] w-auto rounded-2xl object-contain border border-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
