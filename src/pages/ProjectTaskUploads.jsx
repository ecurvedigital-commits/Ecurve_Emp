import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  FileImage,
  Loader2,
  RefreshCw,
  UploadCloud,
} from "lucide-react";
import { getEmployeeProjectTasks, submitEmployeeProjectTask } from "../service/api/employee";

const PAGE_SIZE = 5;

const getTaskList = (response) => {
  const candidates = [response, response?.data, response?.data?.data];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    for (const key of ["tasks", "uploads"]) {
      if (Array.isArray(candidate?.[key])) return candidate[key];
    }
  }
  return null;
};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
};

const getProjectName = (assignment) =>
  assignment?.clientProjectId?.projectName ||
  assignment?.projectName ||
  assignment?.clientProjectId?.clientName ||
  "Assigned project";

const ProjectTaskUploads = ({
  projects,
  projectsLoading,
  projectsError,
  onRetryProjects,
}) => {
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState("");
  const [taskPage, setTaskPage] = useState(1);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [screenshots, setScreenshots] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");
  const screenshotInputRef = useRef(null);

  const selectedProject =
    projects.find(
      (project) =>
        String(project._id) === String(selectedAssignmentId),
    ) || projects[0];
  const assignmentId = selectedProject?._id || "";

  useEffect(() => {
    if (!assignmentId) return undefined;
    let active = true;
    getEmployeeProjectTasks(assignmentId)
      .then((response) => {
        if (response?.success === false) {
          throw new Error(response.message || "Unable to load project uploads.");
        }
        const list = getTaskList(response);
        if (!list) throw new Error("Unexpected project tasks response.");
        if (active) {
          setTasks(list);
          setTaskPage(1);
        }
      })
      .catch((error) => {
        if (active) {
          setTasksError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load project uploads.",
          );
          setTasks([]);
        }
      })
      .finally(() => {
        if (active) setTasksLoading(false);
      });

    return () => {
      active = false;
    };
  }, [assignmentId, refreshVersion]);

  const handleAssignmentChange = (event) => {
    setSelectedAssignmentId(event.target.value);
    setTaskPage(1);
    setTasksLoading(true);
    setTasksError("");
    setSubmitError("");
    setSubmitMessage("");
  };

  const handleRefreshTasks = () => {
    if (!assignmentId) return;
    setTasksLoading(true);
    setTasksError("");
    setRefreshVersion((current) => current + 1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");
    setSubmitMessage("");
    if (!assignmentId) {
      setSubmitError("Choose a project before uploading a task.");
      return;
    }
    if (!title.trim() || !description.trim()) {
      setSubmitError("Enter both a task title and description.");
      return;
    }
    if (!screenshots.length) {
      setSubmitError("Attach a screenshot to upload this task.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitEmployeeProjectTask(assignmentId, {
        title: title.trim(),
        description: description.trim(),
        screenshots,
      });
      if (response?.success === false) {
        throw new Error(response.message || "Task upload failed.");
      }
      setSubmitMessage(response?.message || "Task uploaded successfully.");
      setTitle("");
      setDescription("");
      setScreenshots([]);
      if (screenshotInputRef.current) screenshotInputRef.current.value = "";
      setTaskPage(1);
      setTasksLoading(true);
      setRefreshVersion((current) => current + 1);
    } catch (error) {
      setSubmitError(
        error.response?.data?.message || error.message || "Task upload failed.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(tasks.length / PAGE_SIZE));
  const visibleTasks = tasks.slice(
    (taskPage - 1) * PAGE_SIZE,
    taskPage * PAGE_SIZE,
  );
  const firstVisibleTask = tasks.length ? (taskPage - 1) * PAGE_SIZE + 1 : 0;
  const lastVisibleTask = Math.min(taskPage * PAGE_SIZE, tasks.length);

  return (
    <section className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
          My Projects
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
          Project Task Uploads
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Upload task updates to an assigned project and review your previous
          uploads. There is no daily upload limit.
        </p>
      </div>

      {projectsError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700"
        >
          <span>{projectsError}</span>
          <button
            type="button"
            onClick={onRetryProjects}
            className="shrink-0 rounded-lg bg-white px-3 py-2 font-bold text-rose-700 shadow-sm"
          >
            Try again
          </button>
        </div>
      )}

      {projectsLoading ? (
        <div className="flex justify-center rounded-3xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
        </div>
      ) : !projects.length ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center text-sm text-slate-500">
          No assigned projects are available for task uploads.
        </div>
      ) : (
        <>
          <label className="block max-w-xl">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">
              Select project
            </span>
            <select
              value={assignmentId}
              onChange={handleAssignmentChange}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-800 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            >
              {projects.map((project, index) => (
                <option
                  key={project._id || project.id || index}
                  value={project._id || project.id}
                >
                  {getProjectName(project)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Upload a task
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  At least one screenshot is required (up to 10). You can upload
                  multiple tasks per day.
                </p>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Title
                </span>
                <input
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  placeholder="Task title"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Description
                </span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  required
                  rows={4}
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  placeholder="Describe the work"
                />
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs font-semibold text-slate-600 hover:border-sky-300 hover:bg-sky-50">
                <FileImage className="h-4 w-4 text-sky-500" />
                <span className="min-w-0 flex-1 truncate">
                  {screenshots.length
                    ? screenshots.map((file) => file.name).join(", ")
                    : "Attach screenshots"}
                </span>
                <input
                  ref={screenshotInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) =>
                    setScreenshots(
                      Array.from(event.target.files || []).slice(0, 10),
                    )
                  }
                  className="sr-only"
                />
              </label>

              {submitError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {submitError}
                </p>
              )}
              {submitMessage && (
                <p className="text-xs font-medium text-emerald-700">
                  {submitMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !assignmentId}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UploadCloud className="h-4 w-4" />
                )}
                Upload task
              </button>
            </form>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Your uploads
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {getProjectName(selectedProject)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRefreshTasks}
                  disabled={tasksLoading}
                  aria-label="Refresh project task uploads"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${tasksLoading ? "animate-spin" : ""}`}
                  />
                </button>
              </div>

              {tasksError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
                >
                  {tasksError}
                </div>
              )}

              {tasksLoading ? (
                <div className="flex justify-center py-14">
                  <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
                </div>
              ) : visibleTasks.length ? (
                <div className="mt-4 space-y-3">
                  {visibleTasks.map((task, index) => {
                    const taskId = task._id || task.id || index;
                    const screenshotName =
                      task.screenshot?.originalName ||
                      task.screenshot?.filename ||
                      (typeof task.screenshot === "string"
                        ? "Screenshot attached"
                        : "");
                    return (
                      <article
                        key={taskId}
                        className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-sm font-bold text-slate-800">
                            {task.title || "Task upload"}
                          </h4>
                          {(task.createdAt || task.created_at) && (
                            <span className="flex shrink-0 items-center gap-1 text-[10px] text-slate-400">
                              <CalendarDays className="h-3 w-3" />
                              {formatDate(task.createdAt || task.created_at)}
                            </span>
                          )}
                        </div>
                        {task.description && (
                          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">
                            {task.description}
                          </p>
                        )}
                        {screenshotName && (
                          <p className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                            <FileImage className="h-3.5 w-3.5" />
                            {screenshotName}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-200 px-4 py-12 text-center">
                  <ClipboardList className="mx-auto h-7 w-7 text-slate-300" />
                  <p className="mt-2 text-xs font-semibold text-slate-600">
                    No task uploads for this project yet.
                  </p>
                </div>
              )}

              {!tasksLoading && tasks.length > PAGE_SIZE && (
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <p className="text-[11px] text-slate-500">
                    Showing {firstVisibleTask}–{lastVisibleTask} of{" "}
                    {tasks.length}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setTaskPage((page) => Math.max(1, page - 1))
                      }
                      disabled={taskPage === 1}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {taskPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setTaskPage((page) => Math.min(totalPages, page + 1))
                      }
                      disabled={taskPage === totalPages}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
};

export default ProjectTaskUploads;
