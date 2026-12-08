"use client";

import { ChevronLeft, ChevronRight, Quote, Star, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Review = { id: number; userName: string; rating: number; comment: string; createdAt: string };
const API = process.env.NEXT_PUBLIC_API_BASE;

export default function ReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [active, setActive] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  const loadReviews = async () => {
    try {
      const response = await fetch(`${API}/api/reviews`, { cache: "no-store" });
      const data = await response.json();
      if (Array.isArray(data)) setReviews(data);
    } catch {
      setReviews([]);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      setLoggedIn(Boolean(localStorage.getItem("token")));
      void loadReviews();
    });
    const timer = window.setInterval(loadReviews, 10000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (reviews.length < 2) return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % reviews.length), 5000);
    return () => window.clearInterval(timer);
  }, [reviews.length]);

  const visibleReviews = useMemo(() => reviews.length ? [...reviews, ...reviews, ...reviews] : [], [reviews]);
  const averageRating = useMemo(() => {
    if (!reviews.length) return "5.0";
    const total = reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);
  const ratingLabels: Record<number, string> = {
    1: "Chưa hài lòng",
    2: "Tạm ổn",
    3: "Bình thường",
    4: "Rất tốt",
    5: "Tuyệt vời",
  };
  const moveReview = (direction: number) => {
    setActive((value) => (value + direction + reviews.length) % reviews.length);
  };

  const submitReview = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/api/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          setLoggedIn(false);
          setMessage("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        } else if (response.status === 429) {
          setMessage("Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.");
        } else {
          setMessage(data.message || `Không thể gửi đánh giá (mã lỗi ${response.status}).`);
        }
        return;
      }
      setReviews((current) => [data, ...current]);
      setComment("");
      setRating(5);
      setMessage("Cảm ơn bạn đã chia sẻ đánh giá.");
    } catch {
      setMessage("Không thể kết nối máy chủ. Hãy kiểm tra backend đang chạy.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="overflow-hidden border-y border-neutral-200 bg-neutral-50 py-20 dark:border-neutral-800 dark:bg-[#171717] md:py-28">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="mb-14 text-center">
          <p className="mb-3 text-[10px] uppercase tracking-[0.4em] text-neutral-500">Cộng đồng HyperLane</p>
          <h2 className="text-4xl font-light tracking-tight md:text-6xl">Họ nói gì về chúng tôi?</h2>
          {reviews.length > 0 && (
            <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-neutral-200 bg-white px-5 py-2 shadow-sm dark:border-neutral-700 dark:bg-[#111]">
              <div className="flex items-center gap-1">
                <Star size={15} className="fill-amber-400 text-amber-400" />
                <span className="text-sm font-semibold">{averageRating}</span>
                <span className="text-xs text-neutral-400">/ 5.0</span>
              </div>
              <span className="h-3.5 w-px bg-neutral-200 dark:bg-neutral-700" />
              <span className="text-xs text-neutral-500 dark:text-neutral-400">{reviews.length} đánh giá từ khách hàng</span>
            </div>
          )}
        </div>

        {reviews.length ? (
          <div
            className="relative mx-auto max-w-6xl"
            style={{ perspective: "1200px" }}
            onMouseMove={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const normX = (event.clientX - rect.left) / rect.width - 0.5;
              const normY = (event.clientY - rect.top) / rect.height - 0.5;
              setTilt({ x: -normY * 10, y: normX * 16 });
            }}
            onMouseLeave={() => setTilt({ x: 0, y: 0 })}
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-neutral-50 to-transparent dark:from-[#171717] md:w-28" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-neutral-50 to-transparent dark:from-[#171717] md:w-28" />
            <div
              className="overflow-hidden py-4 transition-transform duration-300 ease-out"
              style={{
                transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                transformStyle: "preserve-3d",
              }}
            >
              <div className="review-track flex items-stretch gap-5 transition-transform duration-700 ease-out" style={{ "--review-index": active } as React.CSSProperties}>
                {visibleReviews.map((review, index) => <ReviewCard key={`${review.id}-${index}`} review={review} onSelect={setSelectedReview} />)}
              </div>
            </div>
            <button type="button" aria-label="Đánh giá trước" onClick={() => moveReview(-1)} className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-neutral-200 bg-white/90 p-2.5 text-neutral-700 shadow-md transition hover:scale-105 hover:bg-white dark:border-neutral-700 dark:bg-[#111]/90 dark:text-white dark:hover:bg-[#111] md:-left-5"><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Đánh giá tiếp theo" onClick={() => moveReview(1)} className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-neutral-200 bg-white/90 p-2.5 text-neutral-700 shadow-md transition hover:scale-105 hover:bg-white dark:border-neutral-700 dark:bg-[#111]/90 dark:text-white dark:hover:bg-[#111] md:-right-5"><ChevronRight size={18} /></button>
            <div className="mt-8 flex justify-center gap-2">
              {reviews.slice(0, Math.min(5, reviews.length)).map((review, index) => <button key={review.id} type="button" aria-label={`Xem đánh giá ${index + 1}`} onClick={() => setActive(index)} className={`h-1.5 rounded-full transition-all ${active % reviews.length === index ? "w-10 bg-neutral-900 dark:bg-white" : "w-2 bg-neutral-300 dark:bg-neutral-600"}`} />)}
            </div>
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-neutral-500">Hãy là người đầu tiên chia sẻ cảm nhận về HyperLane.</p>
        )}

        {loggedIn ? (
          <form onSubmit={submitReview} className="mx-auto mt-16 max-w-xl rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-[#111] md:p-8">
            <p className="mb-2 text-center text-[10px] uppercase tracking-[0.3em] text-neutral-500">Chia sẻ trải nghiệm</p>
            <p className="mb-5 text-center text-sm font-medium text-neutral-700 dark:text-neutral-200">
              {ratingLabels[hoverRating || rating]}
            </p>
            <div className="mb-6 flex justify-center gap-2.5" aria-label="Chọn số sao">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value} sao`}
                  onClick={() => setRating(value)}
                  onMouseEnter={() => setHoverRating(value)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    size={26}
                    className={
                      value <= (hoverRating || rating)
                        ? "fill-amber-400 text-amber-400"
                        : "text-neutral-300 dark:text-neutral-600"
                    }
                  />
                </button>
              ))}
            </div>
            <div className="relative">
              <textarea
                required
                minLength={5}
                maxLength={500}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Chia sẻ cảm nhận của bạn về chất liệu, form dáng hoặc dịch vụ..."
                rows={3}
                className="w-full resize-none rounded-2xl border border-neutral-200 bg-neutral-50/50 p-4 text-sm outline-none transition focus:border-neutral-900 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 dark:border-neutral-700 dark:bg-neutral-900/50 dark:focus:border-white dark:focus:bg-[#111]"
              />
              <span className="mt-1.5 block text-right text-[11px] text-neutral-400">{comment.length}/500</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-4">
              <span className="text-xs text-neutral-500">{message}</span>
              <button
                disabled={sending}
                className="rounded-full bg-neutral-900 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.15em] text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
              >
                {sending ? "Đang gửi..." : "Gửi đánh giá"}
              </button>
            </div>
          </form>
        ) : <p className="mt-12 text-center text-xs text-neutral-500">Đăng nhập để gửi đánh giá của bạn.</p>}
      </div>

      {selectedReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedReview(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-3xl border border-neutral-200 bg-white p-7 shadow-2xl dark:border-neutral-800 dark:bg-[#111]"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Đóng chi tiết đánh giá"
              onClick={() => setSelectedReview(null)}
              className="absolute right-5 top-5 rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white"
            >
              <X size={18} />
            </button>
            <div className="mb-4 flex gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <Star
                  key={value}
                  size={16}
                  className={
                    value <= selectedReview.rating
                      ? "fill-amber-400 text-amber-400"
                      : "text-neutral-300 dark:text-neutral-600"
                  }
                />
              ))}
            </div>
            <p className="max-h-[55vh] overflow-y-auto whitespace-pre-wrap break-words text-sm leading-7 text-neutral-700 dark:text-neutral-200">
              “{selectedReview.comment}”
            </p>
            <div className="mt-6 flex items-center justify-between border-t border-neutral-100 pt-4 dark:border-neutral-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white dark:bg-white dark:text-neutral-900">
                  {(selectedReview.userName?.trim()?.[0] || "K").toUpperCase()}
                </div>
                <div>
                  <p className="text-xs font-semibold text-neutral-900 dark:text-white">{selectedReview.userName}</p>
                  <p className="text-[10px] text-neutral-400">Khách hàng HyperLane</p>
                </div>
              </div>
              <span className="text-xs text-neutral-400">
                {new Date(selectedReview.createdAt).toLocaleDateString("vi-VN")}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function ReviewCard({ review, onSelect }: { review: Review; onSelect: (review: Review) => void }) {
  const initial = (review.userName?.trim()?.[0] || "K").toUpperCase();

  return (
    <article
      onClick={() => onSelect(review)}
      className="relative flex h-[280px] w-[280px] shrink-0 cursor-pointer flex-col justify-between overflow-hidden break-words rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md dark:border-neutral-800 dark:bg-[#111] sm:h-[300px] sm:w-[300px]"
    >
      <div className="min-h-0 flex-1">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex gap-0.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <Star
                key={value}
                size={14}
                className={
                  value <= review.rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-neutral-300 dark:text-neutral-600"
                }
              />
            ))}
          </div>
          <Quote size={18} className="text-neutral-200 dark:text-neutral-800" />
        </div>
        <p className="line-clamp-5 whitespace-normal break-words text-sm leading-6 text-neutral-600 dark:text-neutral-300">
          “{review.comment}”
        </p>
        {review.comment.length > 120 && (
          <span className="mt-1.5 inline-block text-[11px] font-medium text-neutral-400 underline underline-offset-2">
            Xem thêm
          </span>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-neutral-100 pt-4 dark:border-neutral-800/80">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white dark:bg-white dark:text-neutral-900">
            {initial}
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-neutral-900 dark:text-white">
              {review.userName}
            </p>
            <p className="text-[10px] text-neutral-400">Khách hàng HyperLane</p>
          </div>
        </div>
        <span className="text-[11px] text-neutral-400">
          {new Date(review.createdAt).toLocaleDateString("vi-VN")}
        </span>
      </div>
    </article>
  );
}
