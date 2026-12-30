import { useEffect, useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import api from "../service/Interceptor/axios";

const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const DailyWorkReportCard = () => {
  const [date, setDate] = useState(today);
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/daily-work/report", { params: { date }, timeout: 60000 })
      .then(({ data }) => {
        if (!active) return;
        setEmployees(data.employees || []);
        setError("");
      })
      .catch(() => active && setError("Could not load the report."));
    return () => {
      active = false;
    };
  }, [date]);

  const download = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/daily-work/report/pdf", {
        params: { date, ...(employeeId ? { employeeId } : {}) },
        responseType: "blob",
        timeout: 180000,
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `daily-work-report-${date}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("Could not download the PDF.");
    } finally {
      setLoading(false);
    }
  };

  const withWork = employees.filter((employee) => employee.entries.length);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-slate-900">Daily Work Report</h2>
      <p className="mt-1 text-xs text-slate-500">
        {withWork.length} employee(s) added a task on this date.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          type="date"
          value={date}
          max={today()}
          onChange={(event) => {
            setDate(event.target.value || today());
            setEmployeeId("");
          }}
          aria-label="Report date"
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
        />
        <select
          value={employeeId}
          onChange={(event) => setEmployeeId(event.target.value)}
          aria-label="Report employee"
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="">All employees</option>
          {employees.map((employee) => (
            <option key={employee.userId} value={employee.userId}>
              {employee.name} ({employee.entries.length} task)
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={download}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileDown className="h-4 w-4" />
          )}
          Download PDF
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </section>
  );
};

export default DailyWorkReportCard;
