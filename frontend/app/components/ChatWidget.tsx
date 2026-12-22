"use client";

import { useState, useRef, useEffect, Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, MessageCircle, X, Send, Sparkles } from "lucide-react";
import { formatPrice } from "@/utils/formatPrice";

interface ChatProduct {
  id: number | string;
  name: string;
  slug: string;
  thumbnail?: string;
  price: number;
  category?: string;
}

interface ChatMessage {
  role: "user" | "model";
  text: string;
  products?: ChatProduct[];
}

const QUICK_PROMPTS = [
  "Shop có những sản phẩm nào nổi bật?",
  "Gợi ý sản phẩm giá dưới 500k",
  "Cao 1m75 nặng 70kg mặc size nào?",
];

function renderInlineFormatting(text: string) {
  // Match **[Label](url)** first, then [Label](url), then **bold**
  const tokenRegex = /(\*\*\[[^\]]+\]\([^)]+\)\*\*|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, index) => {
    const boldLinkMatch = part.match(/^\*\*\[([^\]]+)\]\(([^)]+)\)\*\*$/);
    const linkMatch = boldLinkMatch || part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, rawHref] = linkMatch;
      const href = rawHref.trim();
      if (href.startsWith("/")) {
        return (
          <Link
            key={index}
            href={href}
            className="font-semibold text-neutral-950 underline decoration-neutral-400 underline-offset-2 transition hover:text-amber-600 dark:text-white dark:hover:text-amber-400"
          >
            {label}
          </Link>
        );
      }
      return (
        <a
          key={index}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-amber-600 underline underline-offset-2 hover:opacity-80 dark:text-amber-400"
        >
          {label}
        </a>
      );
    }

    const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return (
        <strong key={index} className="font-semibold">
          {boldMatch[1]}
        </strong>
      );
    }

    return <Fragment key={index}>{part}</Fragment>;
  });
}

function renderMessageContent(text: string) {
  return text.split("\n").map((line, lineIndex) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={lineIndex} className="h-1.5" />;
    const isBullet = /^[-*•]\s+/.test(trimmed);
    const cleanLine = isBullet ? trimmed.replace(/^[-*•]\s+/, "") : line;

    return (
      <div key={lineIndex} className={isBullet ? "flex gap-1.5 pl-1" : ""}>
        {isBullet && <span className="select-none text-neutral-400">•</span>}
        <span>{renderInlineFormatting(cleanLine)}</span>
      </div>
    );
  });
}

export default function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "model",
      text: "Xin chào! Tôi là trợ lý AI của HyperLane. Bạn đang tìm sản phẩm hoặc cần tư vấn chọn size gì hôm nay?",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", text: trimmed },
    ];
    setMessages(nextMessages);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE}/api/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Không thể kết nối trợ lý AI");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text:
            data.reply ||
            "Xin lỗi, tôi chưa thể phản hồi lúc này. Bạn vui lòng thử lại nhé.",
          products: Array.isArray(data.products) ? data.products : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: "Hiện tại trợ lý AI đang bận hoặc chưa kết nối được server. Bạn vui lòng thử lại sau nhé!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (pathname?.startsWith("/admin")) return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 md:bottom-5 md:right-5">
      {open ? (
        <div className="flex h-[520px] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center justify-between bg-neutral-950 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <div>
                <p className="text-sm font-semibold leading-tight">
                  HyperLane AI
                </p>
                <p className="text-[11px] text-neutral-400">
                  Tư vấn sản phẩm 24/7
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng chat"
              className="rounded-lg p-1 text-neutral-400 transition hover:bg-neutral-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[86%] space-y-1 rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    msg.role === "user"
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      : "bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
                  }`}
                >
                  {msg.role === "model" ? renderMessageContent(msg.text) : msg.text}
                </div>

                {/* Clickable Product Suggestion Cards */}
                {msg.role === "model" && msg.products && msg.products.length > 0 && (
                  <div className="mt-2 w-[88%] space-y-2">
                    {msg.products.map((product) => (
                      <Link
                        key={product.id}
                        href={`/sanpham/${product.slug}`}
                        onClick={() => setOpen(false)}
                        className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-2 shadow-xs transition hover:border-black hover:shadow-sm dark:border-neutral-700 dark:bg-neutral-800/80 dark:hover:border-white"
                      >
                        <img
                          src={product.thumbnail || "/placeholder-product.svg"}
                          alt={product.name}
                          className="h-14 w-11 shrink-0 rounded-lg bg-neutral-100 object-cover dark:bg-neutral-700"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-neutral-900 dark:text-white">
                            {product.name}
                          </p>
                          <p className="mt-0.5 text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                            {formatPrice(Number(product.price) || 0)}₫
                          </p>
                        </div>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 transition group-hover:bg-black group-hover:text-white dark:bg-neutral-700 dark:text-neutral-200 dark:group-hover:bg-white dark:group-hover:text-black">
                          <ArrowUpRight size={14} />
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-neutral-100 px-3.5 py-2 text-xs text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                  Đang tìm sản phẩm phù hợp...
                </div>
              </div>
            )}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-full border border-neutral-200 px-3 py-1 text-xs text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex items-center gap-2 border-t border-neutral-200 p-3 dark:border-neutral-800"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi của bạn..."
              className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:focus:border-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gửi tin nhắn"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-white transition hover:bg-neutral-800 disabled:opacity-40 dark:bg-white dark:text-neutral-950"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở trợ lý AI"
          className="flex items-center gap-2 rounded-full bg-neutral-950 px-3.5 py-2.5 text-xs font-medium text-white shadow-xl transition hover:scale-105 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 md:px-4 md:py-3 md:text-sm"
        >
          <MessageCircle className="h-4 w-4 md:h-5 md:w-5" />
          <span>Tư vấn AI</span>
        </button>
      )}
    </div>
  );
}
