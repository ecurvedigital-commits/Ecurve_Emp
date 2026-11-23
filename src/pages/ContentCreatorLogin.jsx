import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { loginContentCreator } from "../service/api/contentCreator";
import logo from "../assets/logo.png";

const ContentCreatorLogin = () => {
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
      const response = await loginContentCreator({ email, password });
      if (
        !response?.success ||
        !response?.token ||
        response?.user?.role !== "content_creator"
      ) {
        setErrorMessage(
          response?.message || "Content creator login failed.",
        );
        return;
      }

      localStorage.setItem("token", response.token);
      localStorage.setItem("accountType", "content_creator");
      localStorage.setItem("contentCreator", JSON.stringify(response.user));
      navigate("/content-creator-dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          "Unable to sign in. Check your credentials and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-white p-4">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 shadow-[0_20px_50px_rgba(0,0,0,0.06)] sm:p-10">
        <div className="mb-7 flex flex-col items-center text-center">
          <img
            src={logo}
            alt="Ecurve Logo"
            className="mb-4 h-16 object-contain"
          />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">
            Content creator workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Sign in
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            View your monthly target and submit videos for review
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-600"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="creator-email"
              className="text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Work email
            </label>
            <div className="relative flex items-center">
              <Mail className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-400" />
              <input
                id="creator-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition-all focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                placeholder="creator@example.com"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="creator-password"
              className="text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <Lock className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-400" />
              <input
                id="creator-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-11 text-sm text-slate-900 outline-none transition-all focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                placeholder="Enter your password"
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
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{loading ? "Signing in..." : "Open creator workspace"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-slate-500">
          Employee?{" "}
          <Link
            to="/login"
            className="font-semibold text-violet-600 hover:text-violet-700"
          >
            Sign in here
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-500">
          Trainer?{" "}
          <Link
            to="/trainer-login"
            className="font-semibold text-violet-600 hover:text-violet-700"
          >
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ContentCreatorLogin;
