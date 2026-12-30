import { useEffect, useState } from "react";
import api from "../service/Interceptor/axios";
import { PROJECT_STATUSES, formatUpdatedAt } from "../service/projectStatuses";

// Trainer and admin view: the latest status of every running project.
const ProjectUpdatesBoard = () => {
  const [projects, setProjects] = useState([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/project-updates", { timeout: 60000 })
      .then(({ data }) => active && setProjects(data.projects || []))
      .catch(() => active && setError("Could not load project updates."));
    return () => {
      active = false;
    };
  }, []);

  const visible = filter
    ? projects.filter((project) => project.status === filter)
    : projects;

  return (
    <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-lg font-black text-slate-900">Project Updates</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Why each project is pending or stuck, as reported by employees. Click
          a box to filter.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Object.entries(PROJECT_STATUSES).map(([key, style]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(filter === key ? "" : key)}
            className={`rounded-2xl bg-gradient-to-br p-3 text-left text-white ${style.tile} ${
              filter === key
                ? "ring-2 ring-slate-900 ring-offset-2"
                : "opacity-85 hover:opacity-100"
            }`}
          >
            <span className="block text-2xl font-black">
              {projects.filter((project) => project.status === key).length}
            </span>
            <span className="block text-[11px] font-bold">{style.label}</span>
          </button>
        ))}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
          No project updates to show.
        </p>
      ) : (
        <ul className="grid max-h-[32rem] gap-3 overflow-y-auto lg:grid-cols-2">
          {visible.map((project) => {
            const style = PROJECT_STATUSES[project.status];
            return (
              <li
                key={project.projectId}
                className={`space-y-2 rounded-2xl border border-l-4 border-slate-200 p-4 ${style.card}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {project.projectName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {project.clientName} · {project.completionPercentage}%
                      done
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${style.badge}`}
                  >
                    {style.label}
                  </span>
                </div>
                {project.reason && (
                  <p className="whitespace-pre-wrap break-words text-xs text-slate-700">
                    {project.reason}
                  </p>
                )}
                <p className="text-[11px] text-slate-500">
                  {project.updatedBy} · {formatUpdatedAt(project.updatedAt)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ProjectUpdatesBoard;
