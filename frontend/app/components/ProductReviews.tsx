"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Star } from "lucide-react";

type ReviewItem = {
  id: number | string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: string;
};

export default function ProductReviews({ productId }: { productId: number | string }) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE}/api/reviews?productId=${encodeURIComponent(String(productId))}`,
        { cache: "no-store" }
      );
      if (!response.ok) return;
      const data = await response.json();
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setAverageRating(Number(data.averageRating) || 0);
      setTotalReviews(Number(data.totalReviews) || 0);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    queueMicrotask(() => {
      setIsLoggedIn(Boolean(localStorage.getItem("token")));
      void loadReviews();
    });
  }, [loadReviews]);

  const breakdown = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
      counts[star] = (counts[star] || 0) + 1;
    });
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      percent: totalReviews ? Math.round((counts[star] / totalReviews) * 100) : 0,
    }));
  }, [reviews, totalReviews]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) {
      setNotice("Vui lòng đăng nhập để gửi đánh giá.");
      return;
    }
    setSubmitting(true);
    setNotice("");
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId: Number(productId), rating, comment }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setNotice(data.message || "Không thể gửi đánh giá.");
        return;
      }
      setComment("");
      setRating(5);
      setNotice("Cảm ơn bạn đã đánh giá sản phẩm!");
      await loadReviews();
    } catch {
      setNotice("Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl border-t border-neutral-200 px-6 py-16 dark:border-neutral-800 md:px-10 md:py-20">
      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="mb-3 text-[11px] uppercase tracking-[0.35em] text-neutral-500">Customer Reviews</p>
          <h2 className="text-3xl font-light md:text-4xl">Đánh giá sản phẩm</h2>
        </div>
        <p className="text-sm text-neutral-500">{totalReviews} lượt đánh giá</p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
        {/* Summary + Form */}
        <div className="space-y-8">
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-[#171717]">
            <div className="flex items-center gap-5">
              <div className="text-center">
                <p className="text-4xl font-light">{averageRating > 0 ? averageRating.toFixed(1) : "0.0"}</p>
                <div className="mt-1.5 flex justify-center gap-0.5 text-amber-500">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} size={14} fill={s <= Math.round(averageRating) ? "currentColor" : "none"} />
                  ))}
                </div>
                <p className="mt-1 text-xs text-neutral-500">{totalReviews} đánh giá</p>
              </div>
              <div className="flex-1 space-y-2">
                {breakdown.map((row) => (
                  <div key={row.star} className="flex items-center gap-2 text-xs">
                    <span className="w-6 text-neutral-500">{row.star}★</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                      <div className="h-full rounded-full bg-black dark:bg-white" style={{ width: `${row.percent}%` }} />
                    </div>
                    <span className="w-7 text-right text-neutral-500">{row.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200 p-6 dark:border-neutral-800">
            <h3 className="mb-4 text-sm font-medium uppercase tracking-[0.18em]">Viết đánh giá của bạn</h3>
            {isLoggedIn ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <p className="mb-2 text-xs text-neutral-500">Chọn số sao</p>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRating(s)}
                        aria-label={`${s} sao`}
                        className="p-1 text-amber-500 transition hover:scale-110"
                      >
                        <Star size={20} fill={s <= rating ? "currentColor" : "none"} />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  minLength={5}
                  maxLength={500}
                  required
                  placeholder="Chia sẻ cảm nhận về chất liệu, form dáng, độ vừa vặn..."
                  className="w-full rounded-xl border border-neutral-300 bg-transparent p-3 text-sm outline-none focus:border-black dark:border-neutral-700 dark:focus:border-white"
                />
                {notice && <p className="text-xs text-neutral-600 dark:text-neutral-300">{notice}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-black py-3 text-xs uppercase tracking-[0.2em] text-white transition hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-black"
                >
                  {submitting ? "Đang gửi..." : "Gửi đánh giá"}
                </button>
              </form>
            ) : (
              <div className="text-sm text-neutral-500">
                <p className="mb-4">Đăng nhập để chia sẻ trải nghiệm của bạn về sản phẩm này.</p>
                <Link
                  href="/login"
                  className="inline-block border border-black px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-black transition hover:bg-black hover:text-white dark:border-white dark:text-white dark:hover:bg-white dark:hover:text-black"
                >
                  Đăng nhập ngay
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Review List */}
        <div>
          {loading ? (
            <p className="text-sm text-neutral-500">Đang tải đánh giá...</p>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 p-10 text-center dark:border-neutral-700">
              <p className="text-base font-light">Chưa có đánh giá nào cho sản phẩm này</p>
              <p className="mt-2 text-xs text-neutral-500">Hãy là người đầu tiên chia sẻ cảm nhận của bạn!</p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {reviews.map((review) => (
                <article key={review.id} className="py-5 first:pt-0">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">{review.userName}</p>
                      <div className="mt-1 flex gap-0.5 text-amber-500">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} size={13} fill={s <= review.rating ? "currentColor" : "none"} />
                        ))}
                      </div>
                    </div>
                    {review.createdAt && (
                      <span className="text-xs text-neutral-400">
                        {new Date(review.createdAt).toLocaleDateString("vi-VN")}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-neutral-600 dark:text-neutral-300">
                    {review.comment}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
