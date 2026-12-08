"use client";

import { Truck, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function SiteBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const isVisible = sessionStorage.getItem("hyperlane-banner-hidden") !== "true";
    queueMicrotask(() => setVisible(isVisible));
  }, []);

  if (pathname.startsWith("/admin") || !visible) return null;

  return (
    <div className="relative z-40 flex min-h-10 items-center justify-center border-b border-neutral-800/60 bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 px-10 py-2 text-center text-xs text-neutral-200 dark:border-neutral-200/20 dark:from-neutral-100 dark:via-white dark:to-neutral-100 dark:text-neutral-900">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-400 dark:bg-amber-500/15 dark:text-amber-600">
          <Truck size={12} />
          Freeship
        </span>
        <span className="tracking-wide">
          Miễn phí vận chuyển cho đơn hàng từ <strong className="font-semibold text-white dark:text-black">500.000₫</strong>
        </span>
        <Link
          href="/sanpham"
          className="hidden text-[11px] font-medium text-amber-400 underline underline-offset-4 transition hover:opacity-80 dark:text-amber-600 sm:inline"
        >
          Mua sắm ngay →
        </Link>
      </div>
      <button
        type="button"
        aria-label="Đóng thông báo"
        onClick={() => {
          sessionStorage.setItem("hyperlane-banner-hidden", "true");
          setVisible(false);
        }}
        className="absolute right-4 rounded-full p-1 opacity-70 transition hover:bg-white/15 hover:opacity-100 dark:hover:bg-black/10"
      >
        <X size={14} />
      </button>
    </div>
  );
}
