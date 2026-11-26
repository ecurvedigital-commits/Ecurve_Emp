import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import { loginLeadGenerator } from "../service/api/leadGenerator";
import logo from "../assets/logo.png";

const LeadGeneratorLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setLoading(true);

    try {
      const response = await loginLeadGenerator({ email, password });
      const data =
        response?.data && typeof response.data === "object"
          ? {
              ...response,
              ...response.data,
              ...(response.data.data || {}),
            }
          : response;
      const leadGenerator =
        data?.user || data?.leadGenerator || data?.lead || {};
      const token = data?.token || data?.jwt || data?.accessToken;
      const role = String(data?.role || leadGenerator?.role || "")
        .toLowerCase()
        .replace(/-/g, "_");

      if (
        data?.success === false ||
        !token ||
        (role && role !== "lead_generator")
      ) {
        setErrorMessage(data?.message || "Lead Generator login failed.");
        return;
      }

      localStorage.setItem("token", token);
      localStorage.setItem("accountType", "lead_generator");
      localStorage.setItem(
        "leadGenerator",
        JSON.stringify({ ...leadGenerator, role: "lead_generator" }),
      );
      navigate("/lead-generator-dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to sign in. Check your credentials and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-slate-50 p-4">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,0.08)] sm:p-10">
        <div className="mb-7 flex flex-col items-center text-center">
          <img
            src={logo}
            alt="Ecurve Logo"
            className="mb-4 h-16 object-contain"
          />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">
            Lead Generator workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Sign in
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Upload lead updates and track your monthly activity
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="lead-generator-email"
              className="text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Work email
            </label>
            <div className="relative flex items-center">
              <Mail className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-400" />
              <input
                id="lead-generator-email"
                type="email"
                required
                autoComplete="username"
                placeholder="name@ecurve.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="lead-generator-password"
              className="text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <Lock className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-400" />
              <input
                id="lead-generator-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-11 text-sm text-slate-900 outline-none transition focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 text-slate-400 transition-colors hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>
              {loading ? "Signing in..." : "Open lead generator dashboard"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-slate-500">
          Employee?{" "}
          <Link
            to="/login"
            className="font-semibold text-violet-700 hover:text-violet-800"
          >
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LeadGeneratorLogin;
