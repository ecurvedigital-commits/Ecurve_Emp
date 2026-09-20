import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
  Plus,
  Trash2,
  CheckCircle,
  Clock,
  Send,
  Calendar,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  getTodayAttendance,
  punchOutEmployee,
} from "../service/api/attendance";
import { getEmployeeProfile } from "../service/api/auth";
import logo from "../assets/logo.png";

const Dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("tasks");
  const [punchInTime, setPunchInTime] = useState("");
  const [workSeconds, setWorkSeconds] = useState(0);
  const [employee, setEmployee] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [punchOutLoading, setPunchOutLoading] = useState(false);
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const [tasks, setTasks] = useState([
    {
      id: 1,
      text: "Review UI components for Ecurve CRM",
      priority: "High",
      done: true,
    },
    {
      id: 2,
      text: "Fix navigation active state issue in ERP",
      priority: "Medium",
      done: false,
    },
    {
      id: 3,
      text: "Design employee ID Card preview template",
      priority: "High",
      done: false,
    },
    {
      id: 4,
      text: "Submit daily sprint progress report",
      priority: "Low",
      done: false,
    },
  ]);
  const [newTaskText, setNewTaskText] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("Medium");

  const [leaveForm, setLeaveForm] = useState({
    type: "Casual Leave",
    from: "",
    to: "",
    reason: "",
  });
  const [leaveHistory, setLeaveHistory] = useState([
    {
      id: 1,
      type: "Casual Leave",
      from: "2026-09-02",
      to: "2026-09-03",
      reason: "Personal family work",
      status: "Approved",
    },
    {
      id: 2,
      type: "Medical Leave",
      from: "2026-08-14",
      to: "2026-08-15",
      reason: "Viral fever checkup",
      status: "Approved",
    },
  ]);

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

    const fetchTodayAttendance = async () => {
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
    fetchTodayAttendance();

    const interval = setInterval(() => {
      setWorkSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTimer = (totalSec) => {
    const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const s = String(totalSec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const handlePunchOut = async () => {
    setPunchOutLoading(true);
    try {
      const res = await punchOutEmployee();

      setToast({
        show: true,
        message: res?.message || "Punched out successfully!",
        type: "success",
      });

      localStorage.removeItem("punchInTime");
      localStorage.removeItem("punchInTimestamp");

      setTimeout(() => {
        navigate("/punch-in");
      }, 1800);
    } catch (err) {
      setToast({
        show: true,
        message:
          err.response?.data?.message ||
          "Failed to punch out. Please try again.",
        type: "error",
      });

      setTimeout(() => {
        setToast({ show: false, message: "", type: "success" });
      }, 3500);
    } finally {
      setPunchOutLoading(false);
    }
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    setTasks([
      ...tasks,
      {
        id: Date.now(),
        text: newTaskText.trim(),
        priority: newTaskPriority,
        done: false,
      },
    ]);
    setNewTaskText("");
  };

  const toggleTask = (id) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const deleteTask = (id) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  const handleApplyLeave = (e) => {
    e.preventDefault();
    if (!leaveForm.from || !leaveForm.to || !leaveForm.reason) return;
    setLeaveHistory([
      { id: Date.now(), ...leaveForm, status: "Pending" },
      ...leaveHistory,
    ]);
    setLeaveForm({ type: "Casual Leave", from: "", to: "", reason: "" });
  };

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

  return (
    <div className="min-h-screen w-full bg-white flex flex-col overflow-x-hidden relative">
      {toast.show && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-[9999] flex items-center gap-3 bg-white px-6 py-4 rounded-2xl shadow-2xl transition-all duration-300 border border-emerald-200 text-emerald-700 shadow-emerald-500/20">
          <div
            className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
              toast.type === "success"
                ? "bg-emerald-100 text-emerald-600"
                : "bg-rose-100 text-rose-600"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">
              {toast.type === "success" ? "Punch Out Confirmed" : "Error"}
            </p>
            <p className="text-xs text-slate-500 font-medium">
              {toast.message}
            </p>
          </div>
        </div>
      )}

      <nav className="sticky top-0 z-30 w-full bg-white/90 backdrop-blur-md border-b border-slate-100 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Ecurve Logo" className="h-9 object-contain" />
          <div className="hidden md:block pl-3 border-l border-slate-200">
            <h1 className="text-sm font-bold text-slate-800 leading-tight">
              ECURVE DIGITAL
            </h1>
            <p className="text-xs text-slate-400">
              Enterprise Resource Planning
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-xl text-xs font-medium text-slate-600">
            <Clock className="h-3.5 w-3.5 text-sky-500" />
            <span>
              Shift:{" "}
              <strong className="font-mono text-slate-900">
                {formatTimer(workSeconds)}
              </strong>
            </span>
          </div>

          <button
            onClick={handlePunchOut}
            disabled={punchOutLoading}
            className="flex items-center gap-2 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold rounded-xl transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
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

      <div className="w-full bg-slate-50/70 border-b border-slate-100 px-4 sm:px-8 overflow-x-auto">
        <div className="flex items-center gap-2 py-2.5 max-w-6xl mx-auto">
          {[
            { id: "tasks", label: "Daily Tasks", icon: CheckSquare },
            { id: "profile", label: "Profile & ID Card", icon: User },
            { id: "projects", label: "Total Projects", icon: Briefcase },
            { id: "salary", label: "Salary Slip", icon: CreditCard },
            { id: "performance", label: "Performance", icon: TrendingUp },
            { id: "leave", label: "Apply Leave", icon: CalendarOff },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? "bg-sky-500 text-white shadow-md shadow-sky-500/25"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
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
                <div className="relative h-11 w-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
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
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="bg-white/80 border border-emerald-100 rounded-2xl px-4 py-2.5 shadow-sm">
                <span className="text-[11px] font-semibold text-slate-400 block">
                  Today's Punch In
                </span>
                <span className="text-sm font-mono font-extrabold text-emerald-600 animate-pulse block mt-0.5">
                  {punchInTime || todayAttendance?.time || "--:--:--"}
                </span>
              </div>

              <div className="bg-white/80 border border-slate-100 rounded-2xl px-4 py-2.5 shadow-sm">
                <span className="text-[11px] font-semibold text-slate-400 block">
                  Active Time
                </span>
                <span className="text-sm font-mono font-extrabold text-slate-800 block mt-0.5">
                  {formatTimer(workSeconds)}
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1 bg-white/80 border border-slate-100 rounded-2xl px-4 py-2.5 shadow-sm flex flex-col justify-center">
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

        {activeTab === "tasks" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Daily Task Checklist
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Assign, track, and complete daily tasks
                </p>
              </div>
              <div className="text-xs font-semibold px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100 w-fit">
                {tasks.filter((t) => t.done).length} / {tasks.length} Completed
              </div>
            </div>

            <form
              onSubmit={handleAddTask}
              className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm"
            >
              <input
                type="text"
                placeholder="Enter new task description..."
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-sky-500"
              />
              <select
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value)}
                className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-sky-500"
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
              <button
                type="submit"
                className="px-5 py-2.5 bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs rounded-xl shadow-md shadow-sky-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Plus className="h-4 w-4" />
                <span>Add Task</span>
              </button>
            </form>

            <div className="space-y-2.5">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                    task.done
                      ? "bg-slate-50/80 border-slate-200 opacity-60"
                      : "bg-white border-slate-200 shadow-sm"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <button
                      onClick={() => toggleTask(task.id)}
                      className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors ${
                        task.done
                          ? "bg-sky-500 border-sky-500 text-white"
                          : "border-slate-300 hover:border-sky-500"
                      }`}
                    >
                      {task.done && <CheckCircle className="h-4 w-4" />}
                    </button>
                    <span
                      className={`text-sm font-medium ${task.done ? "line-through text-slate-400" : "text-slate-800"}`}
                    >
                      {task.text}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-md ${
                        task.priority === "High"
                          ? "bg-rose-50 text-rose-600 border border-rose-100"
                          : task.priority === "Medium"
                            ? "bg-amber-50 text-amber-600 border border-amber-100"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {task.priority}
                    </span>
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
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
                      <span className="font-bold text-slate-800">{empId}</span>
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

        {activeTab === "salary" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Salary & Compensation
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Monthly payslips and remuneration breakdown
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <span className="text-xs text-slate-400 font-medium">
                  Monthly Gross
                </span>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  ₹ 85,000
                </p>
                <span className="text-[11px] text-emerald-600 font-semibold">
                  +6% increment this cycle
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <span className="text-xs text-slate-400 font-medium">
                  Net Take Home
                </span>
                <p className="text-2xl font-bold text-sky-600 mt-1">₹ 78,200</p>
                <span className="text-[11px] text-slate-400">
                  After PF & TDS deduction
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <span className="text-xs text-slate-400 font-medium">
                  Total Deductions
                </span>
                <p className="text-2xl font-bold text-rose-500 mt-1">₹ 6,800</p>
                <span className="text-[11px] text-slate-400">
                  EPF: ₹3,800 | Tax: ₹3,000
                </span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-4">
                Recent Payslips
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {[
                  {
                    month: "August 2026",
                    paidOn: "31 Aug 2026",
                    amount: "₹ 78,200",
                  },
                  {
                    month: "July 2026",
                    paidOn: "31 Jul 2026",
                    amount: "₹ 78,200",
                  },
                  {
                    month: "June 2026",
                    paidOn: "30 Jun 2026",
                    amount: "₹ 78,200",
                  },
                ].map((slip, i) => (
                  <div
                    key={i}
                    className="py-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-800">{slip.month}</p>
                      <span className="text-slate-400">
                        Disbursed on {slip.paidOn}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-slate-800">
                        {slip.amount}
                      </span>
                      <button className="flex items-center gap-1 text-sky-600 hover:text-sky-700 font-semibold cursor-pointer">
                        <Download className="h-4 w-4" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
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

              <form onSubmit={handleApplyLeave} className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Leave Category
                  </label>
                  <select
                    value={leaveForm.type}
                    onChange={(e) =>
                      setLeaveForm({ ...leaveForm, type: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-none focus:border-sky-500"
                  >
                    <option value="Casual Leave">Casual Leave</option>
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
                      onChange={(e) =>
                        setLeaveForm({ ...leaveForm, from: e.target.value })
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
                      onChange={(e) =>
                        setLeaveForm({ ...leaveForm, to: e.target.value })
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
                  className="w-full py-3 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md shadow-sky-500/20"
                >
                  <Send className="h-4 w-4" />
                  <span>Submit Leave Request</span>
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-slate-900">
                Leave History & Status
              </h3>
              <div className="space-y-3 text-xs">
                {leaveHistory.map((lh) => (
                  <div
                    key={lh.id}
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
                        lh.status === "Approved"
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                          : "bg-amber-50 text-amber-600 border border-amber-100"
                      }`}
                    >
                      {lh.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
