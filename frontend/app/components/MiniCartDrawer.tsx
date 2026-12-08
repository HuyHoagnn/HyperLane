"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { AppDispatch, RootState } from "../store/store";
import { closeCartDrawer, removeFromCart, updateQuantity } from "../store/cartSlice";
import { useToast } from "../context/ToastContext";
import { formatPrice } from "@/utils/formatPrice";

const FREE_SHIPPING_THRESHOLD = 500000;
const STANDARD_SHIPPING_FEE = 30000;

export default function MiniCartDrawer() {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { showToast } = useToast();
  const { items, drawerOpen } = useSelector((state: RootState) => state.cart);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dispatch(closeCartDrawer());
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen, dispatch]);

  if (pathname?.startsWith("/admin") || !drawerOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShipProgress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const shippingFee = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;

  const handleCheckout = () => {
    dispatch(closeCartDrawer());
    const savedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (!savedUser || savedUser === "undefined" || !token) {
      showToast("Vui lòng đăng nhập để tiến hành thanh toán", "info");
      router.push("/login");
      return;
    }
    router.push("/checkout");
  };

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity"
        onClick={() => dispatch(closeCartDrawer())}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Túi mua sắm"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white text-neutral-950 shadow-2xl dark:bg-[#141414] dark:text-neutral-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={18} strokeWidth={1.6} />
            <h2 className="text-sm font-medium uppercase tracking-[0.22em]">
              Túi mua sắm ({totalCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dispatch(closeCartDrawer())}
            aria-label="Đóng giỏ hàng"
            className="rounded-full p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-black dark:hover:bg-neutral-800 dark:hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        <div className="border-b border-neutral-200 bg-neutral-50 px-6 py-3.5 dark:border-neutral-800 dark:bg-[#1a1a1a]">
          <div className="mb-2 flex items-center gap-2 text-xs">
            <Truck size={15} className={remainingForFreeShip === 0 && subtotal > 0 ? "text-emerald-600" : "text-neutral-500"} />
            {subtotal === 0 ? (
              <span className="text-neutral-600 dark:text-neutral-400">
                Miễn phí vận chuyển cho đơn hàng từ <strong>{formatPrice(FREE_SHIPPING_THRESHOLD)}₫</strong>
              </span>
            ) : remainingForFreeShip > 0 ? (
              <span className="text-neutral-700 dark:text-neutral-300">
                Mua thêm <strong>{formatPrice(remainingForFreeShip)}₫</strong> để được <strong>Freeship</strong>
              </span>
            ) : (
              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                Chúc mừng! Đơn hàng của bạn được Miễn phí vận chuyển
              </span>
            )}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                remainingForFreeShip === 0 && subtotal > 0
                  ? "bg-emerald-600"
                  : "bg-black dark:bg-white"
              }`}
              style={{ width: `${freeShipProgress}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag size={40} strokeWidth={1.2} className="mb-4 text-neutral-300 dark:text-neutral-600" />
              <p className="text-base font-light">Túi mua sắm của bạn đang trống</p>
              <p className="mt-2 text-xs text-neutral-500">
                Khám phá các thiết kế mới nhất từ HyperLane.
              </p>
              <Link
                href="/sanpham"
                onClick={() => dispatch(closeCartDrawer())}
                className="mt-6 bg-black px-7 py-3 text-xs uppercase tracking-[0.18em] text-white transition hover:bg-neutral-800 dark:bg-white dark:text-black"
              >
                Khám phá ngay
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4 first:pt-0">
                  <img
                    src={item.thumbnail || "/placeholder-product.svg"}
                    alt={item.name}
                    className="h-24 w-20 shrink-0 rounded-lg bg-neutral-100 object-cover dark:bg-neutral-800"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {[item.color, item.size].filter(Boolean).join(" / ")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => dispatch(removeFromCart(item.id))}
                        aria-label={`Xóa ${item.name}`}
                        className="p-1 text-neutral-400 transition hover:text-red-500"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-md border border-neutral-200 dark:border-neutral-700">
                        <button
                          type="button"
                          onClick={() =>
                            dispatch(updateQuantity({ id: item.id, quantity: item.quantity - 1 }))
                          }
                          disabled={item.quantity <= 1}
                          aria-label="Giảm số lượng"
                          className="p-1.5 text-neutral-600 transition hover:text-black disabled:opacity-35 dark:text-neutral-300"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-7 text-center text-xs font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            dispatch(updateQuantity({ id: item.id, quantity: item.quantity + 1 }))
                          }
                          disabled={item.quantity >= item.stock}
                          aria-label="Tăng số lượng"
                          className="p-1.5 text-neutral-600 transition hover:text-black disabled:opacity-35 dark:text-neutral-300"
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <span className="text-sm font-medium">
                        {formatPrice(item.price * item.quantity)}₫
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-neutral-200 bg-white px-6 py-5 dark:border-neutral-800 dark:bg-[#141414]">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-neutral-500">
                <span>Tạm tính</span>
                <span>{formatPrice(subtotal)}₫</span>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span>Vận chuyển dự kiến</span>
                <span>{shippingFee === 0 ? "Miễn phí" : `${formatPrice(shippingFee)}₫`}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-medium dark:border-neutral-800">
                <span>Tổng cộng</span>
                <span>{formatPrice(subtotal + shippingFee)}₫</span>
              </div>
            </div>

            <div className="mt-5 grid gap-2.5">
              <button
                type="button"
                onClick={handleCheckout}
                className="w-full bg-black py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-white transition hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
              >
                Thanh toán ngay
              </button>
              <Link
                href="/cart"
                onClick={() => dispatch(closeCartDrawer())}
                className="w-full border border-neutral-300 py-3 text-center text-xs uppercase tracking-[0.18em] transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
              >
                Xem túi mua sắm
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
