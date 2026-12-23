"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  MessageSquare,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { jwtDecode } from "jwt-decode";
import AdminShell from "./components/AdminShell";
import { Product } from "../types/types";

type AdminOrder = {
  id: number;
  status: string;
  total: number;
  createdAt: string;
  shippingName?: string;
};

const API = process.env.NEXT_PUBLIC_API_BASE;

const STATUS_STYLE: Record<string, { label: string; badge: string }> = {
  pending: {
    label: "Chờ xác nhận",
    badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60",
  },
  confirmed: {
    label: "Đã xác nhận",
    badge: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/60",
  },
  shipping: {
    label: "Giao hàng",
    badge: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900/60",
  },
  delivering: {
    label: "Đang giao",
    badge: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900/60",
  },
  completed: {
    label: "Hoàn tất",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60",
  },
  cancelled: {
    label: "Đã hủy",
    badge: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60",
  },
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Chào buổi sáng";
  if (hour < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [userName, setUserName] = useState("bạn");
  const [greeting, setGreeting] = useState("Xin chào");
  const [revenue, setRevenue] = useState(0);
  const [monthlyRevenue, setMonthlyRevenue] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    queueMicrotask(() => setGreeting(getGreeting()));

    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }
    try {
      const payload = jwtDecode<{ exp?: number; role?: string }>(token);
      if (payload.exp && payload.exp * 1000 <= Date.now()) throw new Error("expired");
      if (payload.role !== "admin") throw new Error("forbidden");
    } catch {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      document.cookie = "token=; Max-Age=0; path=/";
      router.replace("/login");
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API}/api/products/admin`, { headers }).then((response) =>
        response.ok ? response.json() : []
      ),
      fetch(`${API}/api/orders/admin`, { headers }).then((response) =>
        response.ok ? response.json() : []
      ),
      fetch(`${API}/api/orders/admin/revenue`, { headers }).then((response) =>
        response.ok ? response.json() : null
      ),
    ])
      .then(([productData, orderData, revenueData]) => {
        setProducts(Array.isArray(productData) ? productData : []);
        setOrders(Array.isArray(orderData) ? orderData : []);
        if (revenueData) {
          setRevenue(Number(revenueData.revenue) || 0);
          setMonthlyRevenue(revenueData.byMonth || {});
        }
      })
      .catch(() => {
        setProducts([]);
        setOrders([]);
      })
      .finally(() => setLoading(false));

    const savedUser = localStorage.getItem("user");
    if (savedUser && savedUser !== "undefined") {
      try {
        const user = JSON.parse(savedUser);
        queueMicrotask(() => setUserName(user.name || user.username || "bạn"));
      } catch {
        localStorage.removeItem("user");
      }
    }
  }, [router]);

  const totalStock = useMemo(
    () =>
      products.reduce(
        (total, product) =>
          total + (product.variants?.reduce((sum, variant) => sum + variant.stock, 0) || 0),
        0
      ),
    [products]
  );
  const lowStock = useMemo(
    () =>
      products.filter(
        (product) => (product.variants?.reduce((sum, variant) => sum + variant.stock, 0) || 0) <= 10
      ),
    [products]
  );
  const pendingOrders = orders.filter((order) => order.status === "pending").length;
  const completedOrders = orders.filter((order) => order.status === "completed").length;
  const cancelledOrders = orders.filter((order) => order.status === "cancelled").length;
  const activeOrders = Math.max(0, orders.length - completedOrders - cancelledOrders);
  const chartEntries = useMemo(() => Object.entries(monthlyRevenue).slice(-8), [monthlyRevenue]);

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1500px] space-y-6 sm:space-y-8">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-800 px-5 py-7 text-white shadow-xl shadow-neutral-900/10 sm:px-8 sm:py-10 md:px-10 md:py-12">
          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="mb-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.32em] text-neutral-400">
                <Sparkles size={13} /> HyperLane Command Center
              </p>
              <h1 className="text-2xl font-light tracking-tight sm:text-4xl md:text-5xl">
                {greeting}, {userName}.
              </h1>
              <p className="mt-3 max-w-lg text-xs leading-relaxed text-neutral-300 sm:text-sm">
                Theo dõi doanh thu, xử lý đơn hàng và kiểm soát tồn kho của HyperLane trong một giao diện duy nhất.
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-medium text-neutral-950 transition hover:bg-neutral-200"
              >
                <ClipboardList size={14} />
                <span>Xử lý đơn hàng</span>
                {pendingOrders > 0 && (
                  <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {pendingOrders}
                  </span>
                )}
              </Link>
              <Link
                href="/admin/products/create"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                <Plus size={14} /> Thêm sản phẩm
              </Link>
              <Link
                href="/admin/contacts"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-medium text-neutral-200 transition hover:bg-white/15"
              >
                <MessageSquare size={14} /> Liên hệ
              </Link>
            </div>
          </div>

          <div className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-40 right-12 h-80 w-80 rounded-full border border-white/10" />
        </section>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {[
            {
              label: "Doanh thu",
              value: `${revenue.toLocaleString("vi-VN")}₫`,
              note: "Đơn hoàn thành",
              icon: Wallet,
              badge: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
            },
            {
              label: "Đơn hàng",
              value: orders.length,
              note: `${pendingOrders} chờ xử lý`,
              icon: ShoppingBag,
              badge: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400",
            },
            {
              label: "Tồn kho",
              value: totalStock,
              note: "Đơn vị sẵn sàng",
              icon: Package,
              badge: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
            },
            {
              label: "Sản phẩm",
              value: products.length,
              note: `${completedOrders} đơn hoàn tất`,
              icon: BarChart3,
              badge: "bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400",
            },
          ].map(({ label, value, note, icon: Icon, badge }) => (
            <div
              key={label}
              className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs transition hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#171717] dark:hover:border-neutral-700 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-500">
                  {label}
                </span>
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${badge}`}>
                  <Icon size={17} strokeWidth={1.7} />
                </div>
              </div>
              <p className="mt-4 truncate text-xl font-semibold tracking-tight sm:mt-6 sm:text-3xl sm:font-light">
                {loading ? "—" : value}
              </p>
              <p className="mt-1 text-[11px] text-neutral-500 sm:mt-2 sm:text-xs">{note}</p>
            </div>
          ))}
        </div>

        {/* Chart & Low Stock */}
        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr] xl:gap-8">
          <RevenueOverviewCard
            entries={chartEntries}
            totalRevenue={revenue}
            totalOrders={orders.length}
            completedOrders={completedOrders}
            activeOrders={activeOrders}
            cancelledOrders={cancelledOrders}
            loading={loading}
          />

          <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-[#171717] sm:p-6 md:p-8">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-neutral-400">Inventory</p>
                <h2 className="mt-1.5 text-xl font-light sm:text-2xl">Sắp hết hàng</h2>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
                <AlertTriangle size={18} />
              </div>
            </div>
            {lowStock.length === 0 ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto text-emerald-500" size={28} />
                <p className="mt-3 text-sm text-neutral-500">Kho hàng đang ổn định.</p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {lowStock.slice(0, 5).map((product) => {
                  const stock =
                    product.variants?.reduce((sum, variant) => sum + variant.stock, 0) || 0;
                  return (
                    <Link
                      href={`/admin/products/edit/${product.id}`}
                      key={product.id}
                      className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3.5 transition hover:translate-x-0.5 dark:border-neutral-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{product.name}</p>
                        <p className="mt-0.5 truncate text-xs text-neutral-400">
                          {product.category?.name || "Chưa phân loại"}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          stock === 0
                            ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
                            : "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300"
                        }`}
                      >
                        {stock} sp
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
            <Link
              href="/admin/products"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.15em] text-neutral-500 transition hover:text-black dark:hover:text-white"
            >
              Quản lý sản phẩm <ArrowUpRight size={14} />
            </Link>
          </section>
        </div>

        {/* Recent Orders */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-[#171717] sm:p-6 md:p-8">
          <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-neutral-400">
                Latest activity
              </p>
              <h2 className="mt-1.5 text-xl font-light sm:text-2xl">Đơn hàng gần đây</h2>
            </div>
            <Link
              href="/admin/orders"
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium uppercase tracking-[0.15em] text-neutral-500 transition hover:text-black dark:hover:text-white"
            >
              Xem tất cả <ArrowUpRight size={14} />
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="py-8 text-sm text-neutral-400">Chưa có đơn hàng nào.</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-3">
              {orders.slice(0, 6).map((order) => {
                const st = STATUS_STYLE[order.status] || STATUS_STYLE.pending;
                return (
                  <Link
                    href="/admin/orders"
                    key={order.id}
                    className="rounded-xl border border-neutral-200/80 p-4 transition hover:border-neutral-400 hover:shadow-xs dark:border-neutral-800 dark:hover:border-neutral-600"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">#{order.id}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${st.badge}`}
                      >
                        {st.label}
                      </span>
                    </div>
                    <p className="mt-3.5 truncate text-sm font-medium">
                      {order.shippingName || "Khách hàng"}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-neutral-400">
                        {new Date(order.createdAt).toLocaleDateString("vi-VN")}
                      </span>
                      <strong className="text-sm font-semibold">
                        {Number(order.total).toLocaleString("vi-VN")}₫
                      </strong>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}

function formatCompactVnd(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}tr`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return String(value);
}

function formatFullMonth(ym: string): string {
  const [year, month] = ym.split("-");
  if (!year || !month) return ym;
  return `Tháng ${Number(month)}/${year}`;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function RevenueOverviewCard({
  entries,
  totalRevenue,
  totalOrders,
  completedOrders,
  activeOrders,
  cancelledOrders,
  loading,
}: {
  entries: Array<[string, number]>;
  totalRevenue: number;
  totalOrders: number;
  completedOrders: number;
  activeOrders: number;
  cancelledOrders: number;
  loading: boolean;
}) {
  const [mode, setMode] = useState<"area" | "bar">("area");
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const activeIndex =
    selectedIdx !== null && selectedIdx < entries.length
      ? selectedIdx
      : Math.max(0, entries.length - 1);

  const activeEntry = entries[activeIndex];
  const peakEntry = useMemo(() => {
    if (entries.length === 0) return null;
    return entries.reduce((best, cur) => (cur[1] > best[1] ? cur : best), entries[0]);
  }, [entries]);

  const avgOrderValue = completedOrders > 0 ? Math.round(totalRevenue / completedOrders) : 0;
  const completionRate = totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;
  const maxVal = Math.max(...entries.map(([, amount]) => amount), 1);

  // SVG coordinate system
  const svgW = 600;
  const svgH = 210;
  const padL = 46;
  const padR = 18;
  const padT = 18;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const baseY = padT + plotH;

  const points = entries.map(([month, amount], idx) => {
    const x =
      entries.length === 1
        ? padL + plotW / 2
        : padL + (idx / (entries.length - 1)) * plotW;
    const y = baseY - (amount / maxVal) * plotH;
    return { month, amount, x, y };
  });

  const linePath = buildSmoothPath(points);
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${baseY} L ${points[0].x} ${baseY} Z`
      : "";

  const yTicks = [1, 0.5, 0].map((ratio) => ({
    value: Math.round(maxVal * ratio),
    y: baseY - ratio * plotH,
  }));

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-[#171717] sm:p-6 md:p-8">
      {/* Header + Mode Switch */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-neutral-400">
            Business overview
          </p>
          <h2 className="mt-1.5 text-xl font-light tracking-tight sm:text-2xl">
            Tổng quan doanh thu
          </h2>
        </div>

        <div className="inline-flex rounded-full border border-neutral-200 bg-neutral-100 p-0.5 text-[11px] font-medium dark:border-neutral-800 dark:bg-neutral-900">
          <button
            type="button"
            onClick={() => setMode("area")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 transition ${
              mode === "area"
                ? "bg-white text-neutral-950 shadow-xs dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            }`}
          >
            <TrendingUp size={12} /> Miền
          </button>
          <button
            type="button"
            onClick={() => setMode("bar")}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 transition ${
              mode === "bar"
                ? "bg-white text-neutral-950 shadow-xs dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            }`}
          >
            <BarChart3 size={12} /> Cột
          </button>
        </div>
      </div>

      {/* Summary Metric Strip */}
      <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="rounded-xl border border-neutral-100 bg-neutral-50/80 p-3 dark:border-neutral-800 dark:bg-[#121212]">
          <p className="text-[10px] uppercase tracking-[0.14em] text-neutral-400">Tổng hoàn tất</p>
          <p className="mt-1 truncate text-sm font-semibold sm:text-base">
            {loading ? "—" : `${totalRevenue.toLocaleString("vi-VN")}₫`}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-100 bg-neutral-50/80 p-3 dark:border-neutral-800 dark:bg-[#121212]">
          <p className="text-[10px] uppercase tracking-[0.14em] text-neutral-400">Giá trị TB/đơn</p>
          <p className="mt-1 truncate text-sm font-semibold sm:text-base">
            {loading ? "—" : `${avgOrderValue.toLocaleString("vi-VN")}₫`}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-100 bg-neutral-50/80 p-3 dark:border-neutral-800 dark:bg-[#121212]">
          <p className="text-[10px] uppercase tracking-[0.14em] text-neutral-400">
            Đỉnh {peakEntry ? `(T${peakEntry[0].slice(5)})` : ""}
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-emerald-600 dark:text-emerald-400 sm:text-base">
            {loading || !peakEntry ? "—" : `${peakEntry[1].toLocaleString("vi-VN")}₫`}
          </p>
        </div>
      </div>

      {/* Active Month Readout */}
      {activeEntry && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200/70 bg-neutral-50/50 px-3.5 py-2.5 text-xs dark:border-neutral-800 dark:bg-[#141414]">
          <span className="flex items-center gap-2 text-neutral-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {formatFullMonth(activeEntry[0])}
          </span>
          <span className="font-semibold text-neutral-900 dark:text-white">
            {activeEntry[1].toLocaleString("vi-VN")}₫
          </span>
        </div>
      )}

      {/* Chart Canvas */}
      <div className="mt-4">
        {entries.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-neutral-200 text-sm text-neutral-400 dark:border-neutral-800 sm:h-52">
            Chưa có dữ liệu doanh thu hoàn tất.
          </div>
        ) : mode === "area" ? (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-52 w-full min-w-[320px] select-none overflow-visible"
              role="img"
              aria-label="Biểu đồ doanh thu theo tháng"
            >
              <defs>
                <linearGradient id="hlRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines & Y Labels */}
              {yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={tick.y}
                    y2={tick.y}
                    stroke="currentColor"
                    strokeOpacity={idx === yTicks.length - 1 ? 0.14 : 0.08}
                    strokeDasharray={idx === yTicks.length - 1 ? undefined : "4 4"}
                  />
                  <text
                    x={padL - 8}
                    y={tick.y + 3}
                    textAnchor="end"
                    className="fill-neutral-400 text-[10px]"
                  >
                    {formatCompactVnd(tick.value)}
                  </text>
                </g>
              ))}

              {/* Area Fill */}
              {areaPath && <path d={areaPath} fill="url(#hlRevenueGrad)" />}

              {/* Smooth Curve */}
              {points.length > 1 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Active Vertical Guide */}
              {points[activeIndex] && (
                <line
                  x1={points[activeIndex].x}
                  x2={points[activeIndex].x}
                  y1={padT}
                  y2={baseY}
                  stroke="#10b981"
                  strokeOpacity="0.35"
                  strokeDasharray="3 3"
                />
              )}

              {/* Interactive Points & X Labels */}
              {points.map((pt, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <g
                    key={pt.month}
                    className="cursor-pointer"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    {/* Invisible hit zone for easy mobile tap */}
                    <rect
                      x={pt.x - 24}
                      y={padT}
                      width={48}
                      height={plotH + padB}
                      fill="transparent"
                    />
                    {isActive && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="9"
                        fill="#10b981"
                        fillOpacity="0.18"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? "5" : "3.5"}
                      className={
                        isActive
                          ? "fill-emerald-500 stroke-white stroke-2 dark:stroke-[#171717]"
                          : "fill-white stroke-emerald-500 stroke-2 dark:fill-[#171717]"
                      }
                    />
                    <text
                      x={pt.x}
                      y={svgH - 6}
                      textAnchor="middle"
                      className={`text-[10px] ${
                        isActive
                          ? "fill-neutral-900 font-semibold dark:fill-white"
                          : "fill-neutral-400"
                      }`}
                    >
                      T{pt.month.slice(5)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <div className="overflow-x-auto pt-2">
            <div className="flex h-48 min-w-[280px] items-end gap-2.5 border-b border-neutral-200 dark:border-neutral-800 sm:gap-4">
              {entries.map(([month, amount], idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={month}
                    type="button"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => setSelectedIdx(idx)}
                    className="group flex h-full flex-1 flex-col items-center justify-end gap-2 focus:outline-none"
                  >
                    <div
                      className={`w-full max-w-11 rounded-t-xl transition-all ${
                        isActive
                          ? "bg-emerald-500 shadow-sm shadow-emerald-500/25"
                          : "bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-800 dark:hover:bg-neutral-700"
                      }`}
                      style={{ height: `${Math.max(8, (amount / maxVal) * 100)}%` }}
                    />
                    <span
                      className={`text-[10px] ${
                        isActive
                          ? "font-semibold text-neutral-900 dark:text-white"
                          : "text-neutral-400"
                      }`}
                    >
                      T{month.slice(5)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Order Status Distribution Footer */}
      <div className="mt-6 border-t border-neutral-100 pt-4 dark:border-neutral-800">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="text-neutral-500">Tỷ lệ hoàn tất đơn hàng</span>
          <span className="font-semibold text-neutral-900 dark:text-white">{completionRate}%</span>
        </div>
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
          {totalOrders > 0 && (
            <>
              <div
                className="bg-emerald-500 transition-all"
                style={{ width: `${(completedOrders / totalOrders) * 100}%` }}
              />
              <div
                className="bg-amber-400 transition-all"
                style={{ width: `${(activeOrders / totalOrders) * 100}%` }}
              />
              <div
                className="bg-rose-400 transition-all"
                style={{ width: `${(cancelledOrders / totalOrders) * 100}%` }}
              />
            </>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-neutral-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Hoàn tất: {completedOrders}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Đang xử lý: {activeOrders}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" /> Đã hủy: {cancelledOrders}
          </span>
        </div>
      </div>
    </section>
  );
}
