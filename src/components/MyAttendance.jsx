import { useCallback, useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import api from "../service/Interceptor/axios";
import { MonthlyHrmsSummary } from "./HrmsSummary";

const thisMonth = () =>
  new Date()
    .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
    .slice(0, 7);

// The signed-in person's own full days, short leaves, half days and pay.
const MyAttendance = () => {
  const [period, setPeriod] = useState(thisMonth);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const [year, month] = period.split("-").map(Number);
    return api
      .get("/hrms/monthly-report", {
        params: { month: month - 1, year },
        timeout: 60000,
      })
      .then((response) => {
        setReport(response.data.data);
        setError("");
      })
      .catch(() => {
        setReport(null);
        setError("Could not load your attendance.");
      });
  }, [period]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <CalendarDays className="h-5 w-5 text-sky-600" />
          Your Attendance & Salary
        </h2>
        <input
          type="month"
          value={period}
          onChange={(event) =>
            event.target.value && setPeriod(event.target.value)
          }
          aria-label="Select month"
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700"
        />
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
      {report && <MonthlyHrmsSummary report={report} />}
    </section>
  );
};

export default MyAttendance;
