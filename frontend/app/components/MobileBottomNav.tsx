"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Heart, Home, LayoutGrid, ShoppingBag, User } from "lucide-react";
import { AppDispatch, RootState } from "../store/store";
import { openCartDrawer } from "../store/cartSlice";
import { useWishlist } from "../context/WishlistContext";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const dispatch = useDispatch<AppDispatch>();
  const cart = useSelector((state: RootState) => state.cart.items);
  const { wishlistIds } = useWishlist();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      const savedUser = localStorage.getItem("user");
      const token = localStorage.getItem("token");
      if (!savedUser || savedUser === "undefined" || !token) {
        setLoggedIn(false);
        setUserRole(null);
        return;
      }
      try {
        const parsed = JSON.parse(savedUser);
        setLoggedIn(true);
        setUserRole(parsed?.role || "user");
      } catch {
        setLoggedIn(false);
        setUserRole(null);
      }
    };
    queueMicrotask(syncAuth);
    window.addEventListener("userChanged", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("userChanged", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, [pathname]);

  // Hide on admin, checkout, and product detail pages (where sticky Buy bar lives)
  const isHidden =
    !pathname ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/sanpham/") ||
    userRole === "admin";

  if (isHidden) return null;

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const accountHref = loggedIn ? "/profile" : "/login";

  return (
    <nav
      aria-label="Điều hướng di động"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-neutral-200 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-[#141414]/95 md:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition ${
            pathname === "/"
              ? "text-black dark:text-white"
              : "text-neutral-500 dark:text-neutral-400"
          }`}
        >
          <Home size={20} strokeWidth={pathname === "/" ? 2.2 : 1.7} />
          <span>Trang chủ</span>
        </Link>

        <Link
          href="/sanpham"
          className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition ${
            pathname === "/sanpham"
              ? "text-black dark:text-white"
              : "text-neutral-500 dark:text-neutral-400"
          }`}
        >
          <LayoutGrid size={20} strokeWidth={pathname === "/sanpham" ? 2.2 : 1.7} />
          <span>Sản phẩm</span>
        </Link>

        <Link
          href="/wishlist"
          className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition ${
            pathname === "/wishlist"
              ? "text-black dark:text-white"
              : "text-neutral-500 dark:text-neutral-400"
          }`}
        >
          <div className="relative">
            <Heart size={20} strokeWidth={pathname === "/wishlist" ? 2.2 : 1.7} />
            {wishlistIds.length > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-semibold text-white">
                {wishlistIds.length}
              </span>
            )}
          </div>
          <span>Yêu thích</span>
        </Link>

        <button
          type="button"
          onClick={() => dispatch(openCartDrawer())}
          className="relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-neutral-500 transition hover:text-black dark:text-neutral-400 dark:hover:text-white"
        >
          <div className="relative">
            <ShoppingBag size={20} strokeWidth={1.7} />
            {totalItems > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-black px-1 text-[9px] font-semibold text-white dark:bg-white dark:text-black">
                {totalItems}
              </span>
            )}
          </div>
          <span>Giỏ hàng</span>
        </button>

        <Link
          href={accountHref}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition ${
            pathname === "/profile" || pathname === "/login"
              ? "text-black dark:text-white"
              : "text-neutral-500 dark:text-neutral-400"
          }`}
        >
          <User size={20} strokeWidth={pathname === "/profile" || pathname === "/login" ? 2.2 : 1.7} />
          <span>{loggedIn ? "Tài khoản" : "Đăng nhập"}</span>
        </Link>
      </div>
    </nav>
  );
}
