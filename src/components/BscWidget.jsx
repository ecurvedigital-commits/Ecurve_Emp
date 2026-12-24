import { useCallback, useEffect, useRef, useState } from "react";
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

const getMyId = () => {
  try {
    const t = localStorage.getItem("token") || localStorage.getItem("admin_token");
    const payload = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return String(JSON.parse(atob(payload)).userId);
  } catch {
    return "";
  }
};

const COLORS = ["#fbbf24", "#f59e0b", "#fde68a", "#f472b6", "#60a5fa", "#34d399", "#a78bfa", "#ffffff"];

const drawStar = (ctx, x, y, r, rotation) => {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = rotation + (Math.PI / 5) * i - Math.PI / 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
};

// Full-screen fireworks and falling stars behind the winner card.
const Celebration = ({ eom, period, isMe, onClose }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const sparks = [];
    const stars = [];
    const burst = (x, y) => {
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const count = 70 + Math.floor(Math.random() * 40);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count;
        const speed = 2 + Math.random() * 6;
        sparks.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          decay: 0.008 + Math.random() * 0.01,
          size: 2 + Math.random() * 4,
          rot: Math.random() * 6,
          color,
        });
      }
    };
    const spawnStar = () =>
      stars.push({
        x: Math.random() * w,
        y: -20,
        vy: 1.5 + Math.random() * 3.5,
        vx: (Math.random() - 0.5) * 1.5,
        size: 6 + Math.random() * 14,
        rot: Math.random() * 6,
        spin: (Math.random() - 0.5) * 0.12,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * 6,
      });

    for (let i = 0; i < 4; i++) {
      setTimeout(() => burst(w * (0.2 + Math.random() * 0.6), h * (0.15 + Math.random() * 0.4)), i * 250);
    }

    let frame = 0;
    let raf;
    const tick = () => {
      frame++;
      ctx.fillStyle = "rgba(10, 8, 30, 0.25)";
      ctx.fillRect(0, 0, w, h);

      if (frame % 35 === 0) {
        burst(w * (0.1 + Math.random() * 0.8), h * (0.1 + Math.random() * 0.5));
      }
      if (frame % 4 === 0) spawnStar();

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.06;
        p.vx *= 0.99;
        p.life -= p.decay;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        drawStar(ctx, p.x, p.y, p.size, (p.rot += 0.1));
      }
      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        st.x += st.vx;
        st.y += st.vy;
        st.rot += st.spin;
        st.phase += 0.15;
        if (st.y > h + 30) { stars.splice(i, 1); continue; }
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(st.phase);
        ctx.fillStyle = st.color;
        ctx.shadowColor = st.color;
        ctx.shadowBlur = 12;
        drawStar(ctx, st.x, st.y, st.size, st.rot);
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    ctx.fillStyle = "#0a081e";
    ctx.fillRect(0, 0, w, h);
    raf = requestAnimationFrame(tick);
    const timer = setTimeout(onClose, 15000);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[200]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="bsc-pop relative w-full max-w-md rounded-3xl border border-amber-300/40 bg-white/10 p-8 text-center text-white shadow-2xl backdrop-blur-md">
          <div className="text-6xl">🏆</div>
          <p className="mt-3 text-xs font-black uppercase tracking-[0.3em] text-amber-300">
            ⭐ Employee of the Month ⭐
          </p>
          <p className="mt-1 text-sm font-semibold text-amber-100">
            {MONTHS[period.month - 1]} {period.year}
          </p>
          {eom.employee.profilePhoto ? (
            <img
              src={eom.employee.profilePhoto}
              alt={eom.employee.name}
              className="mx-auto mt-5 h-28 w-28 rounded-full border-4 border-amber-300 object-cover shadow-lg"
            />
          ) : (
            <div className="mx-auto mt-5 flex h-28 w-28 items-center justify-center rounded-full border-4 border-amber-300 bg-amber-500/30 text-5xl font-black">
              {eom.employee.name.charAt(0).toUpperCase()}
            </div>
          )}
          <h2 className="mt-4 text-4xl font-black text-amber-300 drop-shadow">
            {eom.employee.name}
          </h2>
          {eom.employee.designation && (
            <p className="text-sm text-amber-100">{eom.employee.designation}</p>
          )}
          <p className="mt-4 text-base font-bold">
            {isMe ? "Congratulations! You are the star of the month! 🎉" : "Congratulations! 🎉"}
          </p>
          <button
            onClick={onClose}
            className="mt-6 rounded-full bg-amber-400 px-8 py-2.5 text-sm font-black text-slate-900 transition hover:bg-amber-300"
          >
            Continue
          </button>
        </div>
      </div>
      <style>{`@keyframes bsc-pop{0%{transform:scale(.3);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}.bsc-pop{animation:bsc-pop .8s cubic-bezier(.2,.9,.3,1.2) both}`}</style>
    </div>
  );
};

const BscPanel = ({ onClose }) => {
  const now = new Date();
  const [period, setPeriod] = useState({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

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

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("photo", file);
      await api.put("/bsc/my-photo", form, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not upload the photo");
    } finally {
      setUploading(false);
    }
  };

  const shift = (delta) =>
    setPeriod(({ month, year }) => {
      const d = new Date(year, month - 1 + delta, 1);
      return { month: d.getMonth() + 1, year: d.getFullYear() };
    });

  const eom = data?.employeeOfTheMonth;
  const leader = data?.leader;
  const me = data?.me;
  const myId = getMyId();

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
              {/* Own profile photo – shown to everyone in the leaderboard and winner banner */}
              {data.myProfile && (
                <div className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
                  <Avatar person={data.myProfile} size="h-14 w-14" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-black text-slate-900">{data.myProfile.name}</p>
                    <p className="text-xs text-slate-500">This photo is visible to everyone.</p>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={uploadPhoto}
                  />
                  <button
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
                  >
                    {uploading && <Loader2 size={14} className="animate-spin" />}
                    {data.myProfile.profilePhoto ? "Change photo" : "Upload photo"}
                  </button>
                </div>
              )}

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
  const [celebrate, setCelebrate] = useState(false);
  const closeCelebration = useCallback(() => setCelebrate(false), []);

  useEffect(() => {
    let alive = true;
    api
      .get("/bsc/overview")
      .then((res) => {
        if (!alive) return;
        setSummary(res.data);
        const win = res.data.employeeOfTheMonth;
        if (win) {
          // Blast once per login session for each winner/month.
          const key = `bsc-celebrated-${res.data.period.year}-${res.data.period.month}-${win.employee._id}`;
          if (!sessionStorage.getItem(key)) {
            sessionStorage.setItem(key, "1");
            setCelebrate(true);
          }
        }
      })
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
      {celebrate && eom && (
        <Celebration
          eom={eom}
          period={summary.period}
          isMe={String(eom.employee._id) === getMyId()}
          onClose={closeCelebration}
        />
      )}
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
