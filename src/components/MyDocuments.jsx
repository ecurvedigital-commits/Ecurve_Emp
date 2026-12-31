import { useCallback, useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import api from "../service/Interceptor/axios";
import { downloadPdf } from "../service/download";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const Row = ({ title, note, onDownload }) => (
  <li className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3">
    <div className="min-w-0">
      <p className="truncate text-sm font-bold text-slate-900">{title}</p>
      <p className="text-[11px] text-slate-500">{note}</p>
    </div>
    <button
      type="button"
      onClick={onDownload}
      className="flex shrink-0 items-center gap-2 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700"
    >
      <Download className="h-3.5 w-3.5" />
      Download
    </button>
  </li>
);

// The signed-in person's salary slips and offer letter.
const MyDocuments = () => {
  const [slips, setSlips] = useState([]);
  const [offers, setOffers] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      Promise.all([
        api.get("/salary-slips/mine", { timeout: 60000 }),
        api.get("/offer-letters/mine", { timeout: 60000 }),
      ])
        .then(([slipResponse, offerResponse]) => {
          setSlips(slipResponse.data.slips || []);
          setOffers(offerResponse.data.offers || []);
          setError("");
        })
        .catch(() => setError("Could not load your documents.")),
    [],
  );

  useEffect(() => {
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, [load]);

  const download = (url, filename) => {
    setError("");
    downloadPdf(url, filename).catch((failure) => setError(failure.message));
  };

  return (
    <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
        <FileText className="h-5 w-5 text-sky-600" />
        Your Salary Slips
      </h2>
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
      {slips.length === 0 && offers.length === 0 ? (
        <p className="py-3 text-center text-xs text-slate-500">
          No salary slip has been sent to you yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {slips.map((slip) => (
            <Row
              key={slip._id}
              title={`Salary slip - ${slip.month} ${slip.year}`}
              note={`Net pay ${money(slip.netPay)}`}
              onDownload={() =>
                download(
                  `/salary-slips/${slip._id}/pdf`,
                  `salary-slip-${slip.month}-${slip.year}.pdf`,
                )
              }
            />
          ))}
          {offers.map((offer) => (
            <Row
              key={offer._id}
              title={`Offer letter - ${offer.designation}`}
              note={offer.reference}
              onDownload={() =>
                download(`/offer-letters/${offer._id}/pdf`, "offer-letter.pdf")
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
};

export default MyDocuments;
