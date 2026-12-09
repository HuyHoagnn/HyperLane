import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type PolicyContent = {
  eyebrow: string;
  title: string;
  updatedAt: string;
  sections: Array<{ heading: string; body: string[] }>;
};

const POLICIES: Record<string, PolicyContent> = {
  privacy: {
    eyebrow: "HyperLane / Privacy Policy",
    title: "Chính sách bảo mật",
    updatedAt: "Cập nhật lần cuối: 2026",
    sections: [
      {
        heading: "1. Thông tin chúng tôi thu thập",
        body: [
          "HyperLane chỉ thu thập các thông tin cần thiết để xử lý đơn hàng và chăm sóc khách hàng: họ tên, email, số điện thoại, địa chỉ nhận hàng và lịch sử giao dịch.",
          "Thông tin thẻ thanh toán trực tuyến được xử lý trực tiếp qua cổng thanh toán Stripe chuẩn PCI-DSS; HyperLane không lưu trữ số thẻ hay mã CVV của bạn.",
        ],
      },
      {
        heading: "2. Mục đích sử dụng",
        body: [
          "Xác nhận, đóng gói và giao đơn hàng đến đúng địa chỉ bạn yêu cầu.",
          "Hỗ trợ đổi trả, bảo hành sản phẩm và gửi thông báo trạng thái đơn hàng.",
        ],
      },
      {
        heading: "3. Cam kết bảo vệ dữ liệu",
        body: [
          "Chúng tôi không bán, trao đổi hoặc chia sẻ dữ liệu cá nhân của khách hàng cho bên thứ ba ngoại trừ đơn vị vận chuyển và cổng thanh toán phục vụ trực tiếp đơn hàng của bạn.",
        ],
      },
    ],
  },
  refund: {
    eyebrow: "HyperLane / Return & Exchange",
    title: "Chính sách đổi trả & hoàn tiền",
    updatedAt: "Áp dụng cho toàn bộ đơn hàng HyperLane",
    sections: [
      {
        heading: "1. Thời hạn đổi trả 30 ngày",
        body: [
          "Khách hàng được đổi size, đổi mẫu hoặc hoàn tiền trong vòng 30 ngày kể từ ngày nhận hàng.",
          "Sản phẩm đổi trả cần còn nguyên tem mác, chưa qua sử dụng, chưa giặt ủi và không có mùi lạ.",
        ],
      },
      {
        heading: "2. Miễn phí đổi size lần đầu",
        body: [
          "HyperLane hỗ trợ đổi size miễn phí cho đơn hàng đầu tiên nếu sản phẩm không vừa form dáng mong muốn.",
        ],
      },
      {
        heading: "3. Quy trình hoàn tiền",
        body: [
          "Đơn hàng hủy trước khi giao hoặc hoàn trả hợp lệ sẽ được xử lý hoàn tiền trong vòng 3–5 ngày làm việc qua phương thức thanh toán ban đầu.",
        ],
      },
    ],
  },
  shipping: {
    eyebrow: "HyperLane / Shipping Policy",
    title: "Chính sách vận chuyển",
    updatedAt: "Giao hàng toàn quốc",
    sections: [
      {
        heading: "1. Phí vận chuyển",
        body: [
          "Miễn phí vận chuyển toàn quốc cho mọi đơn hàng có giá trị từ 500.000₫ trở lên.",
          "Đơn hàng dưới 500.000₫ áp dụng mức phí giao hàng tiêu chuẩn đồng giá 30.000₫.",
        ],
      },
      {
        heading: "2. Thời gian giao hàng dự kiến",
        body: [
          "Nội thành TP.HCM & Hà Nội: 1 – 2 ngày làm việc.",
          "Các tỉnh thành khác trên toàn quốc: 2 – 4 ngày làm việc.",
        ],
      },
      {
        heading: "3. Kiểm tra hàng khi nhận",
        body: [
          "Quý khách được quyền đồng kiểm ngoại quan gói hàng và số lượng sản phẩm trước khi thanh toán cho shipper.",
        ],
      },
    ],
  },
  terms: {
    eyebrow: "HyperLane / Terms of Service",
    title: "Điều khoản sử dụng",
    updatedAt: "Hiệu lực từ 2026",
    sections: [
      {
        heading: "1. Tài khoản người dùng",
        body: [
          "Khách hàng có trách nhiệm bảo mật thông tin đăng nhập tài khoản cá nhân và đảm bảo thông tin đặt hàng chính xác.",
        ],
      },
      {
        heading: "2. Giá bán & Khuyến mãi",
        body: [
          "Giá sản phẩm hiển thị đã bao gồm thuế VAT. Mã giảm giá chỉ áp dụng trong thời hạn hiệu lực và không quy đổi thành tiền mặt.",
        ],
      },
      {
        heading: "3. Sở hữu trí tuệ",
        body: [
          "Toàn bộ hình ảnh, thiết kế, nội dung và nhãn hiệu trên website thuộc quyền sở hữu của HyperLane.",
        ],
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(POLICIES).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) return { title: "Chính sách | HyperLane" };
  return {
    title: `${policy.title} | HyperLane`,
    description: policy.sections[0]?.body[0] || policy.title,
  };
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();

  return (
    <main className="min-h-screen bg-white text-neutral-900 dark:bg-[#111] dark:text-neutral-100">
      <div className="mx-auto max-w-4xl px-6 py-14 md:px-10 md:py-20">
        <div className="border-b border-neutral-200 pb-8 dark:border-neutral-800">
          <p className="mb-3 text-[11px] uppercase tracking-[0.35em] text-neutral-500">
            {policy.eyebrow}
          </p>
          <h1 className="text-4xl font-light tracking-tight md:text-5xl">{policy.title}</h1>
          <p className="mt-4 text-xs text-neutral-500">{policy.updatedAt}</p>
        </div>

        <div className="mt-10 space-y-10">
          {policy.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-xl font-light">{section.heading}</h2>
              {section.body.map((paragraph, idx) => (
                <p key={idx} className="text-sm leading-7 text-neutral-600 dark:text-neutral-400">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap gap-3 border-t border-neutral-200 pt-8 dark:border-neutral-800">
          <Link
            href="/sanpham"
            className="bg-black px-6 py-3 text-xs uppercase tracking-[0.18em] text-white transition hover:bg-neutral-800 dark:bg-white dark:text-black"
          >
            Tiếp tục mua sắm
          </Link>
          <Link
            href="/contact"
            className="border border-neutral-300 px-6 py-3 text-xs uppercase tracking-[0.18em] transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
          >
            Liên hệ hỗ trợ
          </Link>
        </div>
      </div>
    </main>
  );
}
