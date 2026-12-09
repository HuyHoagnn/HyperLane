import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Trung tâm hỗ trợ | HyperLane",
  description: "Câu hỏi thường gặp và kênh hỗ trợ khách hàng của HyperLane.",
};

const FAQS = [
  {
    q: "Làm sao để chọn đúng size quần áo tại HyperLane?",
    a: "Tại mỗi trang chi tiết sản phẩm đều có nút 'Hướng dẫn chọn size' kèm công cụ gợi ý size theo chiều cao và cân nặng của bạn.",
  },
  {
    q: "Đơn hàng bao nhiêu thì được miễn phí vận chuyển?",
    a: "Tất cả đơn hàng từ 500.000₫ trở lên đều được miễn phí vận chuyển toàn quốc. Đơn dưới 500.000₫ có phí vận chuyển đồng giá 30.000₫.",
  },
  {
    q: "Tôi có thể hủy đơn hàng sau khi đặt không?",
    a: "Bạn có thể hủy trực tiếp đơn hàng đang ở trạng thái 'Chờ xác nhận' hoặc 'Đã xác nhận' ngay trong trang Hồ sơ cá nhân (/profile).",
  },
  {
    q: "HyperLane hỗ trợ đổi size trong bao lâu?",
    a: "HyperLane hỗ trợ đổi size hoặc đổi mẫu trong vòng 30 ngày kể từ ngày nhận hàng với sản phẩm còn nguyên tem mác.",
  },
];

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-white text-neutral-900 dark:bg-[#111] dark:text-neutral-100">
      <div className="mx-auto max-w-4xl px-6 py-14 md:px-10 md:py-20">
        <div className="border-b border-neutral-200 pb-8 dark:border-neutral-800">
          <p className="mb-3 text-[11px] uppercase tracking-[0.35em] text-neutral-500">HyperLane / Help Center</p>
          <h1 className="text-4xl font-light tracking-tight md:text-5xl">Trung tâm hỗ trợ</h1>
          <p className="mt-4 text-sm text-neutral-500">
            Giải đáp nhanh các thắc mắc phổ biến về đặt hàng, vận chuyển và đổi trả.
          </p>
        </div>

        <div className="mt-10 divide-y divide-neutral-200 border-b border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
          {FAQS.map((item) => (
            <details key={item.q} className="py-5">
              <summary className="cursor-pointer text-base font-medium">{item.q}</summary>
              <p className="mt-3 text-sm leading-7 text-neutral-600 dark:text-neutral-400">{item.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-neutral-200 bg-neutral-50 p-7 dark:border-neutral-800 dark:bg-[#171717]">
          <h2 className="text-xl font-light">Vẫn cần hỗ trợ thêm?</h2>
          <p className="mt-2 text-sm text-neutral-500">
            Đội ngũ chăm sóc khách hàng của HyperLane luôn sẵn sàng hỗ trợ bạn từ 8:00 – 22:00 mỗi ngày.
          </p>
          <Link
            href="/contact"
            className="mt-5 inline-block bg-black px-6 py-3 text-xs uppercase tracking-[0.18em] text-white dark:bg-white dark:text-black"
          >
            Gửi yêu cầu hỗ trợ
          </Link>
        </div>
      </div>
    </main>
  );
}
