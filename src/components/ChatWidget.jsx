import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Loader2,
  MessageCircle,
  Search,
  Send,
  Users,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { io } from "socket.io-client";
import api from "../service/Interceptor/axios";
import ChatGroupForm from "./ChatGroupForm";

const ROLE_LABELS = {
  admin: "Admin",
  hr: "HR",
  trainer: "Trainer",
  employee: "Employee",
  content_creator: "Content Creator",
  marketing_employee: "Marketing",
  meeting_coordinator: "Meeting Coordinator",
  lead_generator: "Lead Generator",
};

const readToken = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { userId, role } = JSON.parse(atob(payload));
    return { me: String(userId), role };
  } catch {
    return { me: "", role: "" };
  }
};

let audioContext;
// Browsers only allow sound after the user has clicked or typed on the page.
const unlockSound = () => {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audioContext ||= new Context();
  if (audioContext.state === "suspended") audioContext.resume();
};

// A short two-note "ting", generated so no audio file is needed.
const playTune = () => {
  if (audioContext?.state !== "running") return;
  [880, 1320].forEach((frequency, index) => {
    const start = audioContext.currentTime + index * 0.15;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.25, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.25);
  });
};

const askNotificationPermission = () => {
  if (window.Notification?.permission === "default") {
    window.Notification.requestPermission();
  }
};

// Desktop notification, for when the ERP tab is not in front.
const showDesktopNotification = (title, body, onClick) => {
  if (!document.hidden || window.Notification?.permission !== "granted") return;
  try {
    const notification = new window.Notification(title, { body });
    notification.onclick = () => {
      window.focus();
      notification.close();
      onClick();
    };
  } catch {
    // Some mobile browsers do not allow this; the tune and popup still work.
  }
};

const formatTime = (value) => {
  const date = new Date(value);
  const sameDay = date.toDateString() === new Date().toDateString();
  return date.toLocaleString("en-IN", {
    ...(!sameDay && { day: "2-digit", month: "short" }),
    hour: "2-digit",
    minute: "2-digit",
  });
};

const addMessage = (list, message) =>
  list.some((item) => item._id === message._id) ? list : [...list, message];

const Avatar = ({ name, isGroup }) => (
  <span
    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white ${isGroup ? "bg-violet-600" : "bg-sky-600"}`}
  >
    {isGroup ? <Users className="h-5 w-5" /> : name?.charAt(0).toUpperCase()}
  </span>
);

const ChatWidget = ({ token }) => {
  const { me, role } = readToken(token);
  const canManageGroups = ["admin", "trainer"].includes(role);
  // null: closed, "new": creating, otherwise the id of the group being edited.
  const [groupForm, setGroupForm] = useState(null);
  const [open, setOpen] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [activeId, setActiveId] = useState("");
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [muted, setMuted] = useState(
    () => localStorage.getItem("chatMuted") === "1",
  );
  // The socket listener is set up once, so it reads current values from refs.
  const viewRef = useRef({ open: false, activeId: "", muted: false });
  const endRef = useRef(null);
  const contactsRef = useRef([]);
  const openChatRef = useRef(null);

  useEffect(() => {
    viewRef.current = { open, activeId, muted };
  }, [open, activeId, muted]);

  const loadContacts = useCallback(async () => {
    try {
      const response = await api.get("/chat/contacts");
      // People and groups share one list; `url` is where their messages live.
      setContacts([
        ...(response.data?.groups || []).map((group) => ({
          ...group,
          url: `/chat/groups/${group._id}/messages`,
        })),
        ...(response.data?.data || []).map((person) => ({
          ...person,
          url: `/chat/messages/${person._id}`,
        })),
      ]);
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.status === 404
          ? "Chat is not available on the server yet."
          : "Unable to load chats.",
      );
    }
  }, []);

  const urlFor = useCallback(
    (id) =>
      contactsRef.current.find((c) => c._id === id)?.url ||
      `/chat/messages/${id}`,
    [],
  );

  useEffect(() => {
    window.addEventListener("pointerdown", unlockSound);
    window.addEventListener("keydown", unlockSound);
    return () => {
      window.removeEventListener("pointerdown", unlockSound);
      window.removeEventListener("keydown", unlockSound);
    };
  }, []);

  useEffect(() => {
    const origin = new URL(api.defaults.baseURL, window.location.origin).origin;
    const socket = io(origin, { auth: { token } });

    // Also runs after a reconnect, to pick up messages missed while offline.
    socket.on("connect", async () => {
      await loadContacts();
      const { open: isOpen, activeId: current } = viewRef.current;
      if (isOpen && current) {
        api
          .get(urlFor(current))
          .then((response) => setMessages(response.data?.data || []))
          .catch(() => {});
      }
    });

    socket.on("chat:group", () => loadContacts());

    socket.on("chat:message", (message) => {
      const incoming = message.from !== me;
      // The conversation this belongs to: the group, or the other person.
      const other = message.group || (incoming ? message.from : message.to);
      const view = viewRef.current;
      const viewing =
        view.open && view.activeId === other && !document.hidden;

      if (view.activeId === other) {
        setMessages((list) => addMessage(list, message));
      }
      setContacts((list) =>
        list.map((contact) =>
          contact._id === other
            ? {
                ...contact,
                lastText: message.text,
                lastAt: message.createdAt,
                unread:
                  incoming && !viewing ? contact.unread + 1 : contact.unread,
              }
            : contact,
        ),
      );
      if (!incoming) return;

      // Already reading this chat: no tune and no popup.
      if (viewing) {
        api.post(`${urlFor(other)}/read`).catch(() => {});
        return;
      }
      if (!view.muted) playTune();
      const text = message.group
        ? `${message.fromName}: ${message.text}`
        : message.text;
      setToast({ from: other, text });
      showDesktopNotification(
        contactsRef.current.find((c) => c._id === other)?.name ||
          "New message",
        text,
        () => openChatRef.current?.(other),
      );
    });

    return () => socket.disconnect();
  }, [token, me, loadContacts, urlFor]);

  // Messages that arrived while the tab was hidden are read on return.
  useEffect(() => {
    const handleVisible = () => {
      const { open: isOpen, activeId: current } = viewRef.current;
      if (document.hidden || !isOpen || !current) return;
      api.post(`${urlFor(current)}/read`).catch(() => {});
      setContacts((list) =>
        list.map((contact) =>
          contact._id === current ? { ...contact, unread: 0 } : contact,
        ),
      );
    };
    document.addEventListener("visibilitychange", handleVisible);
    return () =>
      document.removeEventListener("visibilitychange", handleVisible);
  }, [urlFor]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    endRef.current?.scrollIntoView();
  }, [messages, open]);

  const openChat = async (id) => {
    setOpen(true);
    setGroupForm(null);
    setToast(null);
    setActiveId(id);
    setMessages([]);
    setDraft("");
    setError("");
    setLoadingMessages(true);
    try {
      const response = await api.get(urlFor(id));
      if (viewRef.current.activeId !== id) return;
      setMessages(response.data?.data || []);
      setContacts((list) =>
        list.map((contact) =>
          contact._id === id ? { ...contact, unread: 0 } : contact,
        ),
      );
    } catch {
      setError("Unable to load messages.");
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSend = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError("");
    try {
      const response = await api.post(urlFor(activeId), { text });
      setDraft("");
      setMessages((list) => addMessage(list, response.data.data));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Message was not sent.",
      );
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    contactsRef.current = contacts;
    openChatRef.current = openChat;
  });

  const toggleMute = () => {
    localStorage.setItem("chatMuted", muted ? "0" : "1");
    setMuted(!muted);
  };

  const active = contacts.find((contact) => contact._id === activeId);
  const editingGroup = contacts.find((contact) => contact._id === groupForm);
  const people = contacts
    .filter((contact) => !contact.isGroup)
    .sort((a, b) => a.name.localeCompare(b.name));
  const unreadTotal = contacts.reduce((sum, c) => sum + c.unread, 0);
  const query = search.trim().toLowerCase();
  const visible = contacts
    .filter((contact) =>
      `${contact.name} ${contact.email || "group"} ${ROLE_LABELS[contact.role] || ""}`
        .toLowerCase()
        .includes(query),
    )
    .sort(
      (a, b) =>
        new Date(b.lastAt || 0) - new Date(a.lastAt || 0) ||
        a.name.localeCompare(b.name),
    );

  return (
    <div className="fixed bottom-4 right-4 z-[90] flex flex-col items-end gap-3">
      {toast && (
        <button
          type="button"
          onClick={() => openChat(toast.from)}
          className="w-72 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xl"
        >
          <span className="block text-sm font-bold text-slate-900">
            {contacts.find((c) => c._id === toast.from)?.name || "New message"}
          </span>
          <span className="block truncate text-xs text-slate-600">
            {toast.text}
          </span>
        </button>
      )}

      {open && (
        <section
          aria-label="Chat"
          className="flex h-[32rem] max-h-[75vh] w-[22rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        >
          <header className="flex items-center gap-2 bg-slate-900 px-4 py-3 text-white">
            {(active || groupForm) && (
              <button
                type="button"
                onClick={() => {
                  if (groupForm) setGroupForm(null);
                  else setActiveId("");
                }}
                aria-label="Back to all chats"
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">
                {groupForm
                  ? editingGroup
                    ? "Edit group"
                    : "New group"
                  : active?.name || "ERP Chat"}
              </p>
              {active && !groupForm && (
                <p
                  className="truncate text-[11px] text-slate-300"
                  title={active.members?.map((m) => m.name).join(", ")}
                >
                  {active.isGroup
                    ? active.members.map((m) => m.name).join(", ")
                    : `${ROLE_LABELS[active.role]} · ${active.email}`}
                </p>
              )}
            </div>
            {canManageGroups && !groupForm && (!active || active.isGroup) && (
              <button
                type="button"
                onClick={() => setGroupForm(active?._id || "new")}
                aria-label={active ? "Edit group members" : "Create new group"}
                title={active ? "Edit group members" : "Create new group"}
                className="rounded-lg p-1.5 hover:bg-white/10"
              >
                <UserPlus className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Turn sound on" : "Turn sound off"}
              className="rounded-lg p-1.5 hover:bg-white/10"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded-lg p-1.5 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          {error && (
            <p role="alert" className="bg-rose-50 px-4 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          {groupForm ? (
            <ChatGroupForm
              key={groupForm}
              people={people}
              group={editingGroup}
              me={me}
              onCancel={() => setGroupForm(null)}
              onDone={async () => {
                await loadContacts();
                setGroupForm(null);
              }}
            />
          ) : active ? (
            <>
              <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-3">
                {loadingMessages ? (
                  <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin text-sky-600" />
                ) : messages.length === 0 ? (
                  <p className="mt-8 text-center text-xs text-slate-400">
                    No messages yet. Say hello.
                  </p>
                ) : (
                  messages.map((message) => {
                    const mine = message.from === me;
                    return (
                      <div
                        key={message._id}
                        className={`flex ${mine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-3 py-2 ${
                            mine
                              ? "bg-sky-600 text-white"
                              : "border border-slate-200 bg-white text-slate-800"
                          }`}
                        >
                          {message.group && !mine && (
                            <p className="text-[11px] font-bold text-violet-700">
                              {message.fromName}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap break-words text-sm">
                            {message.text}
                          </p>
                          <p
                            className={`mt-0.5 text-right text-[10px] ${mine ? "text-sky-100" : "text-slate-400"}`}
                          >
                            {formatTime(message.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>
              <form
                onSubmit={handleSend}
                className="flex gap-2 border-t border-slate-100 p-3"
              >
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  maxLength={2000}
                  autoFocus
                  placeholder="Type your message..."
                  aria-label="Message"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="rounded-xl bg-sky-600 px-3 text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <>
              <label className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email or role"
                  aria-label="Search people"
                  className="w-full text-sm text-slate-800 outline-none"
                />
              </label>
              <ul className="flex-1 overflow-y-auto">
                {visible.map((contact) => (
                  <li key={contact._id}>
                    <button
                      type="button"
                      onClick={() => openChat(contact._id)}
                      className="flex w-full items-center gap-3 border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50"
                    >
                      <Avatar
                        name={contact.name}
                        isGroup={contact.isGroup}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-slate-900">
                          {contact.name}
                        </span>
                        <span className="block truncate text-[11px] text-slate-400">
                          {contact.isGroup
                            ? `Group · ${contact.members.length} members`
                            : contact.email}
                        </span>
                        <span className="block truncate text-xs text-slate-500">
                          {contact.lastText || ROLE_LABELS[contact.role]}
                        </span>
                      </span>
                      {contact.unread > 0 && (
                        <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          {contact.unread}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => {
          askNotificationPermission();
          if (!open && activeId) openChat(activeId);
          else setOpen(!open);
        }}
        aria-label={`${open ? "Close" : "Open"} chat${unreadTotal ? `, ${unreadTotal} unread` : ""}`}
        className="relative grid h-14 w-14 place-items-center rounded-full bg-sky-600 text-white shadow-xl hover:bg-sky-700"
      >
        <MessageCircle className="h-6 w-6" />
        {unreadTotal > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[11px] font-bold">
            {unreadTotal}
          </span>
        )}
      </button>
    </div>
  );
};

export default ChatWidget;
