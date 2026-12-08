"use client";

import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CartItem, hydrateCart, updateStock } from "./cartSlice";
import { RootState, AppDispatch } from "./store";

type StoredCartItem = Partial<CartItem> & {
  color?: string | { name?: string };
  size?: string | { name?: string };
};

const asText = (value: unknown) =>
  typeof value === "object" && value !== null
    ? String((value as { name?: unknown }).name || "")
    : String(value || "");

const parseCart = (value: string): CartItem[] => {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error("Invalid cart format");

  return parsed
    .filter((item): item is StoredCartItem => Boolean(item && typeof item === "object"))
    .map((item) => ({
      id: String(item.id || ""),
      productId: String(item.productId || ""),
      variantId: String(item.variantId || ""),
      name: asText(item.name),
      price: Number(item.price) || 0,
      thumbnail: asText(item.thumbnail),
      size: asText(item.size),
      color: asText(item.color),
      stock: Number.isFinite(Number(item.stock))
        ? Math.max(0, Number(item.stock))
        : Number.MAX_SAFE_INTEGER,
      quantity: Math.max(1, Number(item.quantity) || 1),
    }))
    .filter((item) => item.id && item.productId && item.variantId && item.quantity > 0)
    .map((item) => ({ ...item, quantity: Math.min(item.quantity, item.stock) }))
    .filter((item) => item.stock > 0 || item.quantity > 0);
};

const mergeCarts = (base: CartItem[], incoming: CartItem[]): CartItem[] => {
  const merged = new Map<string, CartItem>();
  base.forEach((item) => merged.set(item.id, { ...item }));
  incoming.forEach((item) => {
    const existing = merged.get(item.id);
    if (existing) {
      merged.set(item.id, {
        ...existing,
        stock: item.stock,
        quantity: Math.min(existing.quantity + item.quantity, Math.max(existing.stock, item.stock)),
      });
    } else {
      merged.set(item.id, { ...item });
    }
  });
  return Array.from(merged.values());
};

export default function CartPersistence({ children }: { children: React.ReactNode }) {
  const dispatch = useDispatch<AppDispatch>();
  const cart = useSelector((state: RootState) => state.cart.items);
  const [mounted, setMounted] = useState(false);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const userKeyRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const loadCartForUser = () => {
      const savedUser = localStorage.getItem("user");
      let user: { id?: string; role?: string } | null = null;
      try {
        user = savedUser && savedUser !== "undefined" ? JSON.parse(savedUser) : null;
      } catch {
        localStorage.removeItem("user");
      }

      const userId = user?.id ? String(user.id) : null;
      const userKey = user?.role === "admin" ? "admin" : userId ? `user:${userId}` : "guest";
      if (userKey === userKeyRef.current) return;
      userKeyRef.current = userKey;

      if (user?.role === "admin") {
        setStorageKey(null);
        dispatch(hydrateCart([]));
        return;
      }

      if (!userId) {
        setStorageKey("cart_guest");
        const guestCartRaw = localStorage.getItem("cart_guest");
        if (!guestCartRaw) {
          dispatch(hydrateCart([]));
          return;
        }
        try {
          dispatch(hydrateCart(parseCart(guestCartRaw)));
        } catch {
          localStorage.removeItem("cart_guest");
          dispatch(hydrateCart([]));
        }
        return;
      }

      const nextKey = `cart_${userId}`;
      setStorageKey(nextKey);

      let userItems: CartItem[] = [];
      const savedCart = localStorage.getItem(nextKey);
      if (savedCart) {
        try {
          userItems = parseCart(savedCart);
        } catch {
          localStorage.removeItem(nextKey);
        }
      }

      const guestCartRaw = localStorage.getItem("cart_guest");
      if (guestCartRaw) {
        try {
          const guestItems = parseCart(guestCartRaw);
          if (guestItems.length > 0) {
            userItems = mergeCarts(userItems, guestItems);
            localStorage.setItem(nextKey, JSON.stringify(userItems));
          }
        } catch {
          // ignore malformed guest cart
        }
        localStorage.removeItem("cart_guest");
      }

      dispatch(hydrateCart(userItems));
    };

    queueMicrotask(() => {
      loadCartForUser();
      setMounted(true);
    });
    window.addEventListener("storage", loadCartForUser);
    window.addEventListener("focus", loadCartForUser);
    window.addEventListener("userChanged", loadCartForUser);
    return () => {
      window.removeEventListener("storage", loadCartForUser);
      window.removeEventListener("focus", loadCartForUser);
      window.removeEventListener("userChanged", loadCartForUser);
    };
  }, [dispatch]);

  useEffect(() => {
    if (!mounted || !storageKey) return;
    localStorage.setItem(storageKey, JSON.stringify(cart));
  }, [cart, storageKey, mounted]);

  useEffect(() => {
    if (!mounted || !storageKey) return;

    const refreshStock = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/products`, {
          cache: "no-store",
        });
        if (!response.ok) throw new Error(`Stock request failed with status ${response.status}`);
        const products = await response.json();
        const stockByVariant: Record<string, number> = {};
        products.forEach((product: { variants?: Array<{ id: number; stock: number }> }) => {
          product.variants?.forEach((variant) => {
            stockByVariant[String(variant.id)] = variant.stock;
          });
        });
        dispatch(updateStock(stockByVariant));
      } catch (error) {
        console.warn("Không thể cập nhật tồn kho giỏ hàng:", error);
      }
    };

    refreshStock();
  }, [storageKey, dispatch, mounted]);

  return <>{children}</>;
}
