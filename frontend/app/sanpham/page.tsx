"use client";

import { useCallback, useEffect, useState } from "react";
import ProductsCard from "../components/productsCard";
import { Product, Category } from "../types/types";
import { ChevronDown, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";

const PRODUCTS_PER_PAGE = 8;

type FilterOption = { id: number | string; name: string };

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sizes, setSizes] = useState<FilterOption[]>([]);
  const [colors, setColors] = useState<FilterOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [initialized, setInitialized] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedSize, setSelectedSize] = useState("all");
  const [selectedColor, setSelectedColor] = useState("all");
  const [price, setPrice] = useState("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState("newest");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  // Initialize filter state from URL query params + load filter metadata
  useEffect(() => {
    queueMicrotask(() => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const urlCategory = params.get("category");
        const urlQ = params.get("q");
        const urlSize = params.get("size");
        const urlColor = params.get("color");
        const urlPrice = params.get("price");
        const urlSort = params.get("sort");
        const urlStock = params.get("inStock");
        const urlPage = Number(params.get("page") || "1");

        if (urlCategory) setCategory(urlCategory);
        if (urlQ) {
          setSearch(urlQ);
          setDebouncedSearch(urlQ);
        }
        if (urlSize) setSelectedSize(urlSize);
        if (urlColor) setSelectedColor(urlColor);
        if (urlPrice) setPrice(urlPrice);
        if (urlSort) setSort(urlSort);
        if (urlStock === "true") setInStockOnly(true);
        if (Number.isInteger(urlPage) && urlPage > 0) setCurrentPage(urlPage);
      }
      setInitialized(true);
    });

    const apiBase = process.env.NEXT_PUBLIC_API_BASE;
    Promise.all([
      fetch(`${apiBase}/api/categories`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch(`${apiBase}/api/products/options`).then((r) => (r.ok ? r.json() : { sizes: [], colors: [] })).catch(() => ({ sizes: [], colors: [] })),
    ]).then(([catData, optData]) => {
      setCategories(Array.isArray(catData) ? catData : []);
      setSizes(Array.isArray(optData?.sizes) ? optData.sizes : []);
      setColors(Array.isArray(optData?.colors) ? optData.colors : []);
    });
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadProducts = useCallback(async () => {
    if (!initialized) return;
    setLoading(true);
    setError("");

    const params = new URLSearchParams();
    params.set("paginated", "true");
    params.set("page", String(currentPage));
    params.set("limit", String(PRODUCTS_PER_PAGE));

    if (debouncedSearch) params.set("q", debouncedSearch);
    if (category !== "all") params.set("category", category);
    if (selectedSize !== "all") params.set("size", selectedSize);
    if (selectedColor !== "all") params.set("color", selectedColor);
    if (inStockOnly) params.set("inStock", "true");
    if (sort !== "newest") params.set("sort", sort);

    if (price === "under200") {
      params.set("maxPrice", "200000");
    } else if (price === "200to400") {
      params.set("minPrice", "200000");
      params.set("maxPrice", "400000");
    } else if (price === "over400") {
      params.set("minPrice", "400000");
    }

    // Sync clean query params to browser URL
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams();
      if (debouncedSearch) urlParams.set("q", debouncedSearch);
      if (category !== "all") urlParams.set("category", category);
      if (selectedSize !== "all") urlParams.set("size", selectedSize);
      if (selectedColor !== "all") urlParams.set("color", selectedColor);
      if (price !== "all") urlParams.set("price", price);
      if (inStockOnly) urlParams.set("inStock", "true");
      if (sort !== "newest") urlParams.set("sort", sort);
      if (currentPage > 1) urlParams.set("page", String(currentPage));
      const qs = urlParams.toString();
      window.history.replaceState(null, "", qs ? `/sanpham?${qs}` : "/sanpham");
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE}/api/products?${params.toString()}`,
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error(`Products request failed with status ${response.status}`);
      }
      const data = await response.json();
      if (Array.isArray(data)) {
        setProducts(data);
        setTotalProducts(data.length);
        setTotalPages(1);
      } else {
        setProducts(Array.isArray(data.items) ? data.items : []);
        setTotalProducts(Number(data.total) || 0);
        setTotalPages(Math.max(1, Number(data.totalPages) || 1));
      }
    } catch (requestError) {
      console.warn("Không thể tải danh sách sản phẩm:", requestError);
      setProducts([]);
      setError("Không thể kết nối đến hệ thống sản phẩm. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, [initialized, currentPage, debouncedSearch, category, selectedSize, selectedColor, price, inStockOnly, sort]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadProducts();
    });
  }, [loadProducts]);

  const changePage = (page: number) => {
    setCurrentPage(page);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setCategory("all");
    setSelectedSize("all");
    setSelectedColor("all");
    setPrice("all");
    setInStockOnly(false);
    setSort("newest");
    setCurrentPage(1);
  };

  const hasActiveFilter =
    Boolean(debouncedSearch) ||
    category !== "all" ||
    selectedSize !== "all" ||
    selectedColor !== "all" ||
    price !== "all" ||
    inStockOnly ||
    sort !== "newest";

  return (
    <main className="min-h-screen bg-white text-neutral-900 dark:bg-[#111] dark:text-neutral-100">
      <div className="mx-auto max-w-7xl px-6 py-12 md:px-10 md:py-16">
        {/* Heading */}
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-neutral-200 pb-8 dark:border-neutral-800 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-[11px] uppercase tracking-[0.35em] text-neutral-500">
              HyperLane Collection
            </p>
            <h1 className="text-4xl font-light tracking-tight md:text-5xl">
              Tất cả sản phẩm
            </h1>
          </div>
          <p className="text-sm text-neutral-500">
            Hiển thị <strong>{products.length}</strong> / {totalProducts} thiết kế
          </p>
        </div>

        {/* Filter Bar */}
        <div className="mb-10 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-[#171717] md:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-neutral-500">
              <SlidersHorizontal size={14} /> Bộ lọc thời trang
            </div>
            <div className="flex items-center gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setCurrentPage(1);
                  }}
                  className="h-4 w-4 accent-black dark:accent-white"
                />
                Chỉ hiện còn hàng
              </label>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-xs text-neutral-500 underline underline-offset-4 hover:text-black dark:hover:text-white"
                >
                  <RotateCcw size={12} /> Xóa bộ lọc
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {/* Search */}
            <div className="relative xl:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo tên sản phẩm..."
                aria-label="Tìm sản phẩm"
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-9 text-sm outline-none transition focus:border-black dark:border-neutral-700 dark:bg-[#141414] dark:focus:border-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setDebouncedSearch("");
                    setCurrentPage(1);
                  }}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black dark:hover:text-white"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Category */}
            <SelectBox
              label="Danh mục"
              value={category}
              onChange={(val) => {
                setCategory(val);
                setCurrentPage(1);
              }}
            >
              <option value="all">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </SelectBox>

            {/* Size */}
            <SelectBox
              label="Kích cỡ"
              value={selectedSize}
              onChange={(val) => {
                setSelectedSize(val);
                setCurrentPage(1);
              }}
            >
              <option value="all">Tất cả size</option>
              {sizes.map((s) => (
                <option key={s.id} value={s.name}>
                  Size {s.name}
                </option>
              ))}
            </SelectBox>

            {/* Color */}
            <SelectBox
              label="Màu sắc"
              value={selectedColor}
              onChange={(val) => {
                setSelectedColor(val);
                setCurrentPage(1);
              }}
            >
              <option value="all">Tất cả màu</option>
              {colors.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </SelectBox>

            {/* Price / Sort combined row or 6th col */}
            <SelectBox
              label="Mức giá"
              value={price}
              onChange={(val) => {
                setPrice(val);
                setCurrentPage(1);
              }}
            >
              <option value="all">Tất cả mức giá</option>
              <option value="under200">Dưới 200.000₫</option>
              <option value="200to400">200.000₫ – 400.000₫</option>
              <option value="over400">Trên 400.000₫</option>
            </SelectBox>
          </div>

          <div className="mt-3 flex justify-end">
            <div className="w-full sm:w-56">
              <SelectBox
                label="Sắp xếp"
                value={sort}
                onChange={(val) => {
                  setSort(val);
                  setCurrentPage(1);
                }}
              >
                <option value="newest">Mới nhất</option>
                <option value="price-asc">Giá thấp đến cao</option>
                <option value="price-desc">Giá cao đến thấp</option>
                <option value="name">Tên A – Z</option>
              </SelectBox>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-8 rounded-xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="mt-3 border border-current px-4 py-1.5 text-xs uppercase tracking-[0.16em]"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Product Grid or Skeleton */}
        {loading ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4 md:gap-x-8">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="space-y-3">
                <div className="aspect-[3/4] animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-3 w-20 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 py-20 text-center dark:border-neutral-700">
            <p className="text-xl font-light">Không tìm thấy sản phẩm phù hợp</p>
            <p className="mt-2 text-sm text-neutral-500">
              Hãy thử thay đổi bộ lọc size, màu sắc hoặc từ khóa tìm kiếm.
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 bg-black px-7 py-3 text-xs uppercase tracking-[0.18em] text-white dark:bg-white dark:text-black"
              >
                Xem tất cả sản phẩm
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4 md:gap-x-8">
            {products.map((product) => (
              <ProductsCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-14 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => changePage(Math.max(1, currentPage - 1))}
              disabled={currentPage <= 1}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-xs uppercase tracking-[0.14em] transition hover:border-black disabled:opacity-35 dark:border-neutral-700 dark:hover:border-white"
            >
              Trước
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => changePage(page)}
                className={`h-9 w-9 rounded-lg border text-xs font-medium transition ${
                  page === currentPage
                    ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                    : "border-neutral-300 hover:border-black dark:border-neutral-700 dark:hover:border-white"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              onClick={() => changePage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage >= totalPages}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-xs uppercase tracking-[0.14em] transition hover:border-black disabled:opacity-35 dark:border-neutral-700 dark:hover:border-white"
            >
              Sau
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

function SelectBox({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-xl border border-neutral-200 bg-white pl-3.5 pr-9 text-sm outline-none transition focus:border-black dark:border-neutral-700 dark:bg-[#141414] dark:focus:border-white"
      >
        {children}
      </select>
      <ChevronDown
        size={15}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400"
      />
    </div>
  );
}
