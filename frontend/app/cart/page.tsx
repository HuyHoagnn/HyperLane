"use client";

import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "../store/store";
import { removeFromCart, updateQuantity } from "../store/cartSlice";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import { useToast } from "../context/ToastContext";
import { formatPrice } from "@/utils/formatPrice";

const FREE_SHIPPING_THRESHOLD = 500000;
const STANDARD_SHIPPING_FEE = 30000;

export default function CartPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [loading, setLoading] =
    useState(true);

  const dispatch = useDispatch<AppDispatch>();
  const cart = useSelector((state: RootState) => state.cart.items);

  useEffect(() => {
    const user =
      localStorage.getItem("user");

    if (user && user !== "undefined") {
      try {
        if (JSON.parse(user).role === "admin") {
          router.replace("/admin");
          return;
        }
      } catch {
        localStorage.removeItem("user");
      }
    }

    queueMicrotask(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        Đang tải giỏ hàng...
      </div>
    );
  }
  const subtotal = cart.reduce(
    (sum, item) =>
      sum + item.price * item.quantity,
    0
  );
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShipProgress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const total = subtotal + shippingFee;

  const handleCheckout = () => {
    const savedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (!savedUser || savedUser === "undefined" || !token) {
      showToast("Vui lòng đăng nhập để tiến hành thanh toán", "info");
      router.push("/login");
      return;
    }
    router.push("/checkout");
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-white px-8">
        <h1 className="text-5xl font-light tracking-[0.15em] uppercase mb-6">
          Giỏ hàng trống
        </h1>

        <p className="text-neutral-500 mb-10 tracking-wide">
          Túi mua sắm của bạn đang chờ sẵn.
        </p>

        <Link
          href="/sanpham"
          className="bg-black text-white px-10 py-4 uppercase text-sm tracking-[0.2em]"
        >
          Tiếp Tục Mua Sắm
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 sm:px-6 md:px-8 md:py-16">
      <h1 className="text-2xl sm:text-4xl md:text-5xl font-light uppercase tracking-[0.14em] sm:tracking-[0.18em] mb-8 md:mb-14">
        Túi Mua Sắm Của Bạn
      </h1>

      <div className="grid lg:grid-cols-3 gap-8 lg:gap-14">
        {/* Danh sách sản phẩm */}
        <div className="lg:col-span-2 space-y-6 md:space-y-8">
          {cart.map((item) => (
            <div
              key={item.id}
              className="flex gap-4 sm:gap-6 md:gap-8 border-b border-neutral-200 dark:border-neutral-800 pb-6 md:pb-8"
            >
              <img
                src={item.thumbnail || "/placeholder-product.svg"}
                alt={item.name}
                className="w-24 h-32 sm:w-36 sm:h-48 md:w-44 md:h-56 shrink-0 rounded-xl object-cover bg-neutral-100 dark:bg-neutral-800"
              />

              <div className="min-w-0 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base sm:text-xl md:text-2xl font-light leading-snug line-clamp-2">
                      {item.name}
                    </h2>
                    <button
                      onClick={() => dispatch(removeFromCart(item.id))}
                      className="shrink-0 text-xs sm:text-sm text-red-500 hover:underline"
                    >
                      Xóa
                    </button>
                  </div>

                  <p className="uppercase tracking-[0.12em] text-xs sm:text-sm text-neutral-500 mt-1.5 sm:mt-2.5">
                    {item.color} / {item.size}
                  </p>

                  <p className="text-base sm:text-xl font-medium mt-2.5 sm:mt-4">
                    {formatPrice(item.price)}₫
                  </p>
                  <p className={`mt-1 text-xs sm:text-sm ${item.stock <= 10 ? "text-orange-500" : "text-neutral-500"}`}>
                    Còn {item.stock} sản phẩm
                  </p>
                </div>

                <div className="flex items-center gap-3 sm:gap-4 mt-4 sm:mt-6">
                  <button
                    onClick={() =>
                      dispatch(updateQuantity({ id: item.id, quantity: item.quantity - 1 }))
                    }
                    disabled={item.quantity <= 1}
                    className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg border border-neutral-300 dark:border-neutral-700 disabled:opacity-40"
                  >
                    −
                  </button>

                  <span className="w-7 text-center text-sm font-medium">
                    {item.quantity}
                  </span>

                  <button
                    onClick={() =>
                      dispatch(updateQuantity({ id: item.id, quantity: item.quantity + 1 }))
                    }
                    className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg border border-neutral-300 dark:border-neutral-700 disabled:opacity-40"
                    disabled={item.quantity >= item.stock}
                    title={item.quantity >= item.stock ? "Đã đạt số lượng tồn kho" : "Tăng số lượng"}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tổng đơn hàng */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 sm:p-8 md:p-10 h-fit lg:sticky lg:top-28">
          <h2 className="text-2xl font-light uppercase mb-6">
            Đơn Hàng Của Bạn
          </h2>

          <div className="mb-6 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-[#181818]">
            <div className="mb-2 flex items-center gap-2 text-xs">
              <Truck size={15} className={remainingForFreeShip === 0 ? "text-emerald-600" : "text-neutral-500"} />
              {remainingForFreeShip > 0 ? (
                <span>
                  Mua thêm <strong>{formatPrice(remainingForFreeShip)}₫</strong> để được <strong>Freeship</strong>
                </span>
              ) : (
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  Bạn đã đạt điều kiện Miễn phí vận chuyển!
                </span>
              )}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  remainingForFreeShip === 0 ? "bg-emerald-600" : "bg-black dark:bg-white"
                }`}
                style={{ width: `${freeShipProgress}%` }}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between">
              <span>Tạm tính</span>
              <span>
                {formatPrice(subtotal)}₫
              </span>
            </div>

            <div className="flex justify-between">
              <span>Vận chuyển</span>
              <span>{shippingFee === 0 ? "Miễn phí" : `${formatPrice(shippingFee)}₫`}</span>
            </div>
          </div>

          <div className="border-t mt-6 pt-6 flex justify-between text-xl font-semibold">
            <span>Tổng cộng</span>
            <span>
              {formatPrice(total)}₫
            </span>
          </div>

          <button
            onClick={handleCheckout}
            className="w-full mt-8 bg-black text-white py-4 text-xs uppercase tracking-[0.2em] transition hover:bg-neutral-800 dark:bg-white dark:text-black"
          >
            Thanh Toán
          </button>

          <Link
            href="/sanpham"
            className="block text-center mt-5 text-sm"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    </div>
  );
}