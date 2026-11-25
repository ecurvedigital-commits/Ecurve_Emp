import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import {
  Clock,
  Calendar,
  Fingerprint,
  LogOut,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Camera,
  X,
} from "lucide-react";
import {
  getTodayAttendance,
  punchInEmployee,
} from "../service/api/attendance";
import logo from "../assets/logo.png";

const PunchIn = () => {
  const navigate = useNavigate();
  const webcamRef = useRef(null);

  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successToast, setSuccessToast] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const checkTodayAttendance = async () => {
      try {
        const res = await getTodayAttendance();
        const data = res?.data;
        const isAlreadyPunchedIn =
          res?.success &&
          data &&
          (data.status === "punched-in" ||
            data.status === "active" ||
            Boolean(data.punchInTime));

        if (isAlreadyPunchedIn) {
          navigate("/dashboard", { replace: true });
        }
      } catch (err) {
        // If today's attendance cannot be checked, allow the user to try punch-in.
      }
    };

    checkTodayAttendance();
  }, [navigate]);

  // Safed (White) image banane ka function (Fallback for broken camera)
  const createWhiteImage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white"; // White background
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg"); // Returns base64 image string
  };

  const handlePunchIn = async () => {
    setErrorMsg("");
    setLoading(true);

    try {
      // 1. Camera se image lene ki koshish karein
      let imageSrc = webcamRef.current?.getScreenshot();

      // 2. Agar camera se image nahi aayi (Camera kharab hai ya error hai), toh white image banayein
      if (!imageSrc) {
        console.warn("Camera failed to capture, using white fallback image.");
        imageSrc = createWhiteImage();
      }

      // 3. Base64 string ko properly File Object (Binary) me convert karein
      const arr = imageSrc.split(",");
      const mime = arr[0].match(/:(.*?);/)[1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const file = new File([u8arr], "punch-in.jpg", { type: mime });

      // 4. FormData banayein aur file append karein
      const formData = new FormData();
      formData.append("image", file);

      // 5. API call karein
      const data = await punchInEmployee(formData);

      const punchTime = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      localStorage.setItem("punchInTime", data?.punchInTime || punchTime);
      localStorage.setItem("punchInTimestamp", Date.now().toString());

      setSuccessToast(data?.message || "Punch in successful!");
      setShowCamera(false);

      setTimeout(() => {
        navigate("/dashboard");
      }, 1500);
    } catch (err) {
      console.error("Punch In Error:", err);
      const message =
        err.response?.data?.message || "Punch in failed. Please try again.";
      const normalizedMessage = message.toLowerCase();
      const isAlreadyPunchedIn =
        normalizedMessage.includes("already punched in") ||
        normalizedMessage.includes("already punched") ||
        normalizedMessage.includes("active punch");

      setErrorMsg(message);
      setShowCamera(false);

      if (isAlreadyPunchedIn) {
        setSuccessToast("You are already punched in.");
        setErrorMsg("");
        setTimeout(() => {
          navigate("/dashboard", { replace: true });
        }, 1000);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("accountType");
    localStorage.removeItem("employee");
    navigate("/login");
  };

  const isAlreadyPunchedIn = errorMsg
    .toLowerCase()
    .includes("already punched in");

  return (
    <div className="relative min-h-screen w-full bg-white flex flex-col justify-between overflow-hidden">
      {/* SUCCESS TOAST */}
      {successToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-white border border-emerald-200 text-emerald-700 px-5 py-3.5 rounded-2xl shadow-xl shadow-emerald-500/10 transition-all duration-300">
          <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">Success</p>
            <p className="text-xs text-slate-500">{successToast}</p>
          </div>
        </div>
      )}

      {/* CAMERA MODAL */}
      {showCamera && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 transition-all duration-300">
          <div className="bg-white p-5 sm:p-6 rounded-3xl w-full max-w-sm shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Capture Photo
                </h3>
                <p className="text-xs text-slate-500">
                  Look at the camera to punch in
                </p>
              </div>
              <button
                onClick={() => setShowCamera(false)}
                className="h-8 w-8 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black mb-5 border-2 border-slate-100 shadow-inner">
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                videoConstraints={{ facingMode: "user" }}
                className="w-full h-auto object-cover aspect-square"
                // Agar camera fail ho jaye toh error catch karne ke liye (Optional par useful hai)
                onUserMediaError={() =>
                  console.warn("Camera access denied or failed.")
                }
              />
            </div>

            <button
              onClick={handlePunchIn}
              disabled={loading}
              className="w-full py-3.5 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-sky-500/25"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Camera className="h-5 w-5" />
                  <span>Capture & Punch In</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* BACKGROUND EFFECTS */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-sky-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[450px] h-[450px] bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />

      {/* HEADER */}
      <header className="relative z-10 w-full border-b border-slate-100 bg-white/80 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Ecurve" className="h-10 object-contain" />
          <div className="hidden sm:block border-l border-slate-200 pl-3">
            <h2 className="text-sm font-bold text-slate-800 tracking-wide">
              ECURVE ERP
            </h2>
            <p className="text-xs text-slate-400">Attendance Portal</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </header>

      {/* MAIN CONTENT */}
      <main className="relative z-10 max-w-xl mx-auto w-full px-4 py-8 flex flex-col items-center justify-center flex-1">
        <div className="w-full bg-white border border-slate-100 rounded-3xl p-8 sm:p-12 shadow-[0_20px_50px_rgba(0,0,0,0.05)] flex flex-col items-center text-center">
          {errorMsg && (
            <div className="w-full mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium space-y-3 text-left">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>

              {isAlreadyPunchedIn && (
                <button
                  onClick={() => navigate("/dashboard")}
                  className="w-full py-2.5 px-4 bg-white hover:bg-rose-100/50 border border-rose-200 text-rose-700 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sky-50 border border-sky-100 text-sky-600 text-xs font-semibold mb-6">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              {currentTime.toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          </div>

          <div className="flex items-center gap-3 text-slate-900 mb-2">
            <Clock className="h-9 w-9 sm:h-11 sm:w-11 text-sky-500 animate-pulse" />
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight font-mono text-slate-800">
              {currentTime.toLocaleTimeString()}
            </h1>
          </div>
          <p className="text-sm text-slate-400 mb-10">
            Punch in to begin your shift
          </p>

          <button
            onClick={() => setShowCamera(true)}
            className="w-48 h-48 rounded-full bg-gradient-to-tr from-sky-500 via-blue-600 to-emerald-500 text-white font-bold flex flex-col items-center justify-center gap-3 shadow-2xl shadow-sky-500/30 hover:shadow-sky-500/50 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer group"
          >
            <Fingerprint className="h-16 w-16 group-hover:scale-110 transition-transform" />
            <span className="text-lg tracking-wider uppercase font-semibold">
              PUNCH IN
            </span>
          </button>

          <div className="mt-10 flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-50 border border-slate-100 px-4 py-2 rounded-full">
            <span
              className={`h-2 w-2 rounded-full ${
                isAlreadyPunchedIn
                  ? "bg-emerald-500"
                  : "bg-amber-400 animate-ping"
              }`}
            />
            <span>
              {isAlreadyPunchedIn
                ? "Status: Already Punched In"
                : "Status: Awaiting Punch In"}
            </span>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 text-center py-4 text-xs text-slate-400 border-t border-slate-100">
        &copy; {new Date().getFullYear()} Ecurve Private Limited. All rights
        reserved.
      </footer>
    </div>
  );
};

export default PunchIn;
