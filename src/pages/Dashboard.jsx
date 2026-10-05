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
  Plus,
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
} from "lucide-react";
import {
  getTodayAttendance,
  punchOutEmployee,
} from "../service/api/attendance";
import { getEmployeeProfile } from "../service/api/auth";
import { uploadDailyTask, getDailyTasks } from "../service/api/task";
import { getMySalary } from "../service/api/salary";
import {
  getEmployeeAssignedProjects,
  submitDailyResponsibility,
} from "../service/api/activeClient";
import logo from "../assets/logo.png";

const Dashboard = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const punchOutWebcamRef = useRef(null);

  const [activeTab, setActiveTab] = useState("tasks");
  const [punchInTime, setPunchInTime] = useState("");
  const [workSeconds, setWorkSeconds] = useState(0);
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

  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [taskSubmitLoading, setTaskSubmitLoading] = useState(false);
  const [selectedFilterDate, setSelectedFilterDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [salaryData, setSalaryData] = useState(null);
  const [salaryLoading, setSalaryLoading] = useState(false);

  const [clientProjects, setClientProjects] = useState([]);
  const [clientProjectsLoading, setClientProjectsLoading] = useState(false);
  const [submittingProjectId, setSubmittingProjectId] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [clientTaskText, setClientTaskText] = useState("");
  const [clientComment, setClientComment] = useState("");
  const [clientScreenshot, setClientScreenshot] = useState(null);
  const [modalImage, setModalImage] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);

  const [taskForm, setTaskForm] = useState({
    projectName: "",
    title: "",
    description: "",
    category: "Other",
    priority: "Medium",
    dueDate: new Date().toISOString().split("T")[0],
    image: null,
  });
  const [previewImage, setPreviewImage] = useState(null);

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

  const showNotification = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3500);
  };

  const fetchTasks = async (date) => {
    setTasksLoading(true);
    try {
      const targetDate = date || selectedFilterDate;
      const res = await getDailyTasks({ date: targetDate });

      if (res?.success && Array.isArray(res?.tasks)) {
        setTasks(res.tasks);
      } else if (res?.success && Array.isArray(res?.data)) {
        setTasks(res.data);
      } else if (Array.isArray(res?.tasks)) {
        setTasks(res.tasks);
      } else if (Array.isArray(res)) {
        setTasks(res);
      } else {
        setTasks([]);
      }
    } catch (err) {
      setTasks([]);
    } finally {
      setTasksLoading(false);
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
    fetchTasks(selectedFilterDate);
    fetchSalary();
    fetchClientProjects();

    const interval = setInterval(() => {
      setWorkSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
    fetchTasks(selectedFilterDate);
  }, [selectedFilterDate]);

  useEffect(() => {
    if (activeTab === "salary") {
      fetchSalary();
    } else if (activeTab === "client-projects") {
      fetchClientProjects();
    }
  }, [activeTab]);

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
        errorMsg.toLowerCase().includes("no active punch")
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
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setTaskForm({ ...taskForm, image: null });
    setPreviewImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();

    if (
      !taskForm.projectName.trim() ||
      !taskForm.title.trim() ||
      !taskForm.description.trim()
    ) {
      showNotification("Please fill all required fields", "error");
      return;
    }

    setTaskSubmitLoading(true);
    try {
      const res = await uploadDailyTask({
        projectName: taskForm.projectName.trim(),
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        category: taskForm.category,
        priority: taskForm.priority,
        dueDate: taskForm.dueDate,
        image: taskForm.image,
      });

      if (res?.success || res?.task) {
        showNotification(res?.message || "Task uploaded successfully!");
        setTaskForm({
          projectName: "",
          title: "",
          description: "",
          category: "Other",
          priority: "Medium",
          dueDate: new Date().toISOString().split("T")[0],
          image: null,
        });
        setPreviewImage(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        fetchTasks(selectedFilterDate);
      } else {
        showNotification(res?.message || "Failed to add task", "error");
      }
    } catch (err) {
      showNotification(
        err.response?.data?.message || "Error submitting daily task",
        "error",
      );
    } finally {
      setTaskSubmitLoading(false);
    }
  };

  const handleClientTaskSubmit = async (e, projectId) => {
    e.preventDefault();
    if (!clientTaskText.trim()) return;

    setSubmittingProjectId(projectId);
    try {
      const formData = new FormData();
      formData.append("projectId", projectId);
      formData.append("taskText", clientTaskText.trim());
      formData.append("comment", clientComment.trim());
      if (clientScreenshot) {
        formData.append("screenshot", clientScreenshot);
      }

      const res = await submitDailyResponsibility(formData);
      if (res?.success) {
        showNotification(
          "Daily responsibility submitted with proof successfully!",
        );
        setClientTaskText("");
        setClientComment("");
        setClientScreenshot(null);
        setSelectedProjectId("");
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
      setSubmittingProjectId(null);
    }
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

  const filteredTasks = tasks.filter((t) => {
    if (!selectedFilterDate) return true;
    const taskDate = (t.createdAt || t.dueDate || "").split("T")[0];
    return taskDate ? taskDate === selectedFilterDate : true;
  });

  const totalPages = Math.ceil(filteredTasks.length / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentTasks = filteredTasks.slice(indexOfFirstItem, indexOfLastItem);

  const completedCount = filteredTasks.filter(
    (t) => t.status === "Completed",
  ).length;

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

      <nav className="sticky top-0 z-30 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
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

      {/* TAB NAVIGATION */}
      <div className="w-full bg-white border-b border-slate-200/80 px-4 sm:px-8 overflow-x-auto">
        <div className="flex items-center gap-2 py-2.5 max-w-6xl mx-auto">
          {[
            { id: "tasks", label: "Daily Tasks", icon: CheckSquare },
            {
              id: "client-projects",
              label: "Client Projects",
              icon: Building2,
            },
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
                    ? "bg-sky-500 text-white shadow-sm shadow-sky-500/20"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/70"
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
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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

              <div className="col-span-2 sm:col-span-1 bg-white border border-slate-200/70 rounded-2xl px-4 py-2.5 shadow-sm flex flex-col justify-center">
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

        {/* CLIENT PROJECTS TAB */}
        {activeTab === "client-projects" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Assigned Client Projects & Daily Responsibilities
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your assigned duties remain active daily. Select a date to
                  upload or check your work proof.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex items-center">
                  <Calendar className="absolute left-3.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="date"
                    value={selectedFilterDate}
                    onChange={(e) => setSelectedFilterDate(e.target.value)}
                    className="pl-9 pr-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-sky-500 font-medium text-slate-700 shadow-sm cursor-pointer"
                  />
                </div>
              </div>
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
                {clientProjects.map((proj) => {
                  const todaysSubmissions = (proj.submissions || []).filter(
                    (sub) => {
                      const subDate = new Date(sub.submittedAt)
                        .toISOString()
                        .split("T")[0];
                      return subDate === selectedFilterDate;
                    },
                  );

                  return (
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
                          {proj.deadline && (
                            <span className="text-[11px] font-mono text-slate-400">
                              Deadline: {proj.deadline}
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

                        <div className="pt-2 border-t border-slate-100 space-y-2">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                            Permanent Assigned Responsibilities (Daily Duties):
                          </span>
                          <ul className="space-y-1.5">
                            {proj.tasks?.map((t, i) => (
                              <li
                                key={i}
                                className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-700 font-medium"
                              >
                                • {t.text}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-2 border-t border-slate-100 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wide">
                              Submissions for Date: {selectedFilterDate}
                            </span>
                          </div>

                          {todaysSubmissions.length > 0 ? (
                            <div className="space-y-2">
                              {todaysSubmissions.map((sub, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100 text-xs space-y-1.5"
                                >
                                  <div className="flex justify-between items-center">
                                    <span className="font-bold text-slate-800">
                                      {sub.taskText}
                                    </span>
                                    <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100 px-2 py-0.5 rounded">
                                      Submitted
                                    </span>
                                  </div>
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
                                      className="text-[11px] font-bold text-sky-600 hover:underline flex items-center gap-1 cursor-pointer pt-1"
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
                              No update uploaded for {selectedFilterDate} yet.
                              You can submit below.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-100">
                        {selectedProjectId === proj._id ? (
                          <form
                            onSubmit={(e) =>
                              handleClientTaskSubmit(e, proj._id)
                            }
                            className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-900">
                                Upload Update for: {selectedFilterDate}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedProjectId("")}
                                className="text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>

                            <input
                              type="text"
                              required
                              placeholder="What did you complete today? (e.g. Completed daily posters)"
                              value={clientTaskText}
                              onChange={(e) =>
                                setClientTaskText(e.target.value)
                              }
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-sky-500"
                            />

                            <input
                              type="text"
                              placeholder="Optional remarks / comments"
                              value={clientComment}
                              onChange={(e) => setClientComment(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-sky-500"
                            />

                            <div className="space-y-1">
                              <label className="block text-[11px] font-semibold text-slate-500">
                                Upload Screenshot Proof
                              </label>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  setClientScreenshot(e.target.files[0])
                                }
                                className="w-full text-xs text-slate-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
                              />
                            </div>

                            <button
                              type="submit"
                              disabled={submittingProjectId === proj._id}
                              className="w-full py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-md shadow-sky-500/20 flex items-center justify-center gap-2 cursor-pointer"
                            >
                              {submittingProjectId === proj._id && (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              )}
                              <span>Submit Daily Update</span>
                            </button>
                          </form>
                        ) : (
                          <button
                            onClick={() => setSelectedProjectId(proj._id)}
                            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
                          >
                            <UploadCloud className="h-4 w-4" />
                            <span>Submit Update for {selectedFilterDate}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "tasks" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Daily Task Management
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload daily tasks and track status with date filters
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
              onSubmit={handleCreateTask}
              className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-sky-500" />
                  <span>Submit New Daily Task</span>
                </h3>
                <span className="text-[11px] text-slate-400">
                  multipart/form-data
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Project Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ERP Management System"
                    value={taskForm.projectName}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, projectName: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-sky-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Task Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Task Module Integration"
                    value={taskForm.title}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, title: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-sky-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Category
                  </label>
                  <select
                    value={taskForm.category}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, category: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:border-sky-500 transition-colors"
                  >
                    <option value="Feature Request">Feature Request</option>
                    <option value="Bug Fix">Bug Fix</option>
                    <option value="UI/UX Design">UI/UX Design</option>
                    <option value="Documentation">Documentation</option>
                    <option value="Testing & QA">Testing & QA</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Priority
                  </label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, priority: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:border-sky-500 transition-colors"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, dueDate: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:border-sky-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Attachment / Image (Proof)
                  </label>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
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
                        : "Select task image..."}
                    </span>
                    <Paperclip className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-2" />
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Integrated image upload feature with cloudinary memory storage"
                  value={taskForm.description}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, description: e.target.value })
                  }
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-sky-500 resize-none transition-colors"
                />
              </div>

              {previewImage && (
                <div className="flex items-center gap-3 p-2 bg-slate-50 border border-slate-200 rounded-xl w-fit">
                  <img
                    src={previewImage}
                    alt="Upload Preview"
                    className="h-12 w-12 object-cover rounded-lg border border-slate-200"
                  />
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
                    <Plus className="h-4 w-4" />
                  )}
                  <span>
                    {taskSubmitLoading ? "Uploading Task..." : "Add Daily Task"}
                  </span>
                </button>
              </div>
            </form>

            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Tasks for: {selectedFilterDate}
                </h3>
                <span className="text-xs text-slate-400">
                  Total: {filteredTasks.length}
                </span>
              </div>

              {tasksLoading ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                  <Loader2 className="h-6 w-6 text-sky-500 animate-spin mx-auto mb-2" />
                  <p className="text-xs text-slate-500 font-medium">
                    Loading daily tasks...
                  </p>
                </div>
              ) : currentTasks.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                  <CheckSquare className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">
                    No tasks found for this date
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Submit the form above or select a different date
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
                              {task.category && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/60">
                                  {task.category}
                                </span>
                              )}
                              <span
                                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-md ${
                                  task.priority === "High"
                                    ? "bg-rose-50 text-rose-600 border border-rose-100"
                                    : task.priority === "Medium"
                                      ? "bg-amber-50 text-amber-600 border border-amber-100"
                                      : "bg-emerald-50 text-emerald-600 border border-emerald-100"
                                }`}
                              >
                                {task.priority || "Medium"}
                              </span>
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
                        setCurrentPage((prev) => Math.min(prev + 1, totalPages))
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
                  className="w-full py-3 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm shadow-sky-500/20"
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
