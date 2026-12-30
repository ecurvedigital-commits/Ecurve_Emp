export const PROJECT_STATUSES = {
  client_pending: {
    label: "Pending from client",
    badge: "bg-amber-500 text-white",
    card: "border-l-amber-500 bg-amber-50/60",
    tile: "from-amber-500 to-orange-500",
  },
  stuck: {
    label: "Stuck",
    badge: "bg-rose-500 text-white",
    card: "border-l-rose-500 bg-rose-50/60",
    tile: "from-rose-500 to-pink-500",
  },
  handover_delayed: {
    label: "Not moving to handover",
    badge: "bg-violet-500 text-white",
    card: "border-l-violet-500 bg-violet-50/60",
    tile: "from-violet-500 to-purple-500",
  },
  in_progress: {
    label: "In progress",
    badge: "bg-sky-500 text-white",
    card: "border-l-sky-500 bg-sky-50/60",
    tile: "from-sky-500 to-blue-500",
  },
  ready_for_handover: {
    label: "Ready for handover",
    badge: "bg-emerald-500 text-white",
    card: "border-l-emerald-500 bg-emerald-50/60",
    tile: "from-emerald-500 to-teal-500",
  },
};

export const formatUpdatedAt = (value) =>
  new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
