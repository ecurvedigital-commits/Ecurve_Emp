import axios from "axios";
import { retryAfterWorkForm } from "../workGate";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "https://ecurve-erp-backend.onrender.com/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      const accountType = localStorage.getItem("accountType") || "employee";
      localStorage.removeItem("token");
      localStorage.removeItem("punchInTime");
      localStorage.removeItem("punchInTimestamp");
      const loginPath =
        accountType === "trainer"
          ? "trainer-login"
          : accountType === "content_creator"
            ? "content-creator-login"
            : accountType === "marketing_employee"
              ? "marketing-login"
              : accountType === "meeting_coordinator"
                ? "meeting-coordinator-login"
                : accountType === "lead_generator"
                  ? "lead-generator-login"
                  : "login";
      const basePath = import.meta.env.BASE_URL.replace(/\/+$/, "");
      window.location.href = `${basePath}/${loginPath}`;
    }
    return retryAfterWorkForm(api, error);
  },
);

export default api;
