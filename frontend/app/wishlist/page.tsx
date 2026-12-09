"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";
import ProductsCard from "../components/productsCard";
import { Product } from "../types/types";

export default function WishlistPage() {
  const { wishlistIds } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadWishlistProducts = async () => {
      setLoading(true);
      const token = localStorage.getItem("token");
      try {
        if (token) {
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/wishlist`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          });
          if (response.ok) {
            const data = await response.json();
            setProducts(Array.isArray(data.items) ? data.items : []);
            setLoading(false);
            return;
          }
        }

        if (wishlistIds.length === 0) {
          setProducts([]);
          setLoading(false);
          return;
        }

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/products`, { cache: "no-store" });
        if (res.ok) {
          const all: Product[] = await res.json();
          setProducts(
            Array.isArray(all)
              ? all.filter((item) => wishlistIds.includes(String(item.id)))
              : []
          );
        }
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    void loadWishlistProducts();
  }, [wishlistIds]);

  return (
    <main className="min-h-screen bg-white text-neutral-900 dark:bg-[#111] dark:text-neutral-100">
      <div className="mx-auto max-w-7xl px-6 py-12 md:px-10 md:py-16">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-neutral-200 pb-8 dark:border-neutral-800 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-[11px] uppercase tracking-[0.35em] text-neutral-500">
              HyperLane / Saved Items
            </p>
            <h1 className="text-4xl font-light tracking-tight md:text-5xl">
              Sản phẩm yêu thích
            </h1>
          </div>
          <p className="text-sm text-neutral-500">{products.length} sản phẩm đã lưu</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4 md:gap-x-8">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-3">
                <div className="aspect-[3/4] animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 py-20 text-center dark:border-neutral-700">
            <Heart size={40} strokeWidth={1.2} className="mx-auto mb-4 text-neutral-300 dark:text-neutral-600" />
            <h2 className="text-2xl font-light">Danh sách yêu thích đang trống</h2>
            <p className="mt-2 text-sm text-neutral-500">
              Nhấn biểu tượng trái tim trên sản phẩm bạn thích để lưu lại xem sau.
            </p>
            <Link
              href="/sanpham"
              className="mt-7 inline-block bg-black px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-white transition hover:bg-neutral-800 dark:bg-white dark:text-black"
            >
              Khám phá bộ sưu tập
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4 md:gap-x-8">
            {products.map((product) => (
              <ProductsCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
