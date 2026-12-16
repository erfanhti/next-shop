"use client";

import {
  closeTicket,
  getTicketForUser,
  sendTicketMessage,
  updateTicketAdmin,
} from "@/actions/ticketActions";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  History,
  Loader2,
  Lock,
  Save,
  Send,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

interface AdminUser {
  _id: string;
  name: string;
  email: string;
}
interface TicketHistory {
  action: "status_changed" | "priority_changed" | "assigned";
  from?: string | null;
  to?: string | null;
  changedBy: string;
  changedAt?: string;
}
interface TicketThreadProps {
  ticket: {
    _id: string;
    ticketNumber: string;
    subject: string;
    status: string;
    category?: string;
    priority?: string;
    assignedAdminId?: string | null;
    createdAt?: string;
    history?: TicketHistory[];
  };
  messages: Array<{
    _id: string;
    body: string;
    senderRole: "USER" | "ADMIN";
    createdAt?: string;
  }>;
  currentPage?: number;
  totalPages?: number;
  isAdmin?: boolean;
  admins?: AdminUser[];
  userName?: string;
}

const statuses = {
  open: "باز",
  pending: "در انتظار بررسی",
  answered: "پاسخ داده شده",
  closed: "بسته شده",
};
const historyLabels = {
  status_changed: "تغییر وضعیت",
  priority_changed: "تغییر اولویت",
  assigned: "تغییر مسئول",
};

export default function TicketThread({
  ticket,
  messages: initialMessages,
  currentPage = 1,
  totalPages = 1,
  isAdmin = false,
  admins = [],
  userName = "\u06a9\u0627\u0631\u0628\u0631",
}: TicketThreadProps) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [page, setPage] = useState(currentPage);
  const [pages, setPages] = useState(totalPages);
  const [status, setStatus] = useState(ticket.status);
  const [priority, setPriority] = useState(ticket.priority ?? "normal");
  const [assignedAdminId, setAssignedAdminId] = useState(
    ticket.assignedAdminId ?? "",
  );
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const formatDate = (value?: string) => {
    if (!value) return "زمان نامشخص";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "زمان نامشخص"
      : new Intl.DateTimeFormat("fa-IR", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(date);
  };
  const inputClass = "w-full";

  async function sendMessage() {
    setPending(true);
    const result = await sendTicketMessage(ticket._id, body);
    setPending(false);
    if (result.success) toast.success(result.message);
    else toast.error(result.message);
    if (result.success) {
      const optimisticMessage = {
        _id: `optimistic-${Date.now()}`,
        body: body.trim(),
        senderRole: isAdmin ? ("ADMIN" as const) : ("USER" as const),
        createdAt: new Date().toISOString(),
      };
      setMessages((currentMessages) => [...currentMessages, optimisticMessage]);
      setStatus(isAdmin ? "answered" : "open");
      setBody("");
      router.refresh();
    }
  }
  async function close() {
    setPending(true);
    const result = await closeTicket(ticket._id);
    setPending(false);
    if (result.success) toast.success(result.message);
    else toast.error(result.message);
    if (result.success) {
      setStatus("closed");
      router.refresh();
    }
  }
  async function saveAdminChanges() {
    setPending(true);
    const result = await updateTicketAdmin(ticket._id, {
      status: status as "open" | "pending" | "answered" | "closed",
      priority: priority as "low" | "normal" | "high" | "urgent",
      assignedAdminId: assignedAdminId || null,
    });
    setPending(false);
    if (result.success) toast.success(result.message);
    else toast.error(result.message);
    if (result.success) router.refresh();
  }
  async function changePage(nextPage: number) {
    if (nextPage < 1 || nextPage > pages || pending) return;
    setPending(true);
    const data = await getTicketForUser(ticket._id, nextPage);
    setPending(false);
    if (data) {
      setMessages(data.messages);
      setPage(data.currentPage);
      setPages(data.totalPages);
    }
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-md dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-3 text-xs text-gray-400">
              <span className="font-mono">{ticket.ticketNumber}</span>
              <span className="flex items-center gap-1">
                <Clock3 size={12} />
                ارسال: {formatDate(ticket.createdAt)}
              </span>
            </div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">
              {ticket.subject}
            </h1>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-lg bg-sky-100 px-3 py-1 text-xs font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                {statuses[status as keyof typeof statuses] ?? status}
              </span>
              {ticket.category && (
                <span className="rounded-lg bg-gray-100 px-3 py-1 text-xs text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                  {ticket.category}
                </span>
              )}
              <span className="rounded-lg bg-gray-100 px-3 py-1 text-xs text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                اولویت: {priority}
              </span>
            </div>
          </div>
          {status !== "closed" && (
            <button
              onClick={close}
              disabled={pending}
              className="flex items-center gap-2 rounded-xl border border-red-200 p-3 text-sm text-red-500 hover:border-red-300 hover:text-red-600 dark:border-red-400 dark:hover:border-red-500 dark:text-red-400 dark:hover:text-red-500 cursor-pointer transition"
            >
              <Lock size={16} />
              بستن تیکت
            </button>
          )}
        </div>
      </div>
      {isAdmin && (
        <div className="rounded-2xl border border-sky-200 bg-sky-100 p-5 dark:border-sky-800 dark:bg-sky-950">
          <h2 className="mb-4 font-bold text-gray-800 dark:text-gray-200">
            مدیریت تیکت
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-sm text-gray-600 dark:text-gray-300">
              وضعیت
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className={`${inputClass} mt-2`}
              >
                <option value="open">باز</option>
                <option value="pending">در انتظار بررسی</option>
                <option value="answered">پاسخ داده شده</option>
                <option value="closed">بسته شده</option>
              </select>
            </label>
            <label className="text-sm text-gray-600 dark:text-gray-300">
              اولویت
              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                className={`${inputClass} mt-2`}
              >
                <option value="low">کم</option>
                <option value="normal">عادی</option>
                <option value="high">زیاد</option>
                <option value="urgent">فوری</option>
              </select>
            </label>
            <label className="text-sm text-gray-600 dark:text-gray-300">
              مسئول
              <select
                value={assignedAdminId}
                onChange={(event) => setAssignedAdminId(event.target.value)}
                className={`${inputClass} mt-2`}
              >
                <option value="">بدون مسئول</option>
                {admins.map((admin) => (
                  <option key={admin._id} value={admin._id}>
                    {admin.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button
            onClick={saveAdminChanges}
            disabled={pending}
            className="mt-4 flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-600 disabled:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition"
          >
            <Save size={16} />
            ذخیره تغییرات
          </button>
        </div>
      )}
      <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-3 shadow-md dark:border-gray-700 dark:bg-gray-800 sm:p-5">
        <h2 className="flex items-center gap-2 border-b border-gray-100 pb-4 font-bold text-gray-800 dark:border-gray-700 dark:text-gray-200">
          <Clock3 size={18} className="text-sky-600" />
          گفت‌وگوی تیکت
        </h2>
        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-400">
            هنوز پیامی ثبت نشده است.
          </p>
        ) : (
        messages.map((message) => {
          const isOwnMessage = isAdmin
            ? message.senderRole === "ADMIN"
            : message.senderRole === "USER";
          return (
            <article
              key={message._id}
              className={`flex w-full ${isOwnMessage ? "justify-end" : "justify-start"}`}
            >
              <div className={`flex max-w-[92%] min-w-0 gap-2 rounded-2xl p-3 sm:max-w-[80%] sm:gap-3 sm:p-4 ${isOwnMessage ? "flex-row-reverse bg-sky-50 dark:bg-sky-950/40" : message.senderRole === "USER" ? "bg-gray-100 dark:bg-gray-700" : "bg-gray-50 dark:bg-gray-700/60"}`}>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${message.senderRole === "ADMIN" ? "bg-sky-600 text-white" : "bg-gray-200 text-gray-600 dark:bg-gray-600 dark:text-gray-200"}`}
                >
                  <UserRound size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-xs font-bold text-gray-500 dark:text-gray-400">
                    {message.senderRole === "ADMIN"
                      ? "\u067e\u0634\u062a\u06cc\u0628\u0627\u0646\u06cc \u0641\u0631\u0648\u0634\u06af\u0627\u0647"
                      : isAdmin
                        ? userName
                        : "\u0634\u0645\u0627"}
                  </p>
                  <p className="whitespace-pre-wrap wrap-break-word text-sm leading-7 text-gray-700 dark:text-gray-200">
                    {message.body}
                  </p>
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-gray-400">
                    <Clock3 size={12} />
                    {formatDate(message.createdAt)}
                  </p>
                </div>
              </div>
            </article>
          );
        })
        )}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white px-5 py-3 text-sm shadow-md dark:border-gray-700 dark:bg-gray-800">
          <button
            onClick={() => changePage(page - 1)}
            disabled={page <= 1 || pending}
            className="flex items-center gap-1 rounded-lg p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-40 dark:text-gray-300 transition"
          >
            <ChevronRight size={17} />
            قدیمی‌تر
          </button>
          <span className="text-gray-400">
            صفحه {page} از {pages}
          </span>
          <button
            onClick={() => changePage(page + 1)}
            disabled={page >= pages || pending}
            className="flex items-center gap-1 rounded-lg p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-40 dark:text-gray-300 transition"
          >
            جدیدتر
            <ChevronLeft size={17} />
          </button>
        </div>
      )}
      {isAdmin && ticket.history && ticket.history.length > 0 && (
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-md dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-gray-800 dark:text-gray-200">
            <History size={18} className="text-sky-600" />
            تاریخچه تغییرات
          </h2>
          <div className="space-y-3">
            {[...ticket.history].reverse().map((entry, index) => (
              <div
                key={`${entry.changedAt}-${index}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-50 p-3 text-sm dark:bg-gray-700/60"
              >
                <span className="font-medium text-gray-700 dark:text-gray-200">
                  {historyLabels[entry.action]}
                </span>
                <span className="text-gray-500">
                  {entry.from || "بدون مقدار"} ← {entry.to || "بدون مقدار"}
                </span>
                <span className="text-xs text-gray-400">
                  {formatDate(entry.changedAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {status !== "closed" ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-md dark:border-gray-700 dark:bg-gray-800">
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            maxLength={5000}
            placeholder="پاسخ خود را بنویسید..."
            className={`${inputClass} resize-y`}
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-gray-400">حداکثر ۵۰۰۰ نویسه</span>
            <button
              onClick={sendMessage}
              disabled={pending || !body.trim()}
              className="flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-3 text-sm font-bold text-white hover:bg-sky-600 disabled:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition"
            >
              {pending ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Send size={17} />
              )}
              ارسال پاسخ
            </button>
          </div>
          {notice && (
            <p className="mt-3 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
              {notice}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center gap-2 rounded-xl bg-gray-100 p-5 text-sm text-gray-500 dark:bg-gray-800">
          <CheckCircle2 size={18} />
          این تیکت بسته شده است.
        </div>
      )}
    </section>
  );
}
