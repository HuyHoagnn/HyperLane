"use client";

import Link from "next/link";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[75vh] flex-col items-center justify-center bg-white px-6 text-center text-neutral-900 dark:bg-[#111] dark:text-neutral-100">
      <p className="text-[11px] uppercase tracking-[0.4em] text-neutral-500">HyperLane / Error</p>
      <h1 className="mt-4 text-4xl font-light tracking-tight md:text-5xl">Đã có lỗi xảy ra</h1>
      <p className="mt-4 max-w-md text-sm leading-7 text-neutral-500">
        Hệ thống gặp sự cố tạm thời khi tải trang này. Bạn có thể thử tải lại hoặc quay về trang chủ.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="bg-black px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-white transition hover:bg-neutral-800 dark:bg-white dark:text-black"
        >
          Thử lại
        </button>
        <Link
          href="/"
          className="border border-neutral-300 px-8 py-3.5 text-xs uppercase tracking-[0.2em] transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
        >
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}
