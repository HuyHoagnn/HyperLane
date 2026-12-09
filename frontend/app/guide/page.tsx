import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Hướng dẫn mua hàng | HyperLane",
  description: "Hướng dẫn chi tiết 4 bước mua sắm trực tuyến tại HyperLane.",
};

const STEPS = [
  {
    num: "01",
    title: "Chọn sản phẩm & kích cỡ",
    desc: "Duyệt bộ sưu tập tại mục Sản phẩm, lọc theo danh mục, size, màu sắc hoặc mức giá. Bạn có thể chọn nhanh size ngay trên thẻ sản phẩm hoặc xem bảng quy đổi size ở trang chi tiết.",
  },
  {
    num: "02",
    title: "Kiểm tra túi mua sắm",
    desc: "Mở Mini-Cart ở góc phải hoặc vào trang Giỏ hàng để điều chỉnh số lượng và theo dõi tiến trình đạt ưu đãi Miễn phí vận chuyển từ 500.000₫.",
  },
  {
    num: "03",
    title: "Nhập địa chỉ & áp dụng mã giảm giá",
    desc: "Đăng nhập tài khoản, điền thông tin nhận hàng, nhập mã khuyến mãi (nếu có) và chọn phương thức thanh toán COD hoặc Stripe online.",
  },
  {
    num: "04",
    title: "Theo dõi tiến trình đơn hàng",
    desc: "Sau khi xác nhận đặt hàng, bạn có thể theo dõi trạng thái xử lý và giao hàng trực tiếp trong trang Hồ sơ cá nhân (/profile).",
  },
];

export default function GuidePage() {
  return (
    <main className="min-h-screen bg-white text-neutral-900 dark:bg-[#111] dark:text-neutral-100">
      <div className="mx-auto max-w-4xl px-6 py-14 md:px-10 md:py-20">
        <div className="border-b border-neutral-200 pb-8 dark:border-neutral-800">
          <p className="mb-3 text-[11px] uppercase tracking-[0.35em] text-neutral-500">HyperLane / Shopping Guide</p>
          <h1 className="text-4xl font-light tracking-tight md:text-5xl">Hướng dẫn mua hàng</h1>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {STEPS.map((step) => (
            <div key={step.num} className="rounded-2xl border border-neutral-200 p-6 dark:border-neutral-800">
              <p className="text-xs font-medium tracking-[0.2em] text-neutral-400">{step.num}</p>
              <h2 className="mt-3 text-xl font-light">{step.title}</h2>
              <p className="mt-3 text-sm leading-7 text-neutral-600 dark:text-neutral-400">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12">
          <Link
            href="/sanpham"
            className="inline-block bg-black px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-white dark:bg-white dark:text-black"
          >
            Bắt đầu mua sắm ngay
          </Link>
        </div>
      </div>
    </main>
  );
}
