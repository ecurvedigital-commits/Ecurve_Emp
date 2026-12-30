import { useEffect, useState } from "react";
import api from "../service/Interceptor/axios";

const percentOf = (done, total) =>
  total ? Math.round((done / total) * 100) : 0;

const tone = (percent) =>
  percent >= 75
    ? { text: "text-emerald-600", bar: "bg-emerald-500" }
    : percent >= 40
      ? { text: "text-amber-600", bar: "bg-amber-500" }
      : { text: "text-rose-600", bar: "bg-rose-500" };

const Bar = ({ percent }) => (
  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
    <div
      className={`h-full rounded-full ${tone(percent).bar}`}
      style={{ width: `${percent}%` }}
    />
  </div>
);

// The signed-in employee's own numbers only.
const MyPerformance = () => {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/employee/project-upload-productivity", { timeout: 60000 })
      .then(({ data }) => active && setReport(data.data))
      .catch(() => active && setError("Could not load your performance."));
    return () => {
      active = false;
    };
  }, []);

  const target = report?.targetTasksPerProjectPerDay || 0;
  const projects = report?.daily?.projects || [];
  // Extra tasks on one project do not make up for another.
  const todayDone = projects.reduce(
    (sum, project) => sum + Math.min(project.taskCount, target),
    0,
  );
  const periods = [
    { label: "Today", done: todayDone, total: projects.length * target, unit: "tasks" },
    {
      label: "This week",
      done: report?.weekly?.targetMetDays || 0,
      total: report?.weekly?.assignedDays || 0,
      unit: "days",
    },
    {
      label: "This month",
      done: report?.monthly?.targetMetDays || 0,
      total: report?.monthly?.assignedDays || 0,
      unit: "days",
    },
  ];

  return (
    <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-bold text-slate-900">My Performance</h2>
        {target > 0 && (
          <p className="mt-1 text-xs text-slate-500">
            Daily target: {target} tasks on every assigned project.
          </p>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : !report ? (
        <p className="text-xs text-slate-500">Loading...</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {periods.map(({ label, done, total, unit }) => {
              const percent = percentOf(done, total);
              return (
                <div key={label} className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-[11px] font-semibold text-slate-500">
                    {label}
                  </p>
                  <p
                    className={`mt-1 text-3xl font-black ${total ? tone(percent).text : "text-slate-300"}`}
                  >
                    {total ? `${percent}%` : "-"}
                  </p>
                  <Bar percent={percent} />
                  <p className="mt-2 text-[11px] text-slate-500">
                    {total
                      ? `${done} of ${total} target ${unit}`
                      : "No project assigned"}
                  </p>
                </div>
              );
            })}
          </div>
          {projects.length > 0 && (
            <ul className="space-y-2">
              {projects.map((project) => (
                <li key={project.clientProject._id}>
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="truncate font-bold text-slate-800">
                      {project.clientProject.projectName}
                    </span>
                    <span className="shrink-0 text-slate-500">
                      {project.taskCount}/{target} today
                    </span>
                  </div>
                  <Bar
                    percent={percentOf(Math.min(project.taskCount, target), target)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
};

export default MyPerformance;
