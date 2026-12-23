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
  const chartEntries = Object.entries(monthlyRevenue).slice(-8);
  const chartMax = Math.max(...chartEntries.map(([, amount]) => amount), 1);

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
          <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-[#171717] sm:p-6 md:p-8">
            <div className="mb-6 flex items-end justify-between gap-3 sm:mb-8">
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-neutral-400">
                  Business overview
                </p>
                <h2 className="mt-1.5 text-xl font-light sm:text-2xl">Doanh thu theo tháng</h2>
              </div>
              <span className="text-xs text-neutral-400">8 tháng gần nhất</span>
            </div>
            {chartEntries.length === 0 ? (
              <div className="flex h-48 items-center justify-center text-sm text-neutral-400 sm:h-56">
                Chưa có dữ liệu doanh thu.
              </div>
            ) : (
              <div className="overflow-x-auto pb-1">
                <div className="flex h-48 min-w-[280px] items-end gap-2.5 border-b border-neutral-200 dark:border-neutral-800 sm:h-56 sm:gap-3">
                  {chartEntries.map(([month, amount]) => (
                    <div
                      key={month}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-2.5"
                    >
                      <div
                        className="relative w-full max-w-12 rounded-t-lg bg-neutral-900 transition-all group-hover:bg-neutral-600 dark:bg-white dark:group-hover:bg-neutral-300"
                        style={{ height: `${Math.max(6, (amount / chartMax) * 100)}%` }}
                      >
                        <span className="absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-[10px] text-white shadow-sm group-hover:block dark:bg-white dark:text-black">
                          {amount.toLocaleString("vi-VN")}₫
                        </span>
                      </div>
                      <span className="text-[10px] text-neutral-500">T{month.slice(5)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-4 flex items-center justify-between text-xs text-neutral-500 sm:mt-5">
              <span>Tổng doanh thu hoàn tất</span>
              <strong className="font-semibold text-neutral-900 dark:text-white">
                {revenue.toLocaleString("vi-VN")}₫
              </strong>
            </div>
          </section>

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
