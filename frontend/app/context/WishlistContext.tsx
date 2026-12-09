"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useToast } from "./ToastContext";

type WishlistContextValue = {
  wishlistIds: string[];
  isWishlisted: (productId: string | number) => boolean;
  toggleWishlist: (productId: string | number, productName?: string) => Promise<void>;
  refreshWishlist: () => Promise<void>;
};

const WishlistContext = createContext<WishlistContextValue>({
  wishlistIds: [],
  isWishlisted: () => false,
  toggleWishlist: async () => {},
  refreshWishlist: async () => {},
});

const GUEST_WISHLIST_KEY = "wishlist_guest";

const readGuestWishlist = (): string[] => {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const { showToast } = useToast();

  const refreshWishlist = useCallback(async () => {
    const token = localStorage.getItem("token");
    const userRaw = localStorage.getItem("user");
    let isAdmin = false;
    try {
      if (userRaw && userRaw !== "undefined") {
        isAdmin = JSON.parse(userRaw)?.role === "admin";
      }
    } catch {
      // ignore
    }

    if (isAdmin) {
      setWishlistIds([]);
      return;
    }

    if (!token) {
      setWishlistIds(readGuestWishlist());
      return;
    }

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!response.ok) {
        setWishlistIds(readGuestWishlist());
        return;
      }
      const data = await response.json();
      setWishlistIds(Array.isArray(data.productIds) ? data.productIds.map(String) : []);
    } catch {
      setWishlistIds(readGuestWishlist());
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void refreshWishlist();
    });
    const handler = () => {
      void refreshWishlist();
    };
    window.addEventListener("userChanged", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("userChanged", handler);
      window.removeEventListener("storage", handler);
    };
  }, [refreshWishlist]);

  const isWishlisted = useCallback(
    (productId: string | number) => wishlistIds.includes(String(productId)),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (productId: string | number, productName?: string) => {
      const id = String(productId);
      const token = localStorage.getItem("token");

      if (!token) {
        setWishlistIds((prev) => {
          const exists = prev.includes(id);
          const next = exists ? prev.filter((item) => item !== id) : [id, ...prev];
          localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
          showToast(
            exists
              ? `Đã bỏ${productName ? ` "${productName}"` : ""} khỏi yêu thích`
              : `Đã lưu${productName ? ` "${productName}"` : ""} vào yêu thích`,
            exists ? "info" : "success"
          );
          return next;
        });
        return;
      }

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/wishlist/toggle`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ productId: Number(id) }),
        });
        if (!response.ok) {
          showToast("Không thể cập nhật danh sách yêu thích", "error");
          return;
        }
        const data = await response.json();
        const saved = Boolean(data.saved);
        setWishlistIds((prev) =>
          saved ? (prev.includes(id) ? prev : [id, ...prev]) : prev.filter((item) => item !== id)
        );
        showToast(
          saved
            ? `Đã lưu${productName ? ` "${productName}"` : ""} vào yêu thích`
            : `Đã bỏ${productName ? ` "${productName}"` : ""} khỏi yêu thích`,
          saved ? "success" : "info"
        );
      } catch {
        showToast("Không thể kết nối máy chủ", "error");
      }
    },
    [showToast]
  );

  return (
    <WishlistContext.Provider value={{ wishlistIds, isWishlisted, toggleWishlist, refreshWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);
