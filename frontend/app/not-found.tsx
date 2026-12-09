import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[75vh] flex-col items-center justify-center bg-white px-6 text-center text-neutral-900 dark:bg-[#111] dark:text-neutral-100">
      <p className="text-[11px] uppercase tracking-[0.4em] text-neutral-500">HyperLane / 404</p>
      <h1 className="mt-4 text-5xl font-light tracking-tight md:text-7xl">Không tìm thấy trang</h1>
      <p className="mt-5 max-w-md text-sm leading-7 text-neutral-500">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển. Hãy quay lại khám phá bộ sưu tập mới nhất của HyperLane.
      </p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="bg-black px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-white transition hover:bg-neutral-800 dark:bg-white dark:text-black"
        >
          Về trang chủ
        </Link>
        <Link
          href="/sanpham"
          className="border border-neutral-300 px-8 py-3.5 text-xs uppercase tracking-[0.2em] transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
        >
          Xem sản phẩm
        </Link>
      </div>
    </main>
  );
}
