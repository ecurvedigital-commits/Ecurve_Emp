import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Loader2,
  Target,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { useLocation } from "react-router-dom";
import api from "../service/Interceptor/axios";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const barColor = (pct) =>
  pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-rose-500";

const Avatar = ({ person, size = "h-9 w-9" }) =>
  person?.profilePhoto ? (
    <img
      src={person.profilePhoto}
      alt={person.name}
      className={`${size} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-black text-slate-600`}
    >
      {(person?.name || "?").charAt(0).toUpperCase()}
    </div>
  );

const BscPanel = ({ onClose }) => {
  const now = new Date();
  const [period, setPeriod] = useState({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/bsc/overview", { params: period });
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load the scorecard");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    load();
  }, [load]);

  const shift = (delta) =>
    setPeriod(({ month, year }) => {
      const d = new Date(year, month - 1 + delta, 1);
      return { month: d.getMonth() + 1, year: d.getFullYear() };
    });

  const eom = data?.employeeOfTheMonth;
  const leader = data?.leader;
  const me = data?.me;
  const myId = (() => {
    try {
      const t = localStorage.getItem("token") || localStorage.getItem("admin_token");
      const payload = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return String(JSON.parse(atob(payload)).userId);
    } catch {
      return "";
    }
  })();

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Target size={20} className="text-indigo-600" />
            <h2 className="text-base font-black text-slate-900">BSC Scorecard</h2>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => shift(-1)} className="rounded-lg p-1.5 hover:bg-slate-100" aria-label="Previous month">
              <ChevronLeft size={18} />
            </button>
            <span className="min-w-32 text-center text-sm font-bold text-slate-700">
              {MONTHS[period.month - 1]} {period.year}
            </span>
            <button onClick={() => shift(1)} className="rounded-lg p-1.5 hover:bg-slate-100" aria-label="Next month">
              <ChevronRight size={18} />
            </button>
            <button onClick={onClose} className="ml-2 rounded-lg p-1.5 hover:bg-slate-100" aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {loading && (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-indigo-600" />
            </div>
          )}
          {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

          {!loading && data && (
            <>
              {/* Employee of the Month / race banner */}
              {eom ? (
                <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 p-4 text-white shadow">
                  <Trophy size={34} className="shrink-0" />
                  <Avatar person={eom.employee} size="h-14 w-14" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-widest opacity-90">
                      Employee of the Month
                    </p>
                    <p className="truncate text-xl font-black">{eom.employee.name}</p>
                    <p className="text-xs opacity-90">
                      {eom.total != null ? `Score ${eom.total}/100` : eom.employee.designation}
                      {eom.note ? ` • ${eom.note}` : ""}
                    </p>
                  </div>
                </div>
              ) : leader ? (
                <div className="flex items-center gap-4 rounded-2xl bg-indigo-50 p-4">
                  <Crown size={28} className="shrink-0 text-indigo-600" />
                  <Avatar person={leader.employee} size="h-12 w-12" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
                      Race for Employee of the Month
                    </p>
                    <p className="truncate text-base font-black text-slate-900">
                      {leader.employee.name} is leading
                    </p>
                    <p className="text-xs text-slate-500">Score {leader.total}/100</p>
                  </div>
                </div>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No scorecards have been added for this month yet.
                </p>
              )}

              {/* My scorecard */}
              {me && (
                <section className="rounded-2xl border border-slate-100 p-4">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">My Score</p>
                      <p className="text-3xl font-black text-slate-900">
                        {me.total}
                        <span className="text-base font-bold text-slate-400"> / 100</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Rank</p>
                      <p className="text-3xl font-black text-indigo-600">
                        #{me.rank}
                        <span className="text-base font-bold text-slate-400"> / {me.totalParticipants}</span>
                      </p>
                    </div>
                  </div>

                  <p className="mt-2 text-sm text-slate-600">
                    {me.isLeader
                      ? "You are in the lead right now! Keep it up."
                      : `You are ${me.gapToLeader} points behind the leader${
                          me.gapToNext ? ` (${me.gapToNext} behind the next rank)` : ""
                        }.`}
                  </p>

                  <div className="mt-4 space-y-2.5">
                    {me.metrics.map((m) => (
                      <div key={m.key}>
                        <div className="flex justify-between text-xs font-semibold text-slate-600">
                          <span>{m.label}</span>
                          <span>
                            {m.earned} / {m.weight}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${barColor(m.achievement)}`}
                            style={{ width: `${m.achievement}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {me.improvements.length > 0 && (
                    <div className={`mt-4 rounded-xl p-3 ${me.lowScore ? "bg-rose-50" : "bg-amber-50"}`}>
                      <p className="flex items-center gap-1.5 text-sm font-black text-slate-800">
                        <TrendingUp size={16} />
                        {me.lowScore ? "Your score is low – improve here" : "Improve these to move aheadge"}
                      </p>
                      <ul className="mt-2 space-y-2">
                        {me.improvements.map((i) => (
                          <li key={i.key} className="text-xs text-slate-700">
                            <span className="font-bold">
                              {i.label} (+{i.lost} points available):
                            </span>{" "}
                            {i.tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {me.remarks && (
                    <p className="mt-3 text-xs italic text-slate-500">Remark: {me.remarks}</p>
                  )}
                </section>
              )}

              {/* Leaderboard */}
              {data.leaderboard.length > 0 && (
                <section>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                    Leaderboard
                  </p>
                  <div className="space-y-1.5">
                    {data.leaderboard.map((row) => {
                      const isMe = String(row.employee._id) === myId;
                      const isWinner =
                        eom && String(eom.employee._id) === String(row.employee._id);
                      return (
                        <div
                          key={row.employee._id}
                          className={`flex items-center gap-3 rounded-xl px-3 py-2 ${
                            isMe ? "bg-indigo-50 ring-1 ring-indigo-200" : "bg-slate-50"
                          }`}
                        >
                          <span className="w-6 text-center text-sm font-black text-slate-500">
                            {row.rank}
                          </span>
                          <Avatar person={row.employee} size="h-8 w-8" />
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
                            {row.employee.name}
                            {isMe && <span className="ml-1 text-xs text-indigo-600">(you)</span>}
                          </span>
                          {isWinner && <Trophy size={16} className="text-amber-500" />}
                          <span className="text-sm font-black text-slate-900">{row.total}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {data.recentAwards.length > 0 && (
                <section>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                    Previous Employees of the Month
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {data.recentAwards.map((a) => (
                      <span
                        key={`${a.year}-${a.month}`}
                        className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"
                      >
                        🏆 {MONTHS[a.month - 1].slice(0, 3)} {a.year}: {a.employee.name}
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// Floating badge shown on every panel; opens the scorecard.
const BscWidget = () => {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let alive = true;
    api
      .get("/bsc/overview")
      .then((res) => alive && setSummary(res.data))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open]);

  const eom = summary?.employeeOfTheMonth;
  const label = eom
    ? `Employee of the Month: ${eom.employee.name}`
    : summary?.leader
      ? `Race leader: ${summary.leader.employee.name}`
      : "BSC Scorecard";

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-[80] flex max-w-[260px] items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-black text-white shadow-lg transition hover:scale-105"
      >
        <Trophy size={16} className="shrink-0" />
        <span className="truncate">{label}</span>
      </button>
      {open && <BscPanel onClose={() => setOpen(false)} />}
    </>
  );
};

// Re-reads the token on every navigation, so it follows login and logout.
const BscLauncher = ({ tokenKey = "token" }) => {
  useLocation();
  const token = localStorage.getItem(tokenKey);
  return token ? <BscWidget key={token} /> : null;
};

export default BscLauncher;
