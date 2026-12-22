"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Heart } from "lucide-react";
import { Product, ProductVariant } from "../types/types";
import { useDispatch, useSelector } from "react-redux";
import { addToCart, openCartDrawer } from "../store/cartSlice";
import { AppDispatch, RootState } from "../store/store";
import { useToast } from "../context/ToastContext";
import { useWishlist } from "../context/WishlistContext";
import { formatPrice } from "@/utils/formatPrice";

const variantName = (value: unknown) =>
  typeof value === "object" && value !== null
    ? String((value as { name?: unknown }).name || "")
    : String(value || "");

const getSwatchHex = (colorName: string): string => {
  const normalized = colorName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  if (normalized.includes("den") || normalized.includes("black")) return "#171717";
  if (normalized.includes("trang") || normalized.includes("white")) return "#f8fafc";
  if (normalized.includes("xam") || normalized.includes("ghi") || normalized.includes("gray") || normalized.includes("grey")) return "#9ca3af";
  if (normalized.includes("be") || normalized.includes("kem") || normalized.includes("beige") || normalized.includes("cream")) return "#e6dcc8";
  if (normalized.includes("nau") || normalized.includes("brown") || normalized.includes("cafe")) return "#78492a";
  if (normalized.includes("navy") || normalized.includes("than")) return "#1e3a5f";
  if (normalized.includes("xanh duong") || normalized.includes("blue") || normalized.includes("denim")) return "#2563eb";
  if (normalized.includes("reu") || normalized.includes("olive")) return "#4d5d3b";
  if (normalized.includes("xanh la") || normalized.includes("green")) return "#15803d";
  if (normalized.includes("xanh")) return "#0284c7";
  if (normalized.includes("do") || normalized.includes("red") || normalized.includes("burgundy")) return "#b91c1c";
  if (normalized.includes("hong") || normalized.includes("pink")) return "#f472b6";
  if (normalized.includes("vang") || normalized.includes("yellow")) return "#eab308";
  if (normalized.includes("tim") || normalized.includes("purple")) return "#7c3aed";
  if (normalized.includes("cam") || normalized.includes("orange")) return "#ea580c";
  return "#a3a3a3";
};

export default function ProductsCard({
  product,
}: {
  product: Product;
}) {
  const dispatch = useDispatch<AppDispatch>();
  const cart = useSelector((state: RootState) => state.cart.items);
  const { showToast } = useToast();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [isAdmin, setIsAdmin] = useState(false);
  const saved = isWishlisted(product.id);

  const variants = useMemo(() => product.variants || [], [product.variants]);

  const colors = useMemo(() => {
    const unique = new Set<string>();
    variants.forEach((v) => {
      const name = variantName(v.color).trim();
      if (name) unique.add(name);
    });
    return Array.from(unique);
  }, [variants]);

  const [selectedColor, setSelectedColor] = useState<string>(() => {
    const firstInStock = variants.find((v) => Number(v.stock) > 0);
    return variantName(firstInStock?.color || variants[0]?.color || "");
  });

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (!savedUser || savedUser === "undefined") return;
    try {
      const isAdminUser = JSON.parse(savedUser).role === "admin";
      queueMicrotask(() => setIsAdmin(isAdminUser));
    } catch {
      localStorage.removeItem("user");
    }
  }, []);

  const totalStock = useMemo(
    () => variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0),
    [variants]
  );

  const variantsForColor = useMemo(() => {
    if (!selectedColor) return variants;
    const filtered = variants.filter((v) => variantName(v.color) === selectedColor);
    return filtered.length > 0 ? filtered : variants;
  }, [variants, selectedColor]);

  const displayPrice = useMemo(() => {
    const prices = variantsForColor
      .map((v) => Number(v.price))
      .filter((p) => Number.isFinite(p) && p > 0);
    if (prices.length > 0) return Math.min(...prices);
    return Number(variants[0]?.price || 0);
  }, [variantsForColor, variants]);

  const activeColorImage = useMemo(() => {
    const withImage = variantsForColor.find((v) => v.image);
    return withImage?.image || product.thumbnail || "/placeholder-product.svg";
  }, [variantsForColor, product.thumbnail]);

  const secondImage = useMemo(() => {
    if (!Array.isArray(product.images)) return "";
    return product.images.find((img) => img && img !== activeColorImage) || "";
  }, [product.images, activeColorImage]);

  const addVariantToCart = (variant: ProductVariant) => {
    const variantStock = Number(variant.stock || 0);
    if (variantStock <= 0) {
      showToast("Phiên bản này hiện đã hết hàng", "info");
      return;
    }

    const id = `${product.id}-${variant.id}`;
    const existing = cart.find((item) => item.id === id);
    if (existing && existing.quantity >= variantStock) {
      showToast(`"${product.name}" đã đạt số lượng tồn kho`, "info");
      return;
    }

    dispatch(
      addToCart({
        id,
        productId: product.id.toString(),
        variantId: variant.id.toString(),
        name: product.name,
        price: Number(variant.price),
        thumbnail: variant.image || activeColorImage || product.thumbnail,
        color: variantName(variant.color),
        size: variantName(variant.size),
        stock: variantStock,
        quantity: 1,
      })
    );
    dispatch(openCartDrawer());
    showToast(
      existing
        ? `Đã cập nhật "${product.name}" (${variantName(variant.size)})`
        : `Đã thêm "${product.name}" (${variantName(variant.size)}) vào giỏ`,
      existing ? "info" : "success"
    );
  };

  const handleDefaultAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const targetVariant =
      variantsForColor.find((v) => Number(v.stock) > 0) ||
      variants.find((v) => Number(v.stock) > 0);
    if (!targetVariant) return;
    addVariantToCart(targetVariant);
  };

  return (
    <article className="group block transition duration-300 hover:-translate-y-1">
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-neutral-100 shadow-sm transition duration-500 group-hover:shadow-xl dark:bg-neutral-800">
        <Link href={`/sanpham/${product.slug}`} className="block h-full w-full">
          <img
            src={activeColorImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105 ${
              secondImage ? "group-hover:opacity-0" : ""
            }`}
          />
          {secondImage && (
            <img
              src={secondImage}
              alt={`${product.name} - góc nhìn khác`}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 ease-out group-hover:scale-105 group-hover:opacity-100"
            />
          )}
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
          {totalStock <= 0 ? (
            <span className="rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-neutral-700 shadow-sm">
              Hết hàng
            </span>
          ) : (
            <>
              {product.hot && (
                <span className="rounded-full bg-black/90 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white shadow-sm">
                  Nổi bật
                </span>
              )}
              {totalStock <= 5 && (
                <span className="rounded-full bg-amber-500/95 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white shadow-sm">
                  Sắp hết
                </span>
              )}
            </>
          )}
        </div>

        {/* Wishlist Heart Button */}
        {!isAdmin && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void toggleWishlist(product.id, product.name);
            }}
            aria-label={saved ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
            className={`absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-xs transition ${
              saved
                ? "bg-red-500 text-white"
                : "bg-white/90 text-neutral-700 hover:bg-white hover:text-red-500 dark:bg-neutral-900/85 dark:text-neutral-200"
            }`}
          >
            <Heart size={16} fill={saved ? "currentColor" : "none"} />
          </button>
        )}

        {/* Quick-Add Size Overlay on Hover */}
        {!isAdmin && totalStock > 0 && variantsForColor.length > 0 && (
          <div className="absolute inset-x-2.5 bottom-2.5 translate-y-3 rounded-xl bg-white/95 p-2.5 opacity-0 shadow-lg backdrop-blur-sm transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 dark:bg-neutral-900/95">
            <p className="mb-1.5 text-center text-[9px] font-medium uppercase tracking-[0.2em] text-neutral-500">
              Thêm nhanh size {selectedColor ? `· ${selectedColor}` : ""}
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {variantsForColor.map((variant) => {
                const sizeLabel = variantName(variant.size) || "F";
                const inStock = Number(variant.stock || 0) > 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={!inStock}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      addVariantToCart(variant);
                    }}
                    title={inStock ? `Thêm size ${sizeLabel}` : `Size ${sizeLabel} đã hết hàng`}
                    className={`min-w-[32px] rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                      inStock
                        ? "border-neutral-300 bg-white text-neutral-900 hover:border-black hover:bg-black hover:text-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:border-white dark:hover:bg-white dark:hover:text-black"
                        : "cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400 line-through dark:border-neutral-800 dark:bg-neutral-800/50"
                    }`}
                  >
                    {sizeLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="space-y-1.5 px-0.5 pt-3 sm:space-y-2 sm:px-1 sm:pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[9px] uppercase tracking-[0.18em] text-neutral-500 sm:text-[10px] sm:tracking-[0.22em]">
            {product.category?.name || "HyperLane"}
          </p>
          {colors.length > 0 && (
            <div className="flex items-center gap-1.5" aria-label="Màu sắc có sẵn">
              {colors.slice(0, 5).map((color) => {
                const active = color === selectedColor;
                const hex = getSwatchHex(color);
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    title={color}
                    aria-label={`Chọn màu ${color}`}
                    className={`h-3.5 w-3.5 rounded-full border transition ${
                      active
                        ? "scale-110 ring-1 ring-black ring-offset-1 dark:ring-white dark:ring-offset-[#111]"
                        : "border-neutral-300 opacity-80 hover:opacity-100 dark:border-neutral-600"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
              {colors.length > 5 && (
                <span className="text-[10px] text-neutral-400">+{colors.length - 5}</span>
              )}
            </div>
          )}
        </div>

        <Link href={`/sanpham/${product.slug}`} className="block">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <h3 className="line-clamp-1 text-sm font-light leading-5 transition group-hover:text-neutral-500 sm:text-base sm:leading-6">
              {product.name}
            </h3>
            <p className="whitespace-nowrap text-xs font-medium sm:text-sm">
              {formatPrice(displayPrice)}₫
            </p>
          </div>
        </Link>
      </div>

      {!isAdmin && (
        <button
          type="button"
          onClick={handleDefaultAddToCart}
          disabled={totalStock <= 0}
          className="mt-2.5 w-full rounded-full border border-neutral-300 py-2 text-[10px] uppercase tracking-[0.14em] transition hover:border-black hover:bg-black hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:border-neutral-200 disabled:text-neutral-400 dark:border-neutral-700 dark:hover:border-white dark:hover:bg-white dark:hover:text-black sm:mt-3.5 sm:py-2.5 sm:text-[11px] sm:tracking-[0.16em]"
        >
          {totalStock > 0 ? "Thêm vào giỏ" : "Hết hàng"}
        </button>
      )}
    </article>
  );
}
