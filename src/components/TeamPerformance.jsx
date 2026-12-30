import { useEffect, useState } from "react";
import { AlertCircle, ChevronDown, ClipboardCheck, Loader2 } from "lucide-react";
import api from "../service/Interceptor/axios";

const getTrainerEmployees = async () =>
  (await api.get("/trainer/project-upload-productivity/employees")).data;
const getTrainerEmployee = async (id) =>
  (await api.get(`/trainer/project-upload-productivity/employees/${id}`)).data;
const getAbsentToday = async () =>
  (await api.get("/attendance/absent-today")).data;

const PERIODS = [
  { key: "daily", label: "Today" },
  { key: "weekly", label: "This Week" },
  { key: "monthly", label: "This Month" },
];

const STATUS = {
  done: { label: "Target done", badge: "bg-emerald-50 text-emerald-700", bar: "bg-emerald-500" },
  partial: { label: "Partly done", badge: "bg-orange-50 text-orange-700", bar: "bg-orange-500" },
  none: { label: "Not started", badge: "bg-rose-50 text-rose-700", bar: "bg-rose-500" },
  idle: { label: "No project", badge: "bg-slate-100 text-slate-600", bar: "bg-slate-300" },
};
// The employees who need attention are listed first.
const ORDER = ["none", "partial", "done", "idle"];

const formatDay = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    weekday: "short",
    timeZone: "UTC",
  });

// Turns one employee's report into the numbers shown on their row.
const summarize = (report, period) => {
  const target = report.targetTasksPerProjectPerDay;

  if (period === "daily") {
    const projects = report.daily?.projects || [];
    // Extra tasks on one project do not make up for another.
    const done = projects.reduce((sum, p) => sum + Math.min(p.taskCount, target), 0);
    const total = projects.length * target;
    const uploaded = projects.reduce((sum, p) => sum + p.taskCount, 0);
    return {
      done,
      total,
      status: !total ? "idle" : done === total ? "done" : uploaded ? "partial" : "none",
      text: total
        ? `${uploaded} ${uploaded === 1 ? "task" : "tasks"} uploaded · ${done} of ${total} target`
        : "No project assigned",
    };
  }

  const data = report[period] || {};
  const done = data.targetMetDays || 0;
  const total = data.assignedDays || 0;
  return {
    done,
    total,
    status: !total ? "idle" : done === total ? "done" : done ? "partial" : "none",
    text: total ? `Target met on ${done} of ${total} days` : "No project assigned",
  };
};

const percentOf = (done, total) =>
  total ? Math.round((done / total) * 100) : 0;

const tone = (percent) =>
  percent >= 75
    ? { text: "text-emerald-600", bar: "bg-emerald-500" }
    : percent >= 40
      ? { text: "text-amber-600", bar: "bg-amber-500" }
      : { text: "text-rose-600", bar: "bg-rose-500" };

// Team figure and how many employees sit in each status.
const Overview = ({ rows }) => {
  const scored = rows.filter((row) => row.view.total);
  const team = scored.length
    ? Math.round(
        scored.reduce(
          (sum, row) => sum + percentOf(row.view.done, row.view.total),
          0,
        ) / scored.length,
      )
    : 0;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-2xl bg-slate-900 p-4 text-white">
        <p className="text-[11px] font-semibold text-slate-300">
          Team performance
        </p>
        <p className="mt-1 text-4xl font-black">{team}%</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
          <div
            className={`h-full rounded-full ${tone(team).bar}`}
            style={{ width: `${team}%` }}
          />
        </div>
      </div>
      {["done", "partial", "none"].map((key) => {
        const count = scored.filter((row) => row.view.status === key).length;
        return (
          <div key={key} className={`rounded-2xl p-4 ${STATUS[key].badge}`}>
            <p className="text-[11px] font-semibold">{STATUS[key].label}</p>
            <p className="mt-1 text-4xl font-black">
              {percentOf(count, scored.length)}%
            </p>
            <p className="mt-2 text-[11px] font-semibold">
              {count} of {scored.length} employees
            </p>
          </div>
        );
      })}
    </div>
  );
};

const Bar = ({ done, total, color }) => (
  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
    <div
      className={`h-full rounded-full ${color}`}
      style={{ width: `${total ? (done / total) * 100 : 0}%` }}
    />
  </div>
);

const Details = ({ report, period }) => {
  if (period === "daily") {
    const target = report.targetTasksPerProjectPerDay;
    return (
      <ul className="grid gap-2 sm:grid-cols-2">
        {(report.daily?.projects || []).map((project) => {
          const left = Math.max(target - project.taskCount, 0);
          const style = STATUS[!left ? "done" : project.taskCount ? "partial" : "none"];
          return (
            <li key={project.clientProject._id} className="rounded-xl bg-white p-3">
              <div className="mb-1.5 flex justify-between gap-2 text-xs">
                <span className="truncate font-bold text-slate-800">
                  {project.clientProject.projectName}
                </span>
                <span className="shrink-0 font-semibold text-slate-500">
                  {project.taskCount}/{target} · {left ? `${left} more needed` : "done"}
                </span>
              </div>
              <Bar done={Math.min(project.taskCount, target)} total={target} color={style.bar} />
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="flex flex-wrap gap-2">
      {(report[period]?.dailyBreakdown || []).map((day) => (
        <li
          key={day.date}
          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${STATUS[day.targetMet ? "done" : "none"].badge}`}
        >
          {formatDay(day.date)} · {day.targetMet ? "Met" : "Missed"}
        </li>
      ))}
    </ul>
  );
};

const ProductivityView = ({ reports, absentIds, loading, error }) => {
  const [period, setPeriod] = useState("daily");
  const [openId, setOpenId] = useState("");
  const rows = reports
    .map((report) => ({ report, view: summarize(report, period) }))
    .sort((a, b) => ORDER.indexOf(a.view.status) - ORDER.indexOf(b.view.status));
  const target = reports[0]?.targetTasksPerProjectPerDay;

  return (
    <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ClipboardCheck className="h-4 w-4 text-sky-600" />
            Performance
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {target
              ? `Daily target: ${target} tasks on every assigned project. Click a name for details.`
              : "Task uploads by every employee."}
          </p>
        </div>
        <div className="flex rounded-xl bg-slate-100 p-1">
          {PERIODS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={period === key}
              onClick={() => setPeriod(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                period === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading work report...
        </p>
      ) : error ? (
        <p role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">No employees found.</p>
      ) : (
        <>
        <Overview rows={rows} />
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
          {rows.map(({ report, view }) => {
            const style = STATUS[view.status];
            const percent = percentOf(view.done, view.total);
            const open = openId === report.employeeId && view.total > 0;
            return (
              <li key={report.employeeId}>
                <button
                  type="button"
                  aria-expanded={open}
                  disabled={!view.total}
                  onClick={() => setOpenId(open ? "" : report.employeeId)}
                  className="grid w-full items-center gap-3 p-4 text-left sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_5rem_7rem_1rem]"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-900 text-xs font-bold text-white">
                      {report.employee.name?.charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-slate-900">
                        {report.employee.name}
                        {absentIds?.has(report.employeeId) && (
                          <span className="ml-2 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            Absent today
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-[11px] text-slate-500">
                        {report.employee.designation || report.employee.email}
                      </span>
                    </span>
                  </span>
                  <span>
                    <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                      {view.text}
                    </span>
                    <Bar done={view.done} total={view.total} color={tone(percent).bar} />
                  </span>
                  <span
                    className={`text-2xl font-black sm:text-right ${view.total ? tone(percent).text : "text-slate-300"}`}
                  >
                    {view.total ? `${percent}%` : "-"}
                  </span>
                  <span className={`justify-self-start rounded-full px-3 py-1 text-[11px] font-bold sm:justify-self-center ${style.badge}`}>
                    {style.label}
                  </span>
                  <ChevronDown
                    className={`hidden h-4 w-4 text-slate-400 sm:block ${open ? "rotate-180" : ""} ${view.total ? "" : "invisible"}`}
                  />
                </button>
                {open && (
                  <div className="border-t border-slate-100 bg-slate-50 p-4">
                    <Details report={report} period={period} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        </>
      )}
    </section>
  );
};

const TeamPerformance = () => {
  const getEmployees = getTrainerEmployees;
  const getEmployee = getTrainerEmployee;
  const [state, setState] = useState({ reports: [], loading: true, error: "" });

  useEffect(() => {
    let active = true;

    const load = async () => {
      const response = await getEmployees();
      const employees = (response?.employees || []).filter(
        (employee) => employee.isActive !== false,
      );
      const results = await Promise.allSettled(
        employees.map((employee) =>
          getEmployee(employee._id),
        ),
      );
      const reports = results
        .filter((result) => result.status === "fulfilled" && result.value?.data)
        .map((result) => result.value.data);
      if (employees.length && !reports.length) {
        throw new Error("Unable to load the work report.");
      }
      return reports;
    };

    // The report is still useful if attendance cannot be loaded.
    const loadAbsentIds = getAbsentToday()
      .then(
        (response) =>
          new Set(response?.data?.absentEmployees?.map((e) => e._id)),
      )
      .catch(() => new Set());

    Promise.all([load(), loadAbsentIds])
      .then(([reports, absentIds]) => {
        if (active) {
          setState({ reports, absentIds, loading: false, error: "" });
        }
      })
      .catch((error) => {
        if (active) {
          setState({
            reports: [],
            loading: false,
            error: error.response?.data?.message || error.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [getEmployees, getEmployee]);

  return <ProductivityView {...state} />;
};

export default TeamPerformance;
