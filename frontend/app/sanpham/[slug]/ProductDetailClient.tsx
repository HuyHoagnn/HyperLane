"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Heart, Ruler, ShieldCheck, Truck, X, ZoomIn } from "lucide-react";
import { formatPrice } from "@/utils/formatPrice";
import { useDispatch, useSelector } from "react-redux";
import { addToCart, openCartDrawer } from "../../store/cartSlice";
import { AppDispatch, RootState } from "../../store/store";
import { useToast } from "../../context/ToastContext";
import { useWishlist } from "../../context/WishlistContext";
import SizeGuideModal from "../../components/SizeGuideModal";
import ProductReviews from "../../components/ProductReviews";
import ProductsCard from "../../components/productsCard";
import { Product } from "../../types/types";

type ProductVariant = {
  id: number | string;
  price: number;
  stock: number;
  size: string;
  color: string;
  image?: string | null;
};

type ProductData = {
  id: number | string;
  name: string;
  slug?: string;
  description?: string;
  thumbnail: string;
  images?: string[];
  specs?: unknown[];
  category?: { id?: string; name?: string; slug?: string };
  variants: ProductVariant[];
};

const textValue = (value: unknown) =>
  typeof value === "object" && value !== null
    ? String((value as { name?: unknown }).name || "")
    : String(value || "");

const getSwatchHex = (colorName: string): string => {
  const n = colorName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (n.includes("den") || n.includes("black")) return "#171717";
  if (n.includes("trang") || n.includes("white")) return "#f8fafc";
  if (n.includes("xam") || n.includes("ghi") || n.includes("gray") || n.includes("grey")) return "#9ca3af";
  if (n.includes("be") || n.includes("kem") || n.includes("beige") || n.includes("cream")) return "#e6dcc8";
  if (n.includes("nau") || n.includes("brown") || n.includes("cafe")) return "#78492a";
  if (n.includes("navy") || n.includes("than")) return "#1e3a5f";
  if (n.includes("xanh duong") || n.includes("blue") || n.includes("denim")) return "#2563eb";
  if (n.includes("reu") || n.includes("olive")) return "#4d5d3b";
  if (n.includes("xanh la") || n.includes("green")) return "#15803d";
  if (n.includes("xanh")) return "#0284c7";
  if (n.includes("do") || n.includes("red") || n.includes("burgundy")) return "#b91c1c";
  if (n.includes("hong") || n.includes("pink")) return "#f472b6";
  if (n.includes("vang") || n.includes("yellow")) return "#eab308";
  if (n.includes("tim") || n.includes("purple")) return "#7c3aed";
  if (n.includes("cam") || n.includes("orange")) return "#ea580c";
  return "#a3a3a3";
};

export default function ProductDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const cart = useSelector((state: RootState) => state.cart.items);
  const { showToast } = useToast();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState<ProductData | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedImage, setSelectedImage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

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

  useEffect(() => {
    if (!slug) return;
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/products/slug/${slug}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          setProduct(null);
          return;
        }
        const data: ProductData = await res.json();
        const variants = (data.variants || []).map((variant) => ({
          ...variant,
          price: Number(variant.price) || 0,
          stock: Number(variant.stock) || 0,
          size: textValue(variant.size),
          color: textValue(variant.color),
        }));
        const normalizedProduct = { ...data, variants };
        setProduct(normalizedProduct);

        const defaultVariant = variants.find((v) => v.stock > 0) || variants[0] || null;
        if (defaultVariant) {
          setSelectedVariant(defaultVariant);
          setSelectedColor(defaultVariant.color);
        }
        setSelectedImage(
          defaultVariant?.image ||
            normalizedProduct.thumbnail ||
            normalizedProduct.images?.[0] ||
            "/placeholder-product.svg"
        );

        const relatedRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/products/related/${slug}`, {
          cache: "no-store",
        });
        if (relatedRes.ok) {
          const relatedData = await relatedRes.json();
          setRelatedProducts(Array.isArray(relatedData) ? relatedData : []);
        }
      } catch (err) {
        console.warn("Không thể tải chi tiết sản phẩm:", err);
      } finally {
        setLoading(false);
      }
    };
    void fetchData();
  }, [slug]);

  const colors = useMemo(
    () => (product ? [...new Set(product.variants.map((variant) => variant.color).filter(Boolean))] : []),
    [product]
  );
  const sizes = useMemo(
    () => product?.variants.filter((variant) => variant.color === selectedColor) || [],
    [product, selectedColor]
  );
  const gallery = useMemo(
    () =>
      product
        ? [
            ...new Set(
              [
                product.thumbnail,
                ...product.variants.map((v) => v.image || ""),
                ...(product.images || []),
              ].filter(Boolean)
            ),
          ]
        : [],
    [product]
  );

  const currentGalleryIndex = Math.max(0, gallery.indexOf(selectedImage));

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight" && gallery.length > 1) {
        setSelectedImage(gallery[(currentGalleryIndex + 1) % gallery.length]);
      }
      if (e.key === "ArrowLeft" && gallery.length > 1) {
        setSelectedImage(gallery[(currentGalleryIndex - 1 + gallery.length) % gallery.length]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, gallery, currentGalleryIndex]);

  const selectColor = (color: string) => {
    if (!product) return;
    const variant =
      product.variants.find((item) => item.color === color && item.stock > 0) ||
      product.variants.find((item) => item.color === color);
    if (variant) {
      setSelectedColor(color);
      setSelectedVariant(variant);
      setQuantity(1);
      if (variant.image) {
        setSelectedImage(variant.image);
      }
    }
  };

  const selectSize = (size: string) => {
    const variant = sizes.find((item) => item.size === size);
    if (variant) {
      setSelectedVariant(variant);
      setQuantity(1);
    }
  };

  const pushToCart = (openDrawer: boolean) => {
    if (!product || !selectedVariant) return false;
    if (selectedVariant.stock <= 0) {
      showToast("Phiên bản này hiện đã hết hàng", "info");
      return false;
    }
    const id = `${product.id}-${selectedVariant.id}`;
    const existing = cart.find((item) => item.id === id);
    if (existing && existing.quantity >= selectedVariant.stock) {
      showToast(`"${product.name}" đã đạt số lượng tồn kho`, "info");
      return false;
    }

    dispatch(
      addToCart({
        id,
        productId: String(product.id),
        variantId: String(selectedVariant.id),
        name: product.name,
        price: selectedVariant.price,
        thumbnail: selectedImage || product.thumbnail,
        size: selectedVariant.size,
        color: selectedVariant.color,
        stock: selectedVariant.stock,
        quantity,
      })
    );
    if (openDrawer) dispatch(openCartDrawer());
    showToast(
      existing ? `Đã cập nhật "${product.name}" trong giỏ hàng` : `Đã thêm "${product.name}" vào giỏ hàng`,
      existing ? "info" : "success"
    );
    return true;
  };

  const handleBuyNow = () => {
    const added = pushToCart(false);
    if (!added) return;
    const token = localStorage.getItem("token");
    if (!token) {
      showToast("Vui lòng đăng nhập để tiến hành thanh toán", "info");
      router.push("/login");
      return;
    }
    router.push("/checkout");
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-16 md:px-10">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="aspect-[4/5] animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
          <div className="space-y-5">
            <div className="h-4 w-28 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-7 w-36 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-24 w-full animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <h1 className="text-3xl font-light">Không tìm thấy sản phẩm</h1>
        <p className="mt-3 text-sm text-neutral-500">Sản phẩm có thể đã bị ẩn hoặc không còn tồn tại.</p>
        <Link href="/sanpham" className="mt-6 bg-black px-7 py-3 text-xs uppercase tracking-[0.2em] text-white dark:bg-white dark:text-black">
          Quay lại bộ sưu tập
        </Link>
      </div>
    );
  }

  const saved = isWishlisted(product.id);

  return (
    <main className="bg-white pb-20 text-neutral-900 dark:bg-[#111] dark:text-neutral-100 md:pb-0">
      <div className="mx-auto max-w-7xl px-6 py-8 md:px-10 md:py-12">
        <div className="mb-8 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
          <Link href="/" className="hover:text-black dark:hover:text-white">Trang chủ</Link>
          <span>/</span>
          <Link href="/sanpham" className="hover:text-black dark:hover:text-white">Sản phẩm</Link>
          <span>/</span>
          <span className="text-neutral-900 dark:text-neutral-200">{product.name}</span>
        </div>

        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          {/* Gallery */}
          <div className="space-y-4">
            <div className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-800">
              <img
                src={selectedImage || "/placeholder-product.svg"}
                alt={product.name}
                onClick={() => setLightboxOpen(true)}
                className="h-full w-full cursor-zoom-in object-cover transition duration-500 group-hover:scale-[1.02]"
              />
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Phóng to ảnh"
                className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-2 text-[11px] font-medium text-neutral-800 shadow-md backdrop-blur-xs transition hover:bg-white dark:bg-neutral-900/90 dark:text-white"
              >
                <ZoomIn size={14} /> Phóng to
              </button>
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-5 gap-3">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`aspect-square overflow-hidden rounded-xl border-2 transition ${
                      selectedImage === img
                        ? "border-black dark:border-white"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="lg:sticky lg:top-28 lg:h-fit">
            <div className="flex items-center justify-between gap-4">
              <p className="text-[11px] uppercase tracking-[0.3em] text-neutral-500">
                {product.category?.name || "HyperLane"}
              </p>
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => void toggleWishlist(product.id, product.name)}
                  aria-label={saved ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition ${
                    saved
                      ? "border-red-500 bg-red-50 text-red-600 dark:bg-red-950/30"
                      : "border-neutral-300 text-neutral-600 hover:border-black hover:text-black dark:border-neutral-700 dark:text-neutral-300"
                  }`}
                >
                  <Heart size={14} fill={saved ? "currentColor" : "none"} />
                  <span>{saved ? "Đã lưu" : "Yêu thích"}</span>
                </button>
              )}
            </div>

            <h1 className="mt-3 text-3xl font-light leading-tight md:text-4xl">{product.name}</h1>

            <div className="mt-5 flex items-baseline gap-4">
              <p className="text-2xl font-medium">{formatPrice(selectedVariant?.price || 0)}₫</p>
              <span className={`text-xs ${selectedVariant && selectedVariant.stock > 0 ? "text-emerald-600" : "text-red-500"}`}>
                {selectedVariant && selectedVariant.stock > 0
                  ? `Còn ${selectedVariant.stock} sản phẩm`
                  : "Hết hàng"}
              </span>
            </div>

            {/* Color Swatches */}
            {colors.length > 0 && (
              <div className="mt-8">
                <p className="mb-3 text-xs uppercase tracking-[0.2em] text-neutral-500">
                  Màu sắc: <strong className="text-neutral-900 dark:text-white">{selectedColor}</strong>
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {colors.map((color) => {
                    const active = selectedColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => selectColor(color)}
                        className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition ${
                          active
                            ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                            : "border-neutral-300 hover:border-black dark:border-neutral-700 dark:hover:border-white"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                          style={{ backgroundColor: getSwatchHex(color) }}
                        />
                        <span>{color}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector + Size Guide */}
            {sizes.length > 0 && (
              <div className="mt-7">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
                    Kích cỡ: <strong className="text-neutral-900 dark:text-white">{selectedVariant?.size}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="flex items-center gap-1.5 text-xs underline underline-offset-4 transition hover:text-neutral-500"
                  >
                    <Ruler size={14} /> Hướng dẫn chọn size
                  </button>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {sizes.map((variant) => {
                    const active = selectedVariant?.id === variant.id;
                    const outOfStock = variant.stock <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        disabled={outOfStock}
                        onClick={() => selectSize(variant.size)}
                        className={`min-w-[52px] rounded-lg border px-4 py-2.5 text-xs font-medium transition ${
                          active
                            ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                            : outOfStock
                              ? "cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400 line-through dark:border-neutral-800 dark:bg-neutral-800/50"
                              : "border-neutral-300 hover:border-black dark:border-neutral-700 dark:hover:border-white"
                        }`}
                      >
                        {variant.size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Actions */}
            {!isAdmin && (
              <div className="mt-8 space-y-3">
                <div className="flex items-center gap-4">
                  <div className="inline-flex items-center rounded-lg border border-neutral-300 dark:border-neutral-700">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="h-12 w-11 text-lg disabled:opacity-35"
                    >
                      −
                    </button>
                    <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(selectedVariant?.stock || 1, q + 1))}
                      disabled={!selectedVariant || quantity >= selectedVariant.stock}
                      className="h-12 w-11 text-lg disabled:opacity-35"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => pushToCart(true)}
                    disabled={!selectedVariant || selectedVariant.stock <= 0}
                    className="h-12 flex-1 rounded-lg bg-black text-xs font-medium uppercase tracking-[0.2em] text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                  >
                    {selectedVariant && selectedVariant.stock > 0 ? "Thêm vào giỏ hàng" : "Hết hàng"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={!selectedVariant || selectedVariant.stock <= 0}
                  className="h-12 w-full rounded-lg border border-black text-xs font-medium uppercase tracking-[0.2em] transition hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white dark:hover:bg-white dark:hover:text-black"
                >
                  Mua ngay
                </button>
              </div>
            )}

            {/* Trust strip */}
            <div className="mt-8 grid grid-cols-2 gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs dark:border-neutral-800 dark:bg-[#171717]">
              <div className="flex items-center gap-2.5 text-neutral-600 dark:text-neutral-300">
                <Truck size={16} className="shrink-0" />
                <span>Freeship đơn từ 500.000₫</span>
              </div>
              <div className="flex items-center gap-2.5 text-neutral-600 dark:text-neutral-300">
                <ShieldCheck size={16} className="shrink-0" />
                <span>Đổi size miễn phí 30 ngày</span>
              </div>
            </div>

            {/* Accordions */}
            <div className="mt-8 divide-y divide-neutral-200 border-y border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              <details open className="py-4">
                <summary className="cursor-pointer text-xs font-medium uppercase tracking-[0.2em]">Mô tả sản phẩm</summary>
                <p className="mt-3 text-sm leading-7 text-neutral-600 dark:text-neutral-400">
                  {product.description || "Thiết kế tinh giản, hiện đại từ bộ sưu tập HyperLane."}
                </p>
              </details>
              {Array.isArray(product.specs) && product.specs.length > 0 && (
                <details className="py-4">
                  <summary className="cursor-pointer text-xs font-medium uppercase tracking-[0.2em]">Thông số & Chất liệu</summary>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-neutral-600 dark:text-neutral-400">
                    {product.specs.map((spec, idx) => (
                      <li key={idx}>{String(spec)}</li>
                    ))}
                  </ul>
                </details>
              )}
              <details className="py-4">
                <summary className="cursor-pointer text-xs font-medium uppercase tracking-[0.2em]">Giao hàng & Đổi trả</summary>
                <p className="mt-3 text-sm leading-7 text-neutral-600 dark:text-neutral-400">
                  Giao hàng toàn quốc từ 2–4 ngày làm việc. Miễn phí vận chuyển cho đơn từ 500.000₫. Hỗ trợ đổi size / đổi mẫu trong vòng 30 ngày kể từ ngày nhận hàng.
                </p>
              </details>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews */}
      <ProductReviews productId={product.id} />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mx-auto max-w-7xl border-t border-neutral-200 px-6 py-16 dark:border-neutral-800 md:px-10 md:py-20">
          <div className="mb-10">
            <p className="mb-3 text-[11px] uppercase tracking-[0.35em] text-neutral-500">Có thể bạn sẽ thích</p>
            <h2 className="text-3xl font-light md:text-4xl">Sản phẩm tương tự</h2>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4 md:gap-x-8">
            {relatedProducts.slice(0, 4).map((item) => (
              <ProductsCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Add-to-Cart Bar */}
      {!isAdmin && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur-md dark:border-neutral-800 dark:bg-[#141414]/95 md:hidden">
          <div className="min-w-0">
            <p className="truncate text-xs text-neutral-500">{product.name}</p>
            <p className="text-base font-medium">{formatPrice(selectedVariant?.price || 0)}₫</p>
          </div>
          <button
            type="button"
            onClick={() => pushToCart(true)}
            disabled={!selectedVariant || selectedVariant.stock <= 0}
            className="shrink-0 rounded-full bg-black px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-white disabled:opacity-40 dark:bg-white dark:text-black"
          >
            {selectedVariant && selectedVariant.stock > 0 ? "Thêm giỏ" : "Hết hàng"}
          </button>
        </div>
      )}

      {/* Size Guide Modal */}
      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />

      {/* Image Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Đóng ảnh phóng to"
            className="absolute right-5 top-5 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20"
          >
            <X size={22} />
          </button>
          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage(gallery[(currentGalleryIndex - 1 + gallery.length) % gallery.length]);
                }}
                aria-label="Ảnh trước"
                className="absolute left-4 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage(gallery[(currentGalleryIndex + 1) % gallery.length]);
                }}
                aria-label="Ảnh tiếp theo"
                className="absolute right-4 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
          <img
            src={selectedImage || "/placeholder-product.svg"}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-lg object-contain"
          />
        </div>
      )}
    </main>
  );
}
