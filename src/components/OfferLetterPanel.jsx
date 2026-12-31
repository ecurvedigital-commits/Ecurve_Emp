import { useCallback, useEffect, useState } from "react";
import { Download, Eye, Send } from "lucide-react";
import api from "../service/Interceptor/axios";
import { downloadPdf } from "../service/download";

const EMPTY = {
  name: "",
  email: "",
  address: "",
  designation: "",
  department: "",
  employmentType: "Full-time",
  location: "",
  joiningDate: "",
  monthlySalary: "",
  probationMonths: "3",
  noticeDays: "30",
  notes: "",
};
const FIELDS = [
  { key: "name", label: "Candidate name", required: true },
  { key: "email", label: "Candidate email", type: "email", required: true },
  { key: "designation", label: "Designation", required: true },
  { key: "department", label: "Department", required: true },
  { key: "location", label: "Work location", required: true },
  { key: "joiningDate", label: "Joining date", type: "date", required: true },
  { key: "monthlySalary", label: "Monthly salary (₹)", type: "number", min: 1, required: true },
  { key: "probationMonths", label: "Probation (months)", type: "number", min: 0, required: true },
  { key: "noticeDays", label: "Notice period (days)", type: "number", min: 0, required: true },
  { key: "address", label: "Address (optional)" },
];
const inputClass =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-sky-400";

// Admins and trainers write and email offer letters here.
const OfferLetterPanel = () => {
  const [form, setForm] = useState(EMPTY);
  const [offers, setOffers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(
    () =>
      api
        .get("/offer-letters", { timeout: 60000 })
        .then(({ data }) => setOffers(data.offers || []))
        .catch(() => setError("Could not load sent offer letters.")),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const change = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const run = async (request) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request();
    } catch (failure) {
      setError(failure.response?.data?.message || failure.message);
    } finally {
      setBusy(false);
    }
  };

  const preview = (event) => {
    if (!event.currentTarget.form.reportValidity()) return;
    run(() =>
      downloadPdf("/offer-letters/preview", "offer-letter-preview.pdf", form),
    );
  };

  const send = (event) => {
    event.preventDefault();
    if (!window.confirm(`Email this offer letter to ${form.email}?`)) return;
    run(async () => {
      const { data } = await api.post("/offer-letters", form, {
        timeout: 120000,
      });
      setNotice(data.message);
      setForm(EMPTY);
      await load();
    });
  };

  return (
    <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Offer Letters</h2>
        <p className="mt-1 text-xs text-slate-500">
          The letter is emailed as a PDF. If the email belongs to a team member,
          it also appears on their dashboard.
        </p>
      </div>

      <form onSubmit={send} className="grid gap-3 rounded-2xl bg-slate-50 p-3 sm:grid-cols-2">
        {FIELDS.map(({ key, label, ...input }) => (
          <label key={key} className="space-y-1 text-[11px] font-bold text-slate-600">
            {label}
            <input {...input} value={form[key]} onChange={change(key)} className={inputClass} />
          </label>
        ))}
        <label className="space-y-1 text-[11px] font-bold text-slate-600">
          Employment type
          <select value={form.employmentType} onChange={change("employmentType")} className={inputClass}>
            {["Full-time", "Part-time", "Internship", "Contract"].map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-[11px] font-bold text-slate-600 sm:col-span-2">
          Additional notes (optional)
          <textarea rows={2} maxLength={600} value={form.notes} onChange={change("notes")} className={inputClass} />
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button
            type="button"
            onClick={preview}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview PDF
          </button>
          <button
            type="submit"
            disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {busy ? "Please wait..." : "Send offer letter"}
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-xs font-medium text-emerald-700">
          {notice}
        </p>
      )}

      {offers.length > 0 && (
        <ul className="space-y-2">
          {offers.map((offer) => (
            <li key={offer._id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {offer.name} · {offer.designation}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {offer.email} · {offer.emailedAt ? "Emailed" : "Email not sent"}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Download offer letter for ${offer.name}`}
                onClick={() =>
                  downloadPdf(`/offer-letters/${offer._id}/pdf`, "offer-letter.pdf").catch(
                    (failure) => setError(failure.message),
                  )
                }
                className="shrink-0 rounded-xl border border-slate-200 p-2 text-sky-600"
              >
                <Download className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default OfferLetterPanel;
