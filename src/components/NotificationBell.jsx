import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { getMyNotifications, markMyNotificationRead } from "../service/api/clientPromise";

const timeAgo = (value) => {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(value)) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.round(minutes / 60)}h ago`;
};

/**
 * Checks for new notifications every 30 seconds and pops up the new ones.
 * With toastOnly it renders just the popup, for screens that already have a bell.
 */
const NotificationBell = ({ toastOnly = false }) => {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const announced = useRef(new Set());

  const load = useCallback(async () => {
    try {
      const response = await getMyNotifications();
      const rows = response?.notifications || [];
      setItems(rows);
      const fresh = rows.filter((row) => !row.readAt && !announced.current.has(row._id));
      if (fresh.length === 0) return;
      fresh.forEach((row) => announced.current.add(row._id));
      setToast(fresh[0]);
      if (window.Notification?.permission === "granted") {
        new window.Notification(fresh[0].title, { body: fresh[0].message, tag: fresh[0]._id });
      }
    } catch {
      // Try again on the next tick.
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(load);
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const markRead = async (row) => {
    if (row.readAt) return;
    setItems((current) =>
      current.map((item) =>
        item._id === row._id ? { ...item, readAt: new Date().toISOString() } : item,
      ),
    );
    await markMyNotificationRead(row._id).catch(load);
  };

  const toggle = () => {
    // Browsers only allow this request from a click.
    if (window.Notification?.permission === "default") window.Notification.requestPermission();
    setOpen((value) => !value);
  };

  const unread = items.filter((row) => !row.readAt).length;

  return (
    <>
      {!toastOnly && (
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={toggle}
            aria-label={`Notifications, ${unread} unread`}
            aria-expanded={open}
            className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"
          >
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute -right-1.5 -top-1.5 min-w-4 rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
          {open && (
            <div className="fixed inset-x-3 top-16 z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-80">
              <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-900">
                Notifications
              </p>
              {items.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-500">No notifications yet.</p>
              ) : (
                items.map((row) => (
                  <button
                    key={row._id}
                    type="button"
                    onClick={() => markRead(row)}
                    className={`block w-full border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50 ${
                      row.readAt ? "" : "bg-sky-50/70"
                    }`}
                  >
                    <span className="block text-xs font-bold text-slate-800">{row.title}</span>
                    <span className="mt-0.5 block text-xs text-slate-600">{row.message}</span>
                    <span className="mt-1 block text-[10px] text-slate-400">
                      {timeAgo(row.createdAt)}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
            <Bell className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900">{toast.title}</p>
            <p className="text-xs text-slate-600">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              markRead(toast);
              setToast(null);
            }}
            aria-label="Dismiss"
            className="self-start rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
};

export default NotificationBell;
