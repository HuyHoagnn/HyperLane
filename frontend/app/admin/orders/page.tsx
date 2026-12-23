"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { jwtDecode } from "jwt-decode";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Eye,
  MapPin,
  Package,
  Phone,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  User,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import AdminShell from "../components/AdminShell";
import { useToast } from "../../context/ToastContext";
import { formatPrice } from "@/utils/formatPrice";

type OrderItem = {
  id: number | string;
  productName?: string;
  name?: string;
  thumbnail?: string;
  size?: string;
  color?: string;
  unitPrice?: number;
  price?: number;
  quantity: number;
};

type Order = {
  id: number;
  status: string;
  paymentMethod?: string;
  paymentStatus: string;
  subtotal?: number;
  discountCode?: string | null;
  discountAmount?: number;
  shippingFee?: number;
  total: number;
  createdAt: string;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  shippingName: string;
  shippingPhone?: string;
  shippingAddress?: string;
  items?: OrderItem[];
};

const API = process.env.NEXT_PUBLIC_API_BASE;

const STATUS_FLOW = ["pending", "confirmed", "shipping", "delivering", "completed"] as const;

const STATUS_META: Record<
  string,
  { label: string; badge: string; dot: string; nextAction?: string }
> = {
  pending: {
    label: "Chờ xác nhận",
    badge: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    dot: "bg-amber-500",
    nextAction: "Xác nhận đơn",
  },
  confirmed: {
    label: "Đã xác nhận",
    badge: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300",
    dot: "bg-blue-500",
    nextAction: "Bàn giao vận chuyển",
  },
  shipping: {
    label: "Giao hàng",
    badge: "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300",
    dot: "bg-violet-500",
    nextAction: "Đang giao khách",
  },
  delivering: {
    label: "Đang giao",
    badge: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300",
    dot: "bg-sky-500",
    nextAction: "Hoàn thành đơn",
  },
  completed: {
    label: "Hoàn thành",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  cancelled: {
    label: "Đã hủy",
    badge: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300",
    dot: "bg-rose-500",
  },
};

const FILTER_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ xác nhận" },
  { key: "confirmed", label: "Đã xác nhận" },
  { key: "shipping", label: "Giao hàng" },
  { key: "delivering", label: "Đang giao" },
  { key: "completed", label: "Hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
];

const ADMIN_CANCEL_REASONS = [
  "Hết hàng trong kho",
  "Không liên hệ được khách hàng",
  "Khách hàng yêu cầu hủy đơn",
  "Thông tin giao hàng không hợp lệ",
  "Nghi ngờ đơn hàng ảo / spam",
];

export default function AdminOrdersPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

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

  const loadOrders = useCallback(
    async (isManualRefresh = false) => {
      const token = getToken();
      if (!token) {
        router.replace("/login");
        return;
      }
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API}/api/orders/admin`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const data = await response.json().catch(() => []);
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("user");
          localStorage.removeItem("token");
          document.cookie = "token=; Max-Age=0; path=/";
          router.replace("/login");
          throw new Error(data.message || "Phiên đăng nhập quản trị đã hết hạn.");
        }
        if (!response.ok) throw new Error(data.message || "Không thể tải đơn hàng");
        const nextOrders = Array.isArray(data) ? (data as Order[]) : [];
        setOrders(nextOrders);
        setSelectedOrder((current) =>
          current ? nextOrders.find((o) => o.id === current.id) || null : null
        );
      } catch (requestError) {
        setError(
          requestError instanceof Error ? requestError.message : "Không thể tải đơn hàng"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [getToken, router]
  );

  useEffect(() => {
    queueMicrotask(() => {
      void loadOrders(false);
    });
  }, [loadOrders]);

  useEffect(() => {
    if (!selectedOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedOrder(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedOrder]);

  const updateStatus = async (order: Order) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    const currentIdx = STATUS_FLOW.indexOf(order.status as (typeof STATUS_FLOW)[number]);
    const nextStatus = currentIdx >= 0 ? STATUS_FLOW[currentIdx + 1] : undefined;
    if (!nextStatus) return;

    setUpdatingId(order.id);
    setError("");
    try {
      const response = await fetch(`${API}/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg = data.message || "Không thể cập nhật trạng thái";
        setError(msg);
        showToast(msg, "error");
        return;
      }

      const patchOrder = (item: Order): Order =>
        item.id === order.id
          ? {
              ...item,
              status: nextStatus,
              paymentStatus: nextStatus === "completed" ? "paid" : item.paymentStatus,
            }
          : item;

      setOrders((current) => current.map(patchOrder));
      setSelectedOrder((current) => (current ? patchOrder(current) : null));
      showToast(
        `Đơn #${order.id} đã chuyển sang "${STATUS_META[nextStatus]?.label || nextStatus}"`,
        "success"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const openCancelModal = (order: Order) => {
    setCancelTarget(order);
    setCancelReason("");
  };

  const handleAdminCancel = async () => {
    if (!cancelTarget) return;
    const trimmedReason = cancelReason.trim();
    if (trimmedReason.length < 3) {
      showToast("Vui lòng nhập lý do hủy/từ chối đơn hàng (tối thiểu 3 ký tự)", "error");
      return;
    }
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setCancelling(true);
    setError("");
    try {
      const response = await fetch(`${API}/api/orders/admin/${cancelTarget.id}/cancel`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason: trimmedReason }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg = data.message || "Không thể hủy đơn hàng";
        setError(msg);
        showToast(msg, "error");
        return;
      }

      const patchCancelled = (item: Order): Order =>
        item.id === cancelTarget.id
          ? {
              ...item,
              status: "cancelled",
              cancelReason: trimmedReason,
              cancelledAt: new Date().toISOString(),
            }
          : item;

      setOrders((current) => current.map(patchCancelled));
      setSelectedOrder((current) => (current ? patchCancelled(current) : null));
      showToast(`Đã hủy đơn #${cancelTarget.id} và hoàn lại tồn kho`, "success");
      setCancelTarget(null);
      setCancelReason("");
    } finally {
      setCancelling(false);
    }
  };

  // KPI metrics
  const stats = useMemo(() => {
    const todayStr = new Date().toLocaleDateString("vi-VN");
    let todayCount = 0;
    let actionNeeded = 0;
    let inTransit = 0;
    let completedRevenue = 0;
    const counts: Record<string, number> = { all: orders.length };

    orders.forEach((order) => {
      counts[order.status] = (counts[order.status] || 0) + 1;
      if (new Date(order.createdAt).toLocaleDateString("vi-VN") === todayStr) {
        todayCount += 1;
      }
      if (order.status === "pending" || order.status === "confirmed") actionNeeded += 1;
      if (order.status === "shipping" || order.status === "delivering") inTransit += 1;
      if (order.status === "completed") completedRevenue += Number(order.total) || 0;
    });

    return { todayCount, actionNeeded, inTransit, completedRevenue, counts };
  }, [orders]);

  // Filtered list
  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (activeTab !== "all" && order.status !== activeTab) return false;
      if (paymentFilter !== "all") {
        const method = (order.paymentMethod || "cod").toLowerCase();
        if (paymentFilter === "stripe" && method !== "stripe") return false;
        if (paymentFilter === "cod" && method === "stripe") return false;
      }
      if (q) {
        const hay = [
          `#${order.id}`,
          String(order.id),
          order.shippingName,
          order.shippingPhone,
          order.shippingAddress,
          ...(order.items || []).map((i) => i.productName || i.name || ""),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, activeTab, paymentFilter, search]);

  const exportCsv = () => {
    if (filteredOrders.length === 0) {
      showToast("Không có đơn hàng nào để xuất", "info");
      return;
    }
    const headers = [
      "Mã đơn",
      "Ngày đặt",
      "Khách hàng",
      "Số điện thoại",
      "Địa chỉ",
      "Trạng thái",
      "Phương thức",
      "Thanh toán",
      "Số lượng SP",
      "Tổng tiền (VND)",
    ];
    const escapeCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filteredOrders.map((o) => [
      `#${o.id}`,
      new Date(o.createdAt).toLocaleString("vi-VN"),
      o.shippingName || "",
      o.shippingPhone || "",
      o.shippingAddress || "",
      STATUS_META[o.status]?.label || o.status,
      o.paymentMethod === "stripe" ? "Stripe" : "COD",
      o.paymentStatus === "paid" ? "Đã thanh toán" : "Chưa thanh toán",
      o.items?.reduce((s, i) => s + Number(i.quantity || 0), 0) || 0,
      Number(o.total) || 0,
    ]);
    const csvContent =
      "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `hyperlane-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất ${filteredOrders.length} đơn hàng ra file CSV`, "success");
  };

  const copyText = (text: string, label: string) => {
    if (!text) return;
    void navigator.clipboard?.writeText(text);
    showToast(`Đã sao chép ${label}`, "info");
  };

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1500px] space-y-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[10px] uppercase tracking-[0.35em] text-neutral-400">
              HyperLane Operations
            </p>
            <h1 className="text-4xl font-light tracking-tight">Quản lý đơn hàng</h1>
            <p className="mt-2 text-sm text-neutral-500">
              Theo dõi vận hành, xác nhận đơn nhanh và quản lý trạng thái giao hàng theo thời gian thực.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadOrders(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-xs font-medium transition hover:border-black dark:border-neutral-800 dark:bg-[#171717] dark:hover:border-white"
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              Làm mới
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-medium text-white transition hover:bg-neutral-700 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <Download size={14} />
              Xuất CSV
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            icon={<ShoppingBag size={18} />}
            label="Tổng đơn hàng"
            value={String(orders.length)}
            sub={`${stats.todayCount} đơn đặt hôm nay`}
          />
          <KpiCard
            icon={<Clock size={18} />}
            label="Cần xử lý ngay"
            value={String(stats.actionNeeded)}
            sub="Chờ xác nhận & đã xác nhận"
            accent="amber"
          />
          <KpiCard
            icon={<Truck size={18} />}
            label="Đang vận chuyển"
            value={String(stats.inTransit)}
            sub="Đang bàn giao & giao tới khách"
            accent="sky"
          />
          <KpiCard
            icon={<CheckCircle2 size={18} />}
            label="Doanh thu hoàn tất"
            value={`${formatPrice(stats.completedRevenue)}₫`}
            sub={`${stats.counts.completed || 0} đơn đã giao thành công`}
            accent="emerald"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Filter & Search Toolbar */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-[#171717] md:p-5">
          {/* Status Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-4">
            {FILTER_TABS.map((tab) => {
              const active = activeTab === tab.key;
              const count = stats.counts[tab.key] || 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-neutral-900 text-white shadow-xs dark:bg-white dark:text-black"
                      : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? "bg-white/20 text-white dark:bg-black/15 dark:text-black"
                        : "bg-white text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Payment Filter */}
          <div className="flex flex-col gap-3 border-t border-neutral-100 pt-4 dark:border-neutral-800 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo mã đơn (#12), tên khách, số điện thoại, tên sản phẩm..."
                className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-10 pr-9 text-sm outline-none transition focus:border-neutral-900 focus:bg-white dark:border-neutral-700 dark:bg-[#121212] dark:focus:border-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black dark:hover:text-white"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Lọc phương thức thanh toán"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="h-11 rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-[#121212] dark:focus:border-white"
              >
                <option value="all">Mọi thanh toán</option>
                <option value="stripe">Stripe Online</option>
                <option value="cod">Thanh toán COD</option>
              </select>
            </div>
          </div>
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#171717]"
              />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white py-20 text-center dark:border-neutral-700 dark:bg-[#171717]">
            <Package size={40} strokeWidth={1.2} className="mx-auto mb-4 text-neutral-300 dark:text-neutral-600" />
            <p className="text-lg font-light">Không tìm thấy đơn hàng phù hợp</p>
            <p className="mt-1.5 text-xs text-neutral-500">
              Thử đổi trạng thái lọc hoặc từ khóa tìm kiếm khác.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const meta = STATUS_META[order.status] || STATUS_META.pending;
              const currentIdx = STATUS_FLOW.indexOf(
                order.status as (typeof STATUS_FLOW)[number]
              );
              const nextStatus = currentIdx >= 0 ? STATUS_FLOW[currentIdx + 1] : undefined;
              const isStripe = order.paymentMethod === "stripe";
              const totalUnits =
                order.items?.reduce((sum, i) => sum + Number(i.quantity || 0), 0) || 0;
              const firstItem = order.items?.[0];

              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setSelectedOrder(order);
                  }}
                  className="group cursor-pointer rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-neutral-400 hover:shadow-md dark:border-neutral-800 dark:bg-[#171717] dark:hover:border-neutral-600 md:p-6"
                >
                  {/* Top row */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      {/* Stacked Thumbnails */}
                      <div className="flex shrink-0 -space-x-2">
                        {(order.items || []).slice(0, 2).map((item, idx) => (
                          <img
                            key={item.id ?? idx}
                            src={item.thumbnail || "/placeholder-product.svg"}
                            alt={item.productName || item.name || "Sản phẩm"}
                            className="h-14 w-12 shrink-0 rounded-xl border-2 border-white bg-neutral-100 object-cover shadow-xs dark:border-[#171717] dark:bg-neutral-800"
                          />
                        ))}
                        {(!order.items || order.items.length === 0) && (
                          <div className="flex h-14 w-12 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                            <Package size={18} />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold tracking-wider text-neutral-900 dark:text-white">
                            #{order.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badge}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </span>
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-neutral-200 px-2.5 py-0.5 text-[11px] text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
                            {isStripe ? <CreditCard size={11} /> : <Wallet size={11} />}
                            {isStripe ? "Stripe" : "COD"} ·{" "}
                            {order.paymentStatus === "paid" ? "Đã thanh toán" : "Chưa thanh toán"}
                          </span>
                        </div>

                        <p className="mt-2 truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                          {order.shippingName}
                          {order.shippingPhone && (
                            <span className="ml-2 font-normal text-neutral-500">
                              · {order.shippingPhone}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-neutral-500">
                          {firstItem
                            ? `${firstItem.productName || firstItem.name || "Sản phẩm"}${
                                (order.items?.length || 0) > 1
                                  ? ` và ${(order.items?.length || 0) - 1} sản phẩm khác`
                                  : ""
                              } (${totalUnits} món)`
                            : `${totalUnits} sản phẩm`}{" "}
                          ·{" "}
                          {new Date(order.createdAt).toLocaleString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between border-t border-neutral-100 pt-3 dark:border-neutral-800 sm:block sm:shrink-0 sm:border-0 sm:pt-0 sm:text-right">
                      <p className="text-lg font-semibold tracking-tight sm:text-xl sm:font-medium">
                        {formatPrice(Number(order.total))}₫
                      </p>
                      {order.discountCode && (
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 sm:mt-1">
                          Mã {order.discountCode} (-{formatPrice(Number(order.discountAmount || 0))}₫)
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Mini Progress + Actions */}
                  <div className="mt-5 flex flex-col justify-between gap-4 border-t border-neutral-100 pt-4 dark:border-neutral-800 md:flex-row md:items-center">
                    {order.status === "cancelled" ? (
                      <div className="flex items-center gap-2 text-xs text-rose-500">
                        <XCircle size={15} />
                        <span>
                          Đơn hàng đã bị hủy
                          {order.cancelReason ? ` — Lý do: ${order.cancelReason}` : ""}
                        </span>
                      </div>
                    ) : (
                      <div className="flex max-w-md flex-1 items-center gap-1.5">
                        {STATUS_FLOW.map((step, idx) => {
                          const done = idx <= currentIdx;
                          return (
                            <div key={step} className="flex-1">
                              <div
                                className={`h-1.5 rounded-full transition-all ${
                                  done
                                    ? "bg-neutral-900 dark:bg-white"
                                    : "bg-neutral-200 dark:bg-neutral-800"
                                }`}
                              />
                              <p
                                className={`mt-1 hidden text-[10px] sm:block ${
                                  idx === currentIdx
                                    ? "font-medium text-neutral-900 dark:text-white"
                                    : "text-neutral-400"
                                }`}
                              >
                                {STATUS_META[step].label}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrder(order);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-3.5 py-2 text-xs font-medium transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
                      >
                        <Eye size={14} /> Chi tiết
                      </button>

                      {order.status !== "cancelled" && order.status !== "completed" && (
                        <button
                          type="button"
                          disabled={updatingId === order.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            openCancelModal(order);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-600 transition hover:border-rose-400 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/60"
                        >
                          <XCircle size={14} /> Từ chối / Hủy
                        </button>
                      )}

                      {nextStatus && (
                        <button
                          type="button"
                          disabled={updatingId === order.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            void updateStatus(order);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                        >
                          <span>
                            {updatingId === order.id
                              ? "Đang cập nhật..."
                              : meta.nextAction || STATUS_META[nextStatus]?.label}
                          </span>
                          <ArrowRight size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Detail Slide-Over Drawer */}
      {selectedOrder && (
        <OrderDetailDrawer
          order={selectedOrder}
          updating={updatingId === selectedOrder.id}
          onClose={() => setSelectedOrder(null)}
          onAdvance={() => void updateStatus(selectedOrder)}
          onReject={() => openCancelModal(selectedOrder)}
          onCopy={copyText}
        />
      )}

      {/* Admin Cancel / Reject Order Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => !cancelling && setCancelTarget(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Từ chối hoặc hủy đơn hàng #${cancelTarget.id}`}
            className="relative z-10 w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-5 text-neutral-900 shadow-2xl dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-100 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-rose-500">
                  Từ chối / Hủy đơn hàng
                </p>
                <h2 className="mt-1 text-lg font-medium">
                  Đơn hàng <span className="font-mono">#{cancelTarget.id}</span>
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Khách hàng: {cancelTarget.shippingName} · {formatPrice(Number(cancelTarget.total))}₫
                </p>
              </div>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                aria-label="Đóng hộp thoại"
                className="rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-black dark:hover:bg-neutral-800 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Chọn nhanh lý do
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ADMIN_CANCEL_REASONS.map((preset) => {
                  const selected = cancelReason === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCancelReason(preset)}
                      className={`rounded-full border px-3 py-1.5 text-xs transition ${
                        selected
                          ? "border-rose-500 bg-rose-50 text-rose-700 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-300"
                          : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="admin-cancel-reason"
                className="mb-1.5 block text-xs font-medium text-neutral-600 dark:text-neutral-300"
              >
                Lý do cụ thể <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="admin-cancel-reason"
                rows={3}
                maxLength={255}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Nhập lý do từ chối hoặc hủy đơn hàng..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-sm outline-none transition focus:border-rose-500 focus:bg-white dark:border-neutral-700 dark:bg-[#121212] dark:focus:border-rose-400"
              />
              <p className="mt-1 text-[11px] text-neutral-400">
                Tồn kho của các sản phẩm trong đơn sẽ được tự động hoàn lại.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-medium transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
              >
                Quay lại
              </button>
              <button
                type="button"
                disabled={cancelling || cancelReason.trim().length < 3}
                onClick={() => void handleAdminCancel()}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-medium text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                <XCircle size={14} />
                {cancelling ? "Đang xử lý..." : "Xác nhận hủy đơn"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

function KpiCard({
  icon,
  label,
  value,
  sub,
  accent = "neutral",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  accent?: "neutral" | "amber" | "sky" | "emerald";
}) {
  const accentStyles: Record<string, string> = {
    neutral: "bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
    sky: "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
  };
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-[#171717]">
      <div className="flex items-center justify-between">
        <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accentStyles[accent]}`}>
          {icon}
        </div>
      </div>
      <p className="mt-4 text-3xl font-light tracking-tight">{value}</p>
      <p className="mt-1.5 text-xs text-neutral-500">{sub}</p>
    </div>
  );
}

function OrderDetailDrawer({
  order,
  updating,
  onClose,
  onAdvance,
  onReject,
  onCopy,
}: {
  order: Order;
  updating: boolean;
  onClose: () => void;
  onAdvance: () => void;
  onReject: () => void;
  onCopy: (text: string, label: string) => void;
}) {
  const meta = STATUS_META[order.status] || STATUS_META.pending;
  const currentIdx = STATUS_FLOW.indexOf(order.status as (typeof STATUS_FLOW)[number]);
  const nextStatus = currentIdx >= 0 ? STATUS_FLOW[currentIdx + 1] : undefined;
  const isStripe = order.paymentMethod === "stripe";

  return (
    <div className="fixed inset-0 z-[80] flex h-[100dvh] justify-end">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Chi tiết đơn hàng #${order.id}`}
        className="relative z-10 flex h-[100dvh] w-full max-w-xl flex-col bg-white text-neutral-900 shadow-2xl dark:bg-[#151515] dark:text-neutral-100"
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800 sm:px-6 sm:py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold">
                Đơn hàng <span className="font-mono">#{order.id}</span>
              </p>
              <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badge}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                {meta.label}
              </span>
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Đặt lúc {new Date(order.createdAt).toLocaleString("vi-VN")}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => window.print()}
              title="In phiếu đơn hàng"
              aria-label="In phiếu đơn hàng"
              className="rounded-full p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-black dark:hover:bg-neutral-800 dark:hover:text-white"
            >
              <Printer size={18} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng chi tiết"
              className="rounded-full p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-black dark:hover:bg-neutral-800 dark:hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Timeline */}
          <div className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
            <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.22em] text-neutral-500">
              Tiến trình xử lý
            </p>
            {order.status === "cancelled" ? (
              <div className="flex items-center gap-2.5 rounded-xl bg-rose-50 p-3.5 text-sm text-rose-600 dark:bg-rose-950/30 dark:text-rose-300">
                <XCircle size={18} />
                <div>
                  <p className="font-medium">Đơn hàng đã hủy</p>
                  {order.cancelReason && <p className="text-xs opacity-80">Lý do: {order.cancelReason}</p>}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {STATUS_FLOW.map((step, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <div key={step} className="text-center">
                      <div
                        className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-medium ${
                          done
                            ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                            : "border border-neutral-300 text-neutral-400 dark:border-neutral-700"
                        }`}
                      >
                        {done ? "✓" : idx + 1}
                      </div>
                      <p
                        className={`mt-2 text-[10px] leading-tight ${
                          done ? "font-medium text-neutral-900 dark:text-white" : "text-neutral-400"
                        }`}
                      >
                        {STATUS_META[step].label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Customer Info */}
          <div className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
            <p className="mb-3.5 text-[10px] font-medium uppercase tracking-[0.22em] text-neutral-500">
              Thông tin giao nhận
            </p>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <User size={15} className="shrink-0 text-neutral-400" />
                <span className="font-medium">{order.shippingName || "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Phone size={15} className="shrink-0 text-neutral-400" />
                  <span>{order.shippingPhone || "—"}</span>
                </div>
                {order.shippingPhone && (
                  <button
                    type="button"
                    onClick={() => onCopy(order.shippingPhone!, "số điện thoại")}
                    className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-black dark:hover:text-white"
                  >
                    <Copy size={12} /> Copy
                  </button>
                )}
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <MapPin size={15} className="mt-0.5 shrink-0 text-neutral-400" />
                  <span className="leading-6 text-neutral-600 dark:text-neutral-300">
                    {order.shippingAddress || "—"}
                  </span>
                </div>
                {order.shippingAddress && (
                  <button
                    type="button"
                    onClick={() => onCopy(order.shippingAddress!, "địa chỉ")}
                    className="inline-flex shrink-0 items-center gap-1 text-xs text-neutral-500 hover:text-black dark:hover:text-white"
                  >
                    <Copy size={12} /> Copy
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Items */}
          <div>
            <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-neutral-500">
              Sản phẩm ({order.items?.length || 0})
            </p>
            <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {(order.items || []).map((item, idx) => {
                const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
                return (
                  <div key={item.id ?? idx} className="flex items-center gap-3.5 p-3.5">
                    <img
                      src={item.thumbnail || "/placeholder-product.svg"}
                      alt={item.productName || item.name || "Sản phẩm"}
                      className="h-16 w-14 shrink-0 rounded-lg bg-neutral-100 object-cover dark:bg-neutral-800"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {item.productName || item.name || "Sản phẩm HyperLane"}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        {[item.color, item.size].filter(Boolean).join(" / ") || "Tiêu chuẩn"} · SL{" "}
                        {item.quantity}
                      </p>
                      <p className="mt-1 text-xs text-neutral-400">
                        {formatPrice(unitPrice)}₫ × {item.quantity}
                      </p>
                    </div>
                    <p className="whitespace-nowrap text-sm font-medium">
                      {formatPrice(unitPrice * item.quantity)}₫
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment Summary */}
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm dark:border-neutral-800 dark:bg-[#1a1a1a]">
            <div className="space-y-2.5">
              <div className="flex justify-between text-neutral-500">
                <span>Phương thức</span>
                <span className="font-medium text-neutral-900 dark:text-white">
                  {isStripe ? "Stripe Online" : "Thanh toán khi nhận hàng (COD)"}
                </span>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span>Tình trạng thanh toán</span>
                <span
                  className={
                    order.paymentStatus === "paid"
                      ? "font-medium text-emerald-600 dark:text-emerald-400"
                      : "font-medium text-amber-600 dark:text-amber-400"
                  }
                >
                  {order.paymentStatus === "paid" ? "Đã thanh toán" : "Chưa thanh toán"}
                </span>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span>Tạm tính</span>
                <span>{formatPrice(Number(order.subtotal ?? order.total))}₫</span>
              </div>
              {Number(order.discountAmount || 0) > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Giảm giá {order.discountCode ? `(${order.discountCode})` : ""}</span>
                  <span>-{formatPrice(Number(order.discountAmount))}₫</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-500">
                <span>Phí vận chuyển</span>
                <span>
                  {Number(order.shippingFee || 0) > 0
                    ? `${formatPrice(Number(order.shippingFee))}₫`
                    : "Miễn phí"}
                </span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold dark:border-neutral-700">
                <span>Tổng cộng</span>
                <span>{formatPrice(Number(order.total))}₫</span>
              </div>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-neutral-200 bg-white px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-neutral-800 dark:bg-[#151515] sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-neutral-300 px-4 py-2.5 text-xs uppercase tracking-[0.14em] transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
          >
            Đóng
          </button>
          {order.status !== "cancelled" && order.status !== "completed" && (
            <button
              type="button"
              disabled={updating}
              onClick={onReject}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-rose-600 transition hover:border-rose-400 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
            >
              <XCircle size={14} />
              Từ chối / Hủy
            </button>
          )}
          {nextStatus && (
            <button
              type="button"
              disabled={updating}
              onClick={onAdvance}
              className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <span>
                {updating ? "Đang cập nhật..." : meta.nextAction || STATUS_META[nextStatus]?.label}
              </span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
