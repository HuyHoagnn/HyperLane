"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { jwtDecode } from "jwt-decode";
import {
  CheckCircle2,
  Mail,
  MailOpen,
  Phone,
  RefreshCw,
  Reply,
  Search,
  Trash2,
  X,
} from "lucide-react";
import AdminShell from "../components/AdminShell";
import { useToast } from "../../context/ToastContext";

type ContactItem = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  message: string;
  status: "new" | "read" | "replied";
  createdAt: string;
};

const API = process.env.NEXT_PUBLIC_API_BASE;

const STATUS_META: Record<ContactItem["status"], { label: string; badge: string }> = {
  new: {
    label: "Chưa đọc",
    badge: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
  },
  read: {
    label: "Đã xem",
    badge: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300",
  },
  replied: {
    label: "Đã phản hồi",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
};

export default function AdminContactsPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<"all" | "new" | "read" | "replied">("all");
  const [search, setSearch] = useState("");

  const getToken = useCallback(() => {
    const token = localStorage.getItem("token");
    if (!token) return null;
    try {
      const payload = jwtDecode<{ exp?: number; role?: string }>(token);
      if (payload.exp && payload.exp * 1000 <= Date.now()) throw new Error("expired");
      if (payload.role !== "admin") throw new Error("forbidden");
      return token;
    } catch {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      document.cookie = "token=; Max-Age=0; path=/";
      return null;
    }
  }, []);

  const loadContacts = useCallback(
    async (isRefresh = false) => {
      const token = getToken();
      if (!token) {
        router.replace("/login");
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await fetch(`${API}/api/contact/admin`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (res.status === 401 || res.status === 403) {
          router.replace("/login");
          return;
        }
        const data = await res.json().catch(() => []);
        setContacts(Array.isArray(data) ? data : []);
      } catch {
        showToast("Không thể tải danh sách tin nhắn liên hệ", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [getToken, router, showToast]
  );

  useEffect(() => {
    queueMicrotask(() => {
      void loadContacts(false);
    });
  }, [loadContacts]);

  const updateStatus = async (id: number, status: ContactItem["status"]) => {
    const token = getToken();
    if (!token) return;
    const res = await fetch(`${API}/api/contact/admin/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      showToast("Không thể cập nhật trạng thái", "error");
      return;
    }
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    showToast(`Đã chuyển sang "${STATUS_META[status].label}"`, "success");
  };

  const deleteContact = async (id: number) => {
    if (!window.confirm("Bạn có chắc muốn xóa tin nhắn liên hệ này?")) return;
    const token = getToken();
    if (!token) return;
    const res = await fetch(`${API}/api/contact/admin/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      showToast("Không thể xóa tin nhắn", "error");
      return;
    }
    setContacts((prev) => prev.filter((c) => c.id !== id));
    showToast("Đã xóa tin nhắn liên hệ", "info");
  };

  const counts = useMemo(() => {
    return {
      all: contacts.length,
      new: contacts.filter((c) => c.status === "new").length,
      read: contacts.filter((c) => c.status === "read").length,
      replied: contacts.filter((c) => c.status === "replied").length,
    };
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (tab !== "all" && c.status !== tab) return false;
      if (q) {
        const hay = `${c.name} ${c.email} ${c.phone || ""} ${c.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contacts, tab, search]);

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1400px] space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[10px] uppercase tracking-[0.35em] text-neutral-400">
              HyperLane Inbox
            </p>
            <h1 className="text-4xl font-light tracking-tight">Tin nhắn liên hệ</h1>
            <p className="mt-2 text-sm text-neutral-500">
              Quản lý câu hỏi và phản hồi của khách hàng gửi từ trang Liên hệ.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadContacts(true)}
            disabled={refreshing}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-xs font-medium transition hover:border-black dark:border-neutral-800 dark:bg-[#171717] dark:hover:border-white"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} /> Làm mới
          </button>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#171717]">
            <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">Tổng tin nhắn</p>
            <p className="mt-3 text-3xl font-light">{counts.all}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#171717]">
            <p className="text-[11px] uppercase tracking-[0.2em] text-amber-600">Chưa đọc</p>
            <p className="mt-3 text-3xl font-light">{counts.new}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#171717]">
            <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-600">Đã phản hồi</p>
            <p className="mt-3 text-3xl font-light">{counts.replied}</p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#171717]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: "all", label: "Tất cả" },
                  { key: "new", label: "Chưa đọc" },
                  { key: "read", label: "Đã xem" },
                  { key: "replied", label: "Đã phản hồi" },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                    tab === item.key
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                      : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] opacity-75">{counts[item.key]}</span>
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên, email, nội dung..."
                className="h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-9 pr-8 text-sm outline-none focus:border-black dark:border-neutral-700 dark:bg-[#121212] dark:focus:border-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-32 animate-pulse rounded-2xl bg-white dark:bg-[#171717]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white py-20 text-center dark:border-neutral-700 dark:bg-[#171717]">
            <Mail size={38} strokeWidth={1.2} className="mx-auto mb-3 text-neutral-300 dark:text-neutral-600" />
            <p className="text-lg font-light">Chưa có tin nhắn liên hệ nào</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const meta = STATUS_META[item.status] || STATUS_META.new;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-neutral-200 bg-white p-6 transition hover:border-neutral-400 dark:border-neutral-800 dark:bg-[#171717] dark:hover:border-neutral-600"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-base font-medium">{item.name}</h2>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-neutral-500">
                        <a href={`mailto:${item.email}`} className="inline-flex items-center gap-1 hover:text-black dark:hover:text-white">
                          <Mail size={13} /> {item.email}
                        </a>
                        {item.phone && (
                          <a href={`tel:${item.phone}`} className="inline-flex items-center gap-1 hover:text-black dark:hover:text-white">
                            <Phone size={13} /> {item.phone}
                          </a>
                        )}
                        <span>{new Date(item.createdAt).toLocaleString("vi-VN")}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${item.email}?subject=${encodeURIComponent(`Phản hồi liên hệ từ HyperLane (#${item.id})`)}`}
                        onClick={() => {
                          if (item.status !== "replied") void updateStatus(item.id, "replied");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-neutral-700 dark:bg-white dark:text-black"
                      >
                        <Reply size={13} /> Trả lời Email
                      </a>
                      {item.status === "new" && (
                        <button
                          type="button"
                          onClick={() => void updateStatus(item.id, "read")}
                          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-3.5 py-2 text-xs transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
                        >
                          <MailOpen size={13} /> Đã xem
                        </button>
                      )}
                      {item.status !== "replied" && (
                        <button
                          type="button"
                          onClick={() => void updateStatus(item.id, "replied")}
                          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 px-3.5 py-2 text-xs text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400"
                        >
                          <CheckCircle2 size={13} /> Đã phản hồi
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void deleteContact(item.id)}
                        aria-label="Xóa tin nhắn"
                        className="rounded-full p-2 text-neutral-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <p className="mt-4 whitespace-pre-line rounded-xl bg-neutral-50 p-4 text-sm leading-7 text-neutral-700 dark:bg-[#121212] dark:text-neutral-300">
                    {item.message}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
