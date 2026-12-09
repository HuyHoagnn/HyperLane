import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Phương thức thanh toán | HyperLane",
  description: "Thông tin các phương thức thanh toán an toàn tại HyperLane: COD và Stripe online.",
};

export default function PaymentGuidePage() {
  return (
    <main className="min-h-screen bg-white text-neutral-900 dark:bg-[#111] dark:text-neutral-100">
      <div className="mx-auto max-w-4xl px-6 py-14 md:px-10 md:py-20">
        <div className="border-b border-neutral-200 pb-8 dark:border-neutral-800">
          <p className="mb-3 text-[11px] uppercase tracking-[0.35em] text-neutral-500">HyperLane / Payment</p>
          <h1 className="text-4xl font-light tracking-tight md:text-5xl">Phương thức thanh toán</h1>
        </div>

        <div className="mt-10 space-y-6">
          <section className="rounded-2xl border border-neutral-200 p-6 dark:border-neutral-800">
            <p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">01 / COD</p>
            <h2 className="mt-2 text-2xl font-light">Thanh toán khi nhận hàng (COD)</h2>
            <p className="mt-3 text-sm leading-7 text-neutral-600 dark:text-neutral-400">
              Bạn thanh toán trực tiếp bằng tiền mặt hoặc chuyển khoản cho nhân viên giao hàng sau khi nhận và kiểm tra ngoại quan gói hàng.
            </p>
          </section>

          <section className="rounded-2xl border border-neutral-200 p-6 dark:border-neutral-800">
            <p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">02 / Online</p>
            <h2 className="mt-2 text-2xl font-light">Thanh toán trực tuyến qua Stripe</h2>
            <p className="mt-3 text-sm leading-7 text-neutral-600 dark:text-neutral-400">
              Hỗ trợ thẻ Visa, Mastercard, JCB và các phương thức thẻ quốc tế thông qua cổng thanh toán bảo mật Stripe. Giao dịch được mã hóa SSL và xác nhận tự động ngay khi hoàn tất.
            </p>
          </section>
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link
            href="/sanpham"
            className="bg-black px-7 py-3 text-xs uppercase tracking-[0.18em] text-white dark:bg-white dark:text-black"
          >
            Khám phá sản phẩm
          </Link>
          <Link
            href="/policy/refund"
            className="border border-neutral-300 px-7 py-3 text-xs uppercase tracking-[0.18em] dark:border-neutral-700"
          >
            Chính sách hoàn tiền
          </Link>
        </div>
      </div>
    </main>
  );
}
