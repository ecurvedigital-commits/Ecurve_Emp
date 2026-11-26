import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { loginEmployee } from "../service/api/auth";
import logo from "../assets/logo.png";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successToast, setSuccessToast] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const data = await loginEmployee({ email, password });

      if (data.success && data.token) {
        const account = data.user || data.employee;
        const isContentCreator = account?.role === "content_creator";
        localStorage.setItem("token", data.token);
        localStorage.setItem(
          "accountType",
          isContentCreator ? "content_creator" : "employee",
        );
        if (isContentCreator) {
          localStorage.setItem("contentCreator", JSON.stringify(account));
        } else {
          localStorage.setItem("employee", JSON.stringify(account));
        }
        setSuccessToast(
          data.message ||
            (isContentCreator
              ? "Welcome to Ecurve!"
              : "Login successful!"),
        );

        setTimeout(() => {
          navigate(
            isContentCreator ? "/content-creator-dashboard" : "/dashboard",
          );
        }, 1500);
      } else {
        setErrorMsg(data.message || "Login failed. Please try again.");
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "Invalid credentials. Please check your email and password.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-white flex items-center justify-center p-4 overflow-hidden">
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

      <div className="absolute -top-32 -right-32 w-96 h-96 bg-sky-400/20 rounded-full blur-3xl pointer-events-none animate-pulse duration-1000" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-pink-400/15 rounded-full blur-3xl pointer-events-none animate-pulse duration-700" />
      <div className="absolute top-1/3 left-10 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md bg-white border border-slate-100 rounded-3xl p-8 sm:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src={logo}
            alt="Ecurve Logo"
            className="h-16 object-contain mb-4 hover:scale-105 transition-transform duration-300"
          />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            ERP Workspace
          </h1>
          <p className="text-sm text-slate-500 mt-1.5">
            Enter your credentials to access your account
          </p>
        </div>

        {errorMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 tracking-wide uppercase">
              Work Email
            </label>
            <div className="relative flex items-center">
              <Mail className="absolute left-3.5 h-5 w-5 text-slate-400 pointer-events-none" />
              <input
                type="email"
                required
                placeholder="name@ecurve.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 tracking-wide uppercase">
              Password
            </label>
            <div className="relative flex items-center">
              <Lock className="absolute left-3.5 h-5 w-5 text-slate-400 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs sm:text-sm pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none text-slate-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
              />
              <span>Remember me</span>
            </label>
            <a
              href="#"
              className="font-medium text-sky-600 hover:text-sky-700 transition-colors"
            >
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 bg-gradient-to-r from-sky-500 to-blue-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-sky-500/25 hover:shadow-sky-500/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <span>Proceed to Punch In</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Trainer?{" "}
          <Link
            to="/trainer-login"
            className="font-semibold text-sky-600 hover:text-sky-700"
          >
            Sign in here
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-500">
          Content creator?{" "}
          <Link
            to="/content-creator-login"
            className="font-semibold text-sky-600 hover:text-sky-700"
          >
            Sign in here
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-500">
          Sales &amp; Marketing?{" "}
          <Link
            to="/marketing-login"
            className="font-semibold text-sky-600 hover:text-sky-700"
          >
            Sign in here
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-500">
          Meeting Coordinator?{" "}
          <Link
            to="/meeting-coordinator-login"
            className="font-semibold text-sky-600 hover:text-sky-700"
          >
            Sign in here
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-500">
          Lead Generator?{" "}
          <Link
            to="/lead-generator-login"
            className="font-semibold text-sky-600 hover:text-sky-700"
          >
            Sign in here
          </Link>
        </p>

        <p className="text-center text-xs text-slate-400 mt-8">
          &copy; {new Date().getFullYear()} Ecurve Private Limited. All rights
          reserved.
        </p>
      </div>
    </div>
  );
};

export default Login;
