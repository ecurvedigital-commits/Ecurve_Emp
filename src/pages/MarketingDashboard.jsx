import NotificationBell from "../components/NotificationBell";
import MySubtasks from "../components/MySubtasks";
import MyAttendance from "../components/MyAttendance";
import MyDocuments from "../components/MyDocuments";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import {
  Activity,
  AlertCircle,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock3,
  CreditCard,
  FileUp,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MessageCircle,
  RefreshCw,
  Send,
  Target,
  TrendingUp,
  X,
  XCircle,
} from "lucide-react";
import logo from "../assets/logo.png";
import {
  punchInEmployee,
  punchOutEmployee,
} from "../service/api/attendance";
import {
  getMarketingAttendance,
  getMarketingAttendanceToday,
  getMarketingDashboard,
  getMarketingSalary,
  submitMarketingActivity,
} from "../service/api/marketing";

const getIndiaDate = () => {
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

const unwrapDashboard = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "Unable to load dashboard.");
  }
  return response?.data?.data || response?.data || response;
};

const getTargetId = (target) => {
  const id = target?._id || target?.id || target?.targetId;
  return typeof id === "object" ? id?._id || id?.id || "" : id || "";
};

const getTargetName = (target) =>
  target?.name ||
  target?.title ||
  target?.channel ||
  target?.targetType ||
  target?.type ||
  `${target?.periodType || "Marketing"} target`;

const getTargetGoal = (target) =>
  target?.targetCount ??
  target?.goal ??
  target?.count ??
  target?.target ??
  target?.activityCount ??
  target?.value;

const getTargetOptionLabel = (target) => {
  const frequency = String(target?.periodType || target?.frequency || "Target");
  const label = `${frequency[0].toUpperCase()}${frequency.slice(1).toLowerCase()}`;
  const start = target?.periodStart || target?.startDate;
  const end = target?.periodEnd || target?.endDate;
  const dateRange = start
    ? `${String(start).slice(0, 10)}${end ? ` to ${String(end).slice(0, 10)}` : ""}`
    : "";
  return dateRange ? `${label} · ${dateRange}` : label;
};

const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleDateString("en-IN", {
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
    : new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
};

const formatAttendanceTime = (value) => {
  if (!value) return "Not recorded";
  const text = String(value);
  if (/^\d{1,2}:\d{2}(:\d{2})?(\s?[AP]M)?$/i.test(text.trim())) {
    return text;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? text
    : new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(date);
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

const getAttendanceMetric = (
  summary,
  records,
  summaryKeys,
  matchesRecord,
  emptyValue = 0,
) => {
  for (const key of summaryKeys) {
    const value = summary?.[key];
    if (value === null || value === undefined || value === "") continue;
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }
  if (!Array.isArray(records)) return null;

  const matchingRecords = records
    .map((record, index) => ({ record, index }))
    .filter(({ record }) => matchesRecord(record));
  if (!matchingRecords.length) return emptyValue;

  return new Set(
    matchingRecords.map(({ record, index }) =>
      String(
        record?.date ??
          record?.attendanceDate ??
          record?._id ??
          record?.id ??
          index,
      ),
    ),
  ).size;
};

const getStoredEmployee = () => {
  try {
    return JSON.parse(localStorage.getItem("marketingEmployee") || "null");
  } catch {
    return null;
  }
};

const statusStyles = {
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
};

const reportMonthNames = [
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

const getMarketingAttendanceData = (response) => {
  if (response?.success === false || response?.data?.success === false) {
    throw new Error(
      response.message ||
        response?.data?.message ||
        "Unable to load marketing attendance.",
    );
  }
  const attendance = response?.data?.data
    ? { ...response.data, data: response.data.data }
    : response?.data && !Array.isArray(response.data)
      ? response.data
      : response;
  if (!attendance || typeof attendance !== "object") {
    throw new Error("Unexpected marketing attendance response.");
  }
  return attendance;
};

const getMarketingProductivity = (dashboard, dailyTargets, activeTargets) => {
  const targets = dailyTargets.length ? dailyTargets : activeTargets;
  const totals = targets.reduce(
    (result, target) => ({
      emailGoal: result.emailGoal + Number(target?.emailTarget || 0),
      emailApproved: result.emailApproved + Number(target?.approvedEmails || 0),
      whatsappGoal: result.whatsappGoal + Number(target?.whatsappTarget || 0),
      whatsappApproved:
        result.whatsappApproved +
        Number(target?.approvedWhatsappMessages || 0),
    }),
    { emailGoal: 0, emailApproved: 0, whatsappGoal: 0, whatsappApproved: 0 },
  );
  const goal = totals.emailGoal + totals.whatsappGoal;
  const approved = totals.emailApproved + totals.whatsappApproved;
  const apiPercent =
    dashboard?.productivityPercent ??
    targets.find((target) => target?.productivityPercent !== undefined)
      ?.productivityPercent;
  const percent =
    apiPercent !== undefined && Number.isFinite(Number(apiPercent))
      ? Math.min(100, Math.max(0, Number(apiPercent)))
      : goal
        ? Math.min(100, Math.round((approved / goal) * 100))
        : 0;
  return { ...totals, goal, approved, percent };
};

const imageDataToFile = (dataUrl, filename) => {
  const [metadata, encoded] = dataUrl.split(",");
  const mimeType = metadata.match(/data:(.*?);base64/)?.[1];
  if (!mimeType || !encoded) {
    throw new Error("Camera returned an invalid image.");
  }
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new File([bytes], filename, { type: mimeType });
};

const createWhiteImageDataUrl = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 480;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Unable to create the fallback attendance image.");
  }
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg");
};

const MarketingDashboard = () => {
  const navigate = useNavigate();
  const webcamRef = useRef(null);
  const [activePanel, setActivePanel] = useState("dashboard");
  const [workDate, setWorkDate] = useState(getIndiaDate);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [targetId, setTargetId] = useState("");
  const [channel, setChannel] = useState("email");
  const [activityCount, setActivityCount] = useState("");
  const [description, setDescription] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [employee] = useState(getStoredEmployee);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceError, setAttendanceError] = useState("");
  const [attendanceSuccess, setAttendanceSuccess] = useState("");
  const [attendanceAction, setAttendanceAction] = useState("");
  const [attendanceActionLoading, setAttendanceActionLoading] = useState(false);
  const [cameraUnavailable, setCameraUnavailable] = useState(false);
  const [attendanceView, setAttendanceView] = useState("monthly");
  const [attendanceMonth, setAttendanceMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [attendanceDate, setAttendanceDate] = useState(() =>
    String(new Date().getDate()),
  );
  const [attendanceRecords, setAttendanceRecords] = useState(null);
  const [attendanceReport, setAttendanceReport] = useState(null);
  const [attendanceReportLoading, setAttendanceReportLoading] =
    useState(false);
  const [attendanceReportError, setAttendanceReportError] = useState("");
  const [salaryDetails, setSalaryDetails] = useState(null);
  const [salaryExists, setSalaryExists] = useState(null);
  const [salaryLoading, setSalaryLoading] = useState(false);
  const [salaryError, setSalaryError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getMarketingDashboard(workDate);
      setDashboard(unwrapDashboard(response));
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to load marketing dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, [workDate]);

  const refreshAttendance = useCallback(async () => {
    setAttendanceLoading(true);
    try {
      const attendance = getMarketingAttendanceData(
        await getMarketingAttendanceToday(),
      );
      setTodayAttendance(attendance);
      setAttendanceError("");
    } catch (error) {
      setAttendanceError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load attendance.",
      );
    } finally {
      setAttendanceLoading(false);
    }
  }, []);

  const loadSalary = useCallback(async () => {
    setSalaryLoading(true);
    setSalaryError("");
    try {
      const response = await getMarketingSalary();
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load salary details.");
      }
      if (typeof response?.hasSalary !== "boolean") {
        throw new Error("Unexpected salary response.");
      }
      if (response.hasSalary && (!response.data || typeof response.data !== "object")) {
        throw new Error("Salary details are missing from the response.");
      }
      setSalaryExists(response.hasSalary);
      setSalaryDetails(response.hasSalary ? response.data : null);
    } catch (error) {
      setSalaryError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load salary details.",
      );
    } finally {
      setSalaryLoading(false);
    }
  }, []);

  const handlePanelChange = (panel) => {
    setActivePanel(panel);
    if (panel === "hrms") {
      loadSalary();
      loadAttendanceReport();
    }
  };

  useEffect(() => {
    let active = true;

    getMarketingDashboard(workDate)
      .then((response) => {
        if (!active) return;
        setDashboard(unwrapDashboard(response));
        setErrorMessage("");
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Unable to load marketing dashboard.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workDate]);

  useEffect(() => {
    let active = true;
    getMarketingAttendanceToday()
      .then((response) => {
        if (active) {
          setTodayAttendance(getMarketingAttendanceData(response));
          setAttendanceError("");
        }
      })
      .catch((error) => {
        if (active) {
          setAttendanceError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load attendance.",
          );
        }
      })
      .finally(() => {
        if (active) setAttendanceLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const dailyTargets = useMemo(
    () =>
      Array.isArray(dashboard?.dailyTargets) ? dashboard.dailyTargets : [],
    [dashboard],
  );
  const activeTargets = useMemo(
    () =>
      (Array.isArray(dashboard?.targets) ? dashboard.targets : []).filter(
        (target) => {
          const period = String(
            target?.periodType || target?.period || target?.frequency || "",
          )
            .trim()
            .toLowerCase();
          return period !== "daily" && period !== "day";
        },
      ),
    [dashboard],
  );
  const recentSubmissions = useMemo(
    () =>
      Array.isArray(dashboard?.recentSubmissions)
        ? dashboard.recentSubmissions
        : [],
    [dashboard],
  );
  const selectableTargets = useMemo(
    () => dailyTargets.filter((target) => target?.isActiveForDate === true),
    [dailyTargets],
  );

  const selectedTargetId = selectableTargets.some(
    (target) => String(getTargetId(target)) === String(targetId),
  )
    ? targetId
    : getTargetId(selectableTargets[0]) || "";
  const productivity = useMemo(
    () => getMarketingProductivity(dashboard, dailyTargets, activeTargets),
    [dashboard, dailyTargets, activeTargets],
  );
  const attendanceStatus = String(todayAttendance?.status || "").toLowerCase();
  const isPunchedIn =
    attendanceStatus === "punched-in" ||
    (Boolean(todayAttendance?.punchInTime) &&
      !todayAttendance?.punchOutTime);
  const attendanceSummary = attendanceReport?.summary;
  const presentDays = getAttendanceMetric(
    attendanceSummary,
    attendanceRecords,
    ["presentDays", "totalPresentDays", "punchInDays", "attendanceDays"],
    (record) => {
      const status = String(
        record?.status || record?.attendanceStatus || "",
      ).toLowerCase();
      const type = String(record?.recordType || record?.type || "").toLowerCase();
      return (
        status.includes("present") ||
        status.includes("punch") ||
        (type.includes("attendance") &&
          Boolean(record?.punchInTime || record?.punchIn || record?.time))
      );
    },
  );
  const absentDays = getAttendanceMetric(
    attendanceSummary,
    attendanceRecords,
    ["absentDays", "totalAbsentDays", "absentCount"],
    (record) => {
      const status = String(
        record?.status || record?.attendanceStatus || "",
      ).toLowerCase();
      const type = String(record?.recordType || record?.type || "").toLowerCase();
      return status.includes("absent") || type.includes("absent");
    },
    null,
  );
  const approvedLeaveDays = getAttendanceMetric(
    attendanceSummary,
    attendanceRecords,
    ["approvedLeaveDays"],
    (record) => {
      const status = String(record?.status || "").toLowerCase();
      const type = String(record?.recordType || record?.type || "").toLowerCase();
      return type.includes("leave") || status.includes("leave");
    },
  );
  const workingDays = getAttendanceMetric(
    attendanceSummary,
    attendanceRecords,
    ["workingDays", "totalWorkingDays", "workingDaysInPeriod"],
    () => false,
    null,
  );
  const totalAbsentDays =
    absentDays ??
    (workingDays !== null && presentDays !== null
      ? Math.max(0, workingDays - presentDays - approvedLeaveDays)
      : null);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("accountType");
    localStorage.removeItem("marketingEmployee");
    navigate("/marketing-login", { replace: true });
  };

  const startAttendanceAction = (action) => {
    setAttendanceError("");
    setAttendanceSuccess("");
    setCameraUnavailable(false);
    setAttendanceAction(action);
  };

  const submitAttendanceAction = async () => {
    setAttendanceActionLoading(true);
    setAttendanceError("");
    try {
      const imageSource =
        webcamRef.current?.getScreenshot() || createWhiteImageDataUrl();
      const file = imageDataToFile(
        imageSource,
        `marketing-${attendanceAction}.jpg`,
      );
      const formData = new FormData();
      formData.append("image", file);
      const response =
        attendanceAction === "punch-in"
          ? await punchInEmployee(formData)
          : await punchOutEmployee(formData);
      if (response?.success === false) {
        throw new Error(response.message || "Attendance action failed.");
      }
      setAttendanceSuccess(
        response?.message ||
          (attendanceAction === "punch-in"
            ? "Punch in successful."
            : "Punch out successful."),
      );
      setAttendanceAction("");
      await refreshAttendance();
    } catch (error) {
      setAttendanceError(
        error.response?.data?.message ||
          error.message ||
          "Unable to update attendance.",
      );
    } finally {
      setAttendanceActionLoading(false);
    }
  };

  const loadAttendanceReport = async () => {
    setAttendanceReportLoading(true);
    setAttendanceReportError("");
    setAttendanceReport(null);
    setAttendanceRecords(null);
    try {
      const [year, monthNumber] = attendanceMonth.split("-");
      const monthIndex = Number(monthNumber) - 1;
      if (!year || !reportMonthNames[monthIndex]) {
        throw new Error("Select a valid month for the attendance report.");
      }
      const response = getMarketingAttendanceData(
        await getMarketingAttendance({
          view: attendanceView,
          month: reportMonthNames[monthIndex],
          year,
          ...(attendanceView === "daily" ? { date: attendanceDate } : {}),
        }),
      );
      const records = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.attendance)
          ? response.attendance
          : [];
      setAttendanceReport(response);
      setAttendanceRecords(records);
    } catch (error) {
      setAttendanceReportError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load marketing attendance.",
      );
    } finally {
      setAttendanceReportLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setSubmitError("");
    setSuccessMessage("");
    if (!attachment) {
      setSubmitError("Attach a screenshot to submit this work.");
      return;
    }
    setSubmitting(true);

    try {
      const response = await submitMarketingActivity({
        targetId: selectedTargetId,
        workDate,
        channel,
        activityCount,
        description,
        attachment,
      });
      if (response?.success === false) {
        throw new Error(response.message || "Unable to submit activity.");
      }
      setSuccessMessage(
        response?.message ||
          "Activity submitted for trainer review (pending).",
      );
      setActivityCount("");
      setDescription("");
      setAttachment(null);
      form.reset();
      await loadDashboard();
    } catch (error) {
      setSubmitError(
        error.response?.data?.message ||
          error.message ||
          "Unable to submit activity.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderTargets = (targets, emptyMessage) =>
    targets.length ? (
      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))",
        }}
      >
        {targets.map((target, index) => {
          const targetIdValue = getTargetId(target);
          const goal = getTargetGoal(target);
          return (
            <article
              key={targetIdValue || `${getTargetName(target)}-${index}`}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Target className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-800">
                      {getTargetName(target)}
                    </h3>
                    <p className="mt-1 text-xs capitalize text-slate-500">
                      {target?.periodType ||
                        target?.period ||
                        target?.frequency ||
                        "Target"}
                    </p>
                  </div>
                </div>
                {goal !== undefined && goal !== null && (
                  <span className="shrink-0 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                    Goal: {goal}
                  </span>
                )}
              </div>
              {(target?.emailTarget !== undefined ||
                target?.whatsappTarget !== undefined) && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {target.emailTarget !== undefined && (
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Email target
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-700">
                        {target.emailTarget}
                        {target.approvedEmails !== undefined && (
                          <span className="ml-1 text-xs font-normal text-slate-500">
                            ({target.approvedEmails} approved)
                          </span>
                        )}
                      </p>
                    </div>
                  )}
                  {target.whatsappTarget !== undefined && (
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        WhatsApp target
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-700">
                        {target.whatsappTarget}
                        {target.approvedWhatsappMessages !== undefined && (
                          <span className="ml-1 text-xs font-normal text-slate-500">
                            ({target.approvedWhatsappMessages} approved)
                          </span>
                        )}
                      </p>
                    </div>
                  )}
                </div>
              )}
              {target?.productivityPercent !== undefined && (
                <p className="mt-3 text-xs font-medium text-emerald-700">
                  Productivity: {target.productivityPercent}%
                </p>
              )}
              {(target?.periodStart ||
                target?.periodEnd ||
                target?.startDate ||
                target?.endDate) && (
                <p className="mt-3 text-xs text-slate-500">
                  {formatDate(target.periodStart || target.startDate)}
                  {target.periodEnd || target.endDate
                    ? ` – ${formatDate(target.periodEnd || target.endDate)}`
                    : ""}
                </p>
              )}
              {target?.trainerId?.name && (
                <p className="mt-2 text-xs text-slate-500">
                  Trainer: {target.trainerId.name}
                </p>
              )}
            </article>
          );
        })}
      </div>
    ) : (
      <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
        {emptyMessage}
      </p>
    );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {attendanceAction && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                  Attendance
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {attendanceAction === "punch-in" ? "Punch in" : "Punch out"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Capture your photo to record attendance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAttendanceAction("")}
                aria-label="Close camera"
                className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {cameraUnavailable ? (
                <div
                  aria-label="Blank white attendance image will be used"
                  className="h-full w-full bg-white"
                />
              ) : (
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  videoConstraints={{ facingMode: "user" }}
                  className="h-full w-full object-cover"
                  onUserMediaError={() => setCameraUnavailable(true)}
                />
              )}
            </div>
            {attendanceError && (
              <p role="alert" className="mt-3 text-sm text-rose-600">
                {attendanceError}
              </p>
            )}
            <button
              type="button"
              onClick={submitAttendanceAction}
              disabled={attendanceActionLoading}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {attendanceActionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              {attendanceActionLoading
                ? "Saving attendance..."
                : `Capture & ${attendanceAction === "punch-in" ? "Punch In" : "Punch Out"}`}
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <img src={logo} alt="Ecurve" className="h-10 w-auto object-contain" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Sales &amp; Marketing HRMS
              </p>
              <p className="truncate text-sm font-semibold text-slate-800">
                {dashboard?.profile?.name ||
                  employee?.name ||
                  employee?.fullName ||
                  "Marketing workspace"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell />
            <button
              type="button"
              onClick={() => startAttendanceAction("punch-in")}
              disabled={attendanceLoading || isPunchedIn}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3.5 sm:text-sm"
            >
              <Clock3 className="h-4 w-4" />
              Punch In
            </button>
            <button
              type="button"
              onClick={() => startAttendanceAction("punch-out")}
              disabled={attendanceLoading || !isPunchedIn}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3.5 sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Punch Out</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-[65px] z-20 hidden w-64 border-r border-slate-200 bg-white p-4 lg:block">
        <p className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Workspace
        </p>
        {[
          { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
          { id: "hrms", label: "HRMS", Icon: Activity },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => handlePanelChange(id)}
            aria-current={activePanel === id ? "page" : undefined}
            className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition ${
              activePanel === id
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </aside>

      <nav className="sticky top-[65px] z-20 flex gap-2 border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
        {[
          { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
          { id: "hrms", label: "HRMS", Icon: Activity },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => handlePanelChange(id)}
            aria-current={activePanel === id ? "page" : undefined}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
              activePanel === id
                ? "bg-emerald-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </nav>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:ml-64 lg:px-8">
        {attendanceSuccess && (
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
          >
            {attendanceSuccess}
          </p>
        )}
        {activePanel === "dashboard" ? (
          <>
        <MySubtasks />
        <MyAttendance />
        <MyDocuments />
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-emerald-700">
              <LayoutDashboard className="h-5 w-5" />
              <span className="text-sm font-semibold">Marketing dashboard</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Your targets &amp; daily work
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Check assigned targets and send activities to your trainer for review.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="dashboard-date"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <input
                id="dashboard-date"
                type="date"
                value={workDate}
                onChange={(event) => {
                  setLoading(true);
                  setDashboard(null);
                  setWorkDate(event.target.value);
                }}
                className="min-w-0 bg-transparent text-sm text-slate-700 outline-none"
              />
            </label>
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              aria-label="Refresh dashboard"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </section>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {attendanceError && !attendanceAction && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{attendanceError}</span>
          </div>
        )}

        {dashboard && activePanel === "dashboard" && (
          <section className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
            <article className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/60 to-teal-50 p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-4">
                  <div
                    className="grid h-28 w-28 shrink-0 place-items-center rounded-full p-2"
                    style={{
                      background: `conic-gradient(#059669 ${productivity.percent}%, #e2e8f0 ${productivity.percent}% 100%)`,
                    }}
                    aria-label={`${productivity.percent}% productivity`}
                  >
                    <div className="grid h-full w-full place-items-center rounded-full bg-white">
                      <div className="text-center">
                        <p className="text-2xl font-extrabold text-slate-900">
                          {productivity.percent}%
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Productivity
                        </p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-emerald-700">
                      <TrendingUp className="h-5 w-5" />
                      <h2 className="text-lg font-bold text-slate-900">
                        Your productivity
                      </h2>
                    </div>
                    <p className="mt-1 max-w-md text-sm text-slate-500">
                      Based on trainer-approved marketing activities for the selected date.
                    </p>
                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      {productivity.approved.toLocaleString("en-IN")} of{" "}
                      {productivity.goal.toLocaleString("en-IN")} activities approved
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:min-w-64">
                  <div className="rounded-2xl border border-sky-100 bg-white/90 p-3">
                    <p className="text-xs font-semibold text-slate-500">
                      Emails approved
                    </p>
                    <p className="mt-1 text-xl font-bold text-sky-700">
                      {productivity.emailApproved.toLocaleString("en-IN")}
                      <span className="text-xs font-medium text-slate-400">
                        {" "}
                        / {productivity.emailGoal.toLocaleString("en-IN")}
                      </span>
                    </p>
                    <div
                      className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky-100"
                      role="progressbar"
                      aria-label="Email target progress"
                      aria-valuemin={0}
                      aria-valuemax={productivity.emailGoal || 1}
                      aria-valuenow={productivity.emailApproved}
                    >
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{
                          width: `${
                            productivity.emailGoal
                              ? Math.min(
                                  100,
                                  (productivity.emailApproved /
                                    productivity.emailGoal) *
                                    100,
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="rounded-2xl border border-violet-100 bg-white/90 p-3">
                    <p className="text-xs font-semibold text-slate-500">
                      WhatsApp approved
                    </p>
                    <p className="mt-1 text-xl font-bold text-violet-700">
                      {productivity.whatsappApproved.toLocaleString("en-IN")}
                      <span className="text-xs font-medium text-slate-400">
                        {" "}
                        / {productivity.whatsappGoal.toLocaleString("en-IN")}
                      </span>
                    </p>
                    <div
                      className="mt-2 h-1.5 overflow-hidden rounded-full bg-violet-100"
                      role="progressbar"
                      aria-label="WhatsApp target progress"
                      aria-valuemin={0}
                      aria-valuemax={productivity.whatsappGoal || 1}
                      aria-valuenow={productivity.whatsappApproved}
                    >
                      <div
                        className="h-full rounded-full bg-violet-500"
                        style={{
                          width: `${
                            productivity.whatsappGoal
                              ? Math.min(
                                  100,
                                  (productivity.whatsappApproved /
                                    productivity.whatsappGoal) *
                                    100,
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </article>

            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sky-700">
                    <Clock3 className="h-5 w-5" />
                    <h2 className="text-lg font-bold text-slate-900">
                      Today&apos;s attendance
                    </h2>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {attendanceLoading
                      ? "Checking attendance..."
                      : todayAttendance?.fullDateString || formatDate(getIndiaDate())}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={refreshAttendance}
                  disabled={attendanceLoading}
                  aria-label="Refresh attendance"
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${
                      attendanceLoading ? "animate-spin" : ""
                    }`}
                  />
                </button>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Punch in
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {todayAttendance?.time ||
                      todayAttendance?.punchInTime ||
                      "Not recorded"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">Status</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold capitalize text-slate-800">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isPunchedIn ? "bg-emerald-500" : "bg-slate-300"
                      }`}
                    />
                    {attendanceStatus.replace(/-/g, " ") || "No record"}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Use the Punch In / Punch Out buttons above to record attendance with a photo.
              </p>
            </article>
          </section>
        )}

        {loading && !dashboard ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            Loading your marketing dashboard...
          </div>
        ) : (
          <>
            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Today&apos;s targets
                </h2>
                <p className="text-sm text-slate-500">
                  Daily-period targets for {formatDate(workDate)}
                </p>
              </div>
              {renderTargets(
                dailyTargets,
                "No daily targets were returned for this date.",
              )}
            </section>

            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Active targets
                </h2>
                <p className="text-sm text-slate-500">
                  Weekly, monthly, and other active target periods
                </p>
              </div>
              {renderTargets(activeTargets, "No active targets found.")}
            </section>

            <section className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    Submit daily activity
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your submission will be marked pending until your trainer reviews it.
                  </p>
                </div>

                {successMessage && (
                  <div
                    role="status"
                    className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {successMessage}
                  </div>
                )}
                {submitError && (
                  <div
                    role="alert"
                    className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {submitError}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Target
                      </span>
                      <select
                        required
                        value={selectedTargetId}
                        onChange={(event) => setTargetId(event.target.value)}
                        disabled={loading || !selectableTargets.length}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <option value="">
                          {selectableTargets.length
                            ? "Select a target"
                            : "No active targets for this date"}
                        </option>
                        {dailyTargets.map((target, index) => (
                          <option
                            key={getTargetId(target) || `${target?.periodType}-${index}`}
                            value={getTargetId(target)}
                            disabled={target?.isActiveForDate !== true}
                          >
                            {getTargetOptionLabel(target)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Work date
                      </span>
                      <input
                        type="date"
                        required
                        value={workDate}
                        onChange={(event) => {
                          setLoading(true);
                          setDashboard(null);
                          setWorkDate(event.target.value);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Channel
                      </span>
                      <span className="relative block">
                        {channel === "email" ? (
                          <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        ) : (
                          <MessageCircle className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        )}
                        <select
                          value={channel}
                          onChange={(event) => setChannel(event.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 text-sm capitalize text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                        >
                          <option value="email">Email</option>
                          <option value="whatsapp">WhatsApp</option>
                        </select>
                      </span>
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Activity count
                      </span>
                      <input
                        type="number"
                        min="1"
                        required
                        value={activityCount}
                        onChange={(event) => setActivityCount(event.target.value)}
                        placeholder="e.g. 30"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Description
                    </span>
                    <textarea
                      required
                      rows="3"
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="Describe the work you completed"
                      className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm text-slate-600 hover:border-emerald-400">
                    <FileUp className="h-5 w-5 shrink-0 text-slate-400" />
                    <span className="min-w-0 flex-1 truncate">
                      {attachment?.name || "Attach a screenshot (required)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) =>
                        setAttachment(event.target.files?.[0] || null)
                      }
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={
                      loading || submitting || !selectableTargets.length
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Submit for trainer review
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-slate-900">
                    Recent submissions
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Latest work updates and trainer review status
                  </p>
                </div>
                {recentSubmissions.length ? (
                  <div className="space-y-3">
                    {recentSubmissions.map((submission, index) => {
                      const status = String(
                        submission?.reviewStatus || "pending",
                      ).toLowerCase();
                      const StatusIcon =
                        status === "approved"
                          ? CheckCircle2
                          : status === "rejected"
                            ? XCircle
                            : Clock3;
                      return (
                        <article
                          key={submission?._id || submission?.id || index}
                          className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold capitalize text-slate-600">
                              {submission?.channel === "whatsapp" ? (
                                <MessageCircle className="h-3.5 w-3.5" />
                              ) : (
                                <Mail className="h-3.5 w-3.5" />
                              )}
                              {submission?.channel || "Activity"}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${
                                statusStyles[status] ||
                                statusStyles.pending
                              }`}
                            >
                              <StatusIcon className="h-3 w-3" />
                              {status}
                            </span>
                          </div>
                          <p className="mt-2 text-sm font-medium text-slate-800">
                            {submission?.description || "Marketing activity"}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-500">
                            <span>
                              Count: {submission?.activityCount ?? "—"}
                            </span>
                            <span>
                              {formatDate(
                                submission?.workDate ||
                                  submission?.createdAt,
                              )}
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
                    No recent submissions found.
                  </p>
                )}
              </div>
            </section>
          </>
        )}
          </>
        ) : (
          <section className="space-y-5">
            <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                  Employee records
                </p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                  HRMS
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Your attendance, salary, punch records, and approved leave.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={attendanceView}
                  onChange={(event) => {
                    setAttendanceView(event.target.value);
                    setAttendanceReport(null);
                    setAttendanceRecords(null);
                    setAttendanceReportError("");
                  }}
                  aria-label="Choose attendance view"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-emerald-500"
                >
                  <option value="monthly">Monthly</option>
                  <option value="daily">Daily</option>
                </select>
                <input
                  type="month"
                  value={attendanceMonth}
                  onChange={(event) => {
                    setAttendanceMonth(event.target.value);
                    setAttendanceReport(null);
                    setAttendanceRecords(null);
                    setAttendanceReportError("");
                  }}
                  aria-label="Select attendance month"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"
                />
                {attendanceView === "daily" && (
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={attendanceDate}
                    onChange={(event) => {
                      setAttendanceDate(event.target.value);
                      setAttendanceReport(null);
                      setAttendanceRecords(null);
                      setAttendanceReportError("");
                    }}
                    aria-label="Select day of month"
                    className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"
                  />
                )}
                <button
                  type="button"
                  onClick={loadAttendanceReport}
                  disabled={
                    attendanceReportLoading ||
                    !attendanceMonth ||
                    (attendanceView === "daily" &&
                      (!attendanceDate ||
                        Number(attendanceDate) < 1 ||
                        Number(attendanceDate) > 31))
                  }
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {attendanceReportLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CalendarDays className="h-4 w-4" />
                  )}
                  Show attendance
                </button>
              </div>
            </div>

            <article className="overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Salary details
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Latest salary saved by your administrator
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={loadSalary}
                  disabled={salaryLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${salaryLoading ? "animate-spin" : ""}`}
                  />
                  Refresh salary
                </button>
              </div>

              <div className="p-5 sm:p-6">
                {salaryLoading ? (
                  <div className="flex min-h-28 items-center justify-center gap-2 text-sm text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                    Fetching latest salary...
                  </div>
                ) : salaryError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
                  >
                    {salaryError}
                  </div>
                ) : salaryExists ? (
                  <>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-teal-700 p-4 text-white shadow-sm shadow-emerald-700/15">
                        <p className="text-xs font-semibold text-emerald-100">
                          Monthly salary
                        </p>
                        <p className="mt-2 text-3xl font-extrabold tracking-tight">
                          {formatSalaryAmount(
                            salaryDetails?.formattedAmount,
                            salaryDetails?.amount,
                          )}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                        <p className="text-xs font-semibold text-emerald-700">
                          In-hand amount
                        </p>
                        <p className="mt-2 text-2xl font-extrabold text-emerald-800">
                          {formatSalaryAmount(
                            salaryDetails?.formattedInHand,
                            salaryDetails?.inHand,
                          )}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-amber-50 p-4">
                        <p className="text-xs font-semibold text-amber-700">
                          Total deductions
                        </p>
                        <p className="mt-2 text-2xl font-extrabold text-amber-800">
                          {formatSalaryAmount(
                            salaryDetails?.formattedDeductions,
                            salaryDetails?.totalDeductions,
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 px-4 py-3">
                      <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
                        <span>
                          EPF:{" "}
                          <strong className="text-slate-800">
                            {formatSalaryAmount(null, salaryDetails?.epf)}
                          </strong>
                        </span>
                        <span>
                          Tax:{" "}
                          <strong className="text-slate-800">
                            {formatSalaryAmount(null, salaryDetails?.tax)}
                          </strong>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Updated {formatDateTime(salaryDetails?.updatedAt)}
                      </p>
                    </div>
                  </>
                ) : salaryExists === false ? (
                  <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
                    No salary has been assigned yet. Check again after your
                    administrator updates it.
                  </p>
                ) : (
                  <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
                    Salary details have not been loaded yet.
                  </p>
                )}
              </div>
            </article>

            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-700">
                    Today&apos;s attendance
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">
                    Punch-in &amp; punch-out times
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      isPunchedIn
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {attendanceStatus.replace(/-/g, " ") || "No record"}
                  </span>
                  <button
                    type="button"
                    onClick={refreshAttendance}
                    disabled={attendanceLoading}
                    aria-label="Refresh today's punch times"
                    className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${attendanceLoading ? "animate-spin" : ""}`}
                    />
                  </button>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-2xl bg-emerald-50/70 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700">
                    <Clock3 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      Punch in
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                      {attendanceLoading
                        ? "Loading..."
                        : formatAttendanceTime(
                            todayAttendance?.time ||
                              todayAttendance?.punchInTime ||
                              todayAttendance?.punchIn,
                          )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-rose-50/70 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-rose-600">
                    <LogOut className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-rose-700">
                      Punch out
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                      {attendanceLoading
                        ? "Loading..."
                        : formatAttendanceTime(
                            todayAttendance?.punchOutTime ||
                              todayAttendance?.punchOut,
                          )}
                    </p>
                  </div>
                </div>
              </div>
            </article>

            {attendanceReportError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
              >
                {attendanceReportError}
              </p>
            )}
            {attendanceReportLoading ? (
              <div className="flex min-h-52 items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white text-sm text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                Loading your attendance...
              </div>
            ) : attendanceReport ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Total present",
                      value: presentDays ?? "—",
                      icon: CheckCircle2,
                      tone: "text-emerald-700 bg-emerald-50",
                    },
                    {
                      label: "Total absent",
                      value: totalAbsentDays ?? "—",
                      icon: XCircle,
                      tone: "text-rose-700 bg-rose-50",
                    },
                    {
                      label: "Approved leave days",
                      value: approvedLeaveDays ?? "—",
                      icon: CalendarDays,
                      tone: "text-violet-700 bg-violet-50",
                    },
                    {
                      label: "Total deductions",
                      value: salaryExists
                        ? formatSalaryAmount(
                            salaryDetails?.formattedDeductions,
                            salaryDetails?.totalDeductions,
                          )
                        : "—",
                      icon: CreditCard,
                      tone: "text-amber-700 bg-amber-50",
                    },
                  ].map((item) => (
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
                          <item.icon className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2 text-2xl font-extrabold text-slate-900">
                        {item.value}
                      </p>
                    </article>
                  ))}
                </div>

                <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                    <h2 className="font-bold text-slate-900">
                      {attendanceView === "monthly"
                        ? `${attendanceReport.month || ""} ${attendanceReport.year || ""} attendance`
                        : `Attendance for ${attendanceDate} ${reportMonthNames[Number(attendanceMonth.split("-")[1]) - 1]} ${attendanceMonth.split("-")[0]}`}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {attendanceReport.count ?? attendanceRecords?.length ?? 0}{" "}
                      record(s)
                    </p>
                  </div>
                  {attendanceRecords?.length ? (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                          <tr>
                            <th className="px-5 py-3 font-semibold">Date</th>
                            <th className="px-5 py-3 font-semibold">Type</th>
                            <th className="px-5 py-3 font-semibold">Punch in</th>
                            <th className="px-5 py-3 font-semibold">Punch out</th>
                            <th className="px-5 py-3 font-semibold">Hours</th>
                            <th className="px-5 py-3 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {attendanceRecords.map((record, index) => (
                            <tr
                              key={`${record.date}-${record.recordType}-${index}`}
                            >
                              <td className="px-5 py-3 font-medium text-slate-800">
                                {record.date} {record.month} {record.year}
                              </td>
                              <td className="px-5 py-3 capitalize text-slate-600">
                                {record.recordType || "attendance"}
                              </td>
                              <td className="px-5 py-3 text-slate-600">
                                {record.punchInTime ||
                                  record.punchIn ||
                                  record.time ||
                                  "—"}
                              </td>
                              <td className="px-5 py-3 text-slate-600">
                                {record.punchOutTime || record.punchOut || "—"}
                              </td>
                              <td className="px-5 py-3 text-slate-600">
                                {record.totalHours || "—"}
                              </td>
                              <td className="px-5 py-3">
                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                                    String(record.status).toLowerCase() ===
                                    "punched-out"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-amber-50 text-amber-700"
                                  }`}
                                >
                                  {record.status || "—"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="px-5 py-10 text-center text-sm text-slate-500">
                      No attendance records for this period.
                    </p>
                  )}
                </article>
              </>
            ) : (
              !attendanceReportError && (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500">
                  Choose a month or day to view your attendance.
                </div>
              )
            )}
          </section>
        )}
      </main>
    </div>
  );
};

export default MarketingDashboard;
