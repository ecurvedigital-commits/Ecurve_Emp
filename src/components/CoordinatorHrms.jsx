import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Loader2,
  LogOut,
  RefreshCw,
} from "lucide-react";
import {
  getMeetingCoordinatorAttendance,
  getMeetingCoordinatorAttendanceToday,
  getMeetingCoordinatorSalary,
} from "../service/api/meetingCoordinator";

const MONTH_NAMES = [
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

const getCurrentMonth = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  return `${parts.find((p) => p.type === "year").value}-${parts.find((p) => p.type === "month").value}`;
};

const formatMoney = (formatted, value) => {
  if (typeof formatted === "string" && formatted.trim()) return formatted;
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹ ${amount.toLocaleString("en-IN")}` : "—";
};

const formatTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getRequestError = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const statusStyle = (record) => {
  if (record.recordType === "leave") return "bg-violet-50 text-violet-700";
  const status = String(record.status || "").toLowerCase();
  if (status.includes("absent")) return "bg-rose-50 text-rose-700";
  if (status.includes("punched-in")) return "bg-amber-50 text-amber-700";
  return "bg-emerald-50 text-emerald-700";
};

const CoordinatorHrms = () => {
  const [month, setMonth] = useState(getCurrentMonth);
  const [report, setReport] = useState(null);
  const [today, setToday] = useState(null);
  const [salary, setSalary] = useState(null);
  const [hasSalary, setHasSalary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const [year, monthNumber] = month.split("-");
    const monthName = MONTH_NAMES[Number(monthNumber) - 1];
    Promise.resolve()
      .then(() => {
        if (!year || !monthName) throw new Error("Select a valid month.");
        return Promise.all([
          getMeetingCoordinatorAttendance({ view: "monthly", month: monthName, year }),
          getMeetingCoordinatorAttendanceToday(),
          getMeetingCoordinatorSalary(),
        ]);
      })
      .then(([reportResponse, todayResponse, salaryResponse]) => {
        if (!active) return;
        if (reportResponse?.success === false) {
          throw new Error(reportResponse.message || "Unable to load attendance.");
        }
        if (salaryResponse?.success === false) {
          throw new Error(salaryResponse.message || "Unable to load salary.");
        }
        setError("");
        setReport(reportResponse);
        setToday(todayResponse?.data ?? null);
        setHasSalary(Boolean(salaryResponse?.hasSalary));
        setSalary(salaryResponse?.hasSalary ? salaryResponse.data : null);
      })
      .catch((requestError) => {
        if (active) setError(getRequestError(requestError, "Unable to load HRMS details."));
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

  const records = Array.isArray(report?.data) ? report.data : [];
  const summary = report?.summary || {};

  return (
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
            Your attendance and monthly salary.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(event) => {
              if (!event.target.value) return;
              setLoading(true);
              setMonth(event.target.value);
            }}
            aria-label="Select attendance month"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            aria-label="Refresh HRMS"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <article className="overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-5 sm:px-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CreditCard className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-bold text-slate-900">Salary details</h2>
            <p className="mt-1 text-xs text-slate-500">
              Monthly salary set by your administrator
            </p>
          </div>
        </div>
        <div className="p-5 sm:p-6">
          {loading && hasSalary === null ? (
            <div className="flex min-h-24 items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              Loading salary...
            </div>
          ) : hasSalary ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-teal-700 p-4 text-white">
                <p className="text-xs font-semibold text-emerald-100">
                  Monthly salary
                </p>
                <p className="mt-2 text-3xl font-extrabold tracking-tight">
                  {formatMoney(salary?.formattedAmount, salary?.amount)}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                <p className="text-xs font-semibold text-emerald-700">
                  In-hand amount
                </p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-800">
                  {formatMoney(salary?.formattedInHand, salary?.inHand)}
                </p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4">
                <p className="text-xs font-semibold text-amber-700">
                  Total deductions
                </p>
                <p className="mt-2 text-2xl font-extrabold text-amber-800">
                  {formatMoney(salary?.formattedDeductions, salary?.totalDeductions)}
                </p>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
              No salary has been assigned yet. Check again after your
              administrator updates it.
            </p>
          )}
        </div>
      </article>

      <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-700">
          Today&apos;s attendance
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-2xl bg-emerald-50/70 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700">
              <Clock3 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-emerald-700">Punch in</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                {formatTime(today?.punchInTime)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-rose-50/70 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-rose-600">
              <LogOut className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-rose-700">Punch out</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                {formatTime(today?.punchOutTime)}
              </p>
            </div>
          </div>
        </div>
      </article>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Days punched in", summary.punchInDays, "bg-emerald-50 text-emerald-700"],
          ["Days punched out", summary.punchOutDays, "bg-sky-50 text-sky-700"],
          ["Approved leave days", summary.approvedLeaveDays, "bg-violet-50 text-violet-700"],
        ].map(([label, value, tone]) => (
          <article
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">
              {loading ? "—" : (value ?? 0)}
            </p>
          </article>
        ))}
      </div>

      <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 sm:px-6">
          <CalendarDays className="h-4 w-4 text-emerald-600" />
          <h2 className="font-bold text-slate-900">
            {report?.month ? `${report.month} ${report.year}` : "Attendance"} records
          </h2>
        </div>
        {loading ? (
          <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
            Loading your attendance...
          </div>
        ) : records.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  {["Date", "Status", "Punch in", "Punch out", "Hours"].map((heading) => (
                    <th key={heading} className="px-5 py-3 font-bold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {records.map((record) => (
                  <tr key={record._id}>
                    <td className="px-5 py-3 font-semibold">
                      {record.date} {String(record.month || "").slice(0, 3)} · {String(record.day || "").slice(0, 3)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${statusStyle(record)}`}
                      >
                        {record.recordType === "leave"
                          ? `Leave${record.leaveType ? ` · ${record.leaveType}` : ""}`
                          : String(record.status || "—").replace(/-/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3 tabular-nums">{formatTime(record.punchInTime)}</td>
                    <td className="px-5 py-3 tabular-nums">
                      {record.punchOutFormattedTime || formatTime(record.punchOutTime)}
                    </td>
                    <td className="px-5 py-3 tabular-nums">{record.totalHours || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            No attendance recorded for this month.
          </p>
        )}
      </article>
    </section>
  );
};

export default CoordinatorHrms;
