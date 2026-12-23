"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Save, Star, Trash2 } from "lucide-react";
import AdminShell from "../../../components/AdminShell";
import ImageUploadButton from "../../../components/ImageUploadButton";
import { useToast } from "../../../../context/ToastContext";

const API = process.env.NEXT_PUBLIC_API_BASE;

type VariantRow = { id?: number; size: string; color: string; price: string; stock: string; image: string };
type ProductOptions = { sizes: string[]; colors: string[] };
type CategoryOption = { id: number; name: string };
type ProductResponse = {
  id: string | number;
  name: string;
  slug: string;
  categoryId: string | number;
  description?: string;
  thumbnail?: string;
  images?: string[];
  specs?: string[];
  hot?: boolean;
  variants?: Array<{
    id?: number;
    size: string | { name: string };
    color: string | { name: string };
    price: number;
    stock: number;
    image?: string | null;
  }>;
};

const INPUT_CLASS =
  "w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white dark:border-neutral-700 dark:bg-[#121212] dark:text-neutral-100 dark:focus:border-white";

export default function AdminProductEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [images, setImages] = useState("");
  const [specs, setSpecs] = useState("");
  const [hot, setHot] = useState(false);
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [options, setOptions] = useState<ProductOptions>({ sizes: [], colors: [] });
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/categories`)
      .then((response) => response.json())
      .then((data: CategoryOption[]) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setError("Không thể tải danh sách danh mục"));
  }, []);

  useEffect(() => {
    fetch(`${API}/api/products/options`)
      .then((response) => {
        if (!response.ok) throw new Error("Không thể tải danh sách biến thể");
        return response.json();
      })
      .then((data: { sizes?: Array<{ name: string }>; colors?: Array<{ name: string }> }) => {
        setOptions({
          sizes: (data.sizes || []).map((item) => item.name),
          colors: (data.colors || []).map((item) => item.name),
        });
      })
      .catch(() => setError("Không thể tải danh sách size và màu từ cơ sở dữ liệu"));
  }, []);

  useEffect(() => {
    params.then((p) => setId(p.id));
  }, [params]);

  useEffect(() => {
    if (!id) return;
    const token = localStorage.getItem("token") || "";
    fetch(`${API}/api/products/admin`, {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then((list: ProductResponse[]) => {
        const prod = Array.isArray(list) ? list.find((p) => String(p.id) === id) : undefined;
        if (prod) {
          setName(prod.name);
          setSlug(prod.slug);
          setCategoryId(String(prod.categoryId));
          setDescription(prod.description || "");
          setThumbnail(prod.thumbnail || "");
          setImages((prod.images || []).join("\n"));
          setSpecs((prod.specs || []).join("\n"));
          setHot(!!prod.hot);
          setVariants(
            (prod.variants || []).map((v) => ({
              id: v.id,
              size: typeof v.size === "object" ? v.size.name : v.size,
              color: typeof v.color === "object" ? v.color.name : v.color,
              price: String(v.price),
              stock: String(v.stock),
              image: v.image || "",
            }))
          );
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Không thể tải thông tin sản phẩm");
        setLoading(false);
      });
  }, [id]);

  const updateVariant = (i: number, field: keyof VariantRow, value: string) => {
    setVariants((prev) => prev.map((v, idx) => (idx === i ? { ...v, [field]: value } : v)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const token = localStorage.getItem("token");
    const payload = {
      name,
      slug,
      categoryId,
      description,
      thumbnail,
      images: images.split("\n").map((s) => s.trim()).filter(Boolean),
      specs: specs.split("\n").map((s) => s.trim()).filter(Boolean),
      hot,
      variants: variants.map((variant) => ({
        id: variant.id,
        size: variant.size,
        color: variant.color,
        price: Number(variant.price),
        stock: Number(variant.stock),
        image: variant.image.trim() || null,
      })),
    };
    const res = await fetch(`${API}/api/products/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res.ok) {
      showToast("Đã cập nhật sản phẩm thành công", "success");
      router.push("/admin/products");
    } else {
      const data = await res.json().catch(() => ({}));
      const msg = data.message || "Cập nhật thất bại";
      setError(msg);
      showToast(msg, "error");
    }
  };

  const galleryList = images
    .split("\n")
    .map((image) => image.trim())
    .filter(Boolean);

  if (loading) {
    return (
      <AdminShell>
        <main className="mx-auto max-w-4xl space-y-5">
          <div className="h-24 animate-pulse rounded-2xl bg-neutral-200/70 dark:bg-neutral-800" />
          <div className="h-96 animate-pulse rounded-2xl bg-neutral-200/70 dark:bg-neutral-800" />
        </main>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <main className="mx-auto max-w-4xl space-y-6 pb-8">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition hover:text-neutral-900 dark:hover:text-white"
        >
          <ArrowLeft size={14} /> Quay lại danh sách sản phẩm
        </Link>

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.3em] text-neutral-400">
              Product studio
            </p>
            <h1 className="text-2xl font-light tracking-tight sm:text-4xl">Sửa Sản Phẩm</h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Cập nhật thông tin sản phẩm, hình ảnh và các biến thể đang bán.
            </p>
          </div>
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={name || "Ảnh sản phẩm"}
              className="h-20 w-16 shrink-0 rounded-2xl border border-neutral-200 bg-neutral-100 object-cover shadow-xs dark:border-neutral-700 sm:h-24 sm:w-20"
            />
          ) : (
            <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-2xl bg-neutral-100 text-center text-[10px] uppercase text-neutral-400 dark:bg-neutral-800 sm:h-24 sm:w-20">
              Chưa có ảnh
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info Card */}
          <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-[#171717] sm:p-7">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Thông tin cơ bản
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Tên sản phẩm" value={name} onChange={setName} required />
              <Field label="Slug (đường dẫn)" value={slug} onChange={setSlug} required />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor="product-category" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Danh mục <span className="text-rose-500">*</span>
                </label>
                <Link href="/admin/categories" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                  Quản lý danh mục
                </Link>
              </div>
              <select
                id="product-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={INPUT_CLASS}
                required
              >
                <option value="">Chọn danh mục</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Mô tả sản phẩm
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả chất liệu, form dáng, phong cách phối đồ..."
                className={INPUT_CLASS}
                rows={4}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Thông số nổi bật (mỗi dòng 1 ý)
              </label>
              <textarea
                value={specs}
                onChange={(e) => setSpecs(e.target.value)}
                placeholder="Chất liệu 100% Cotton&#10;Form Regular Fit&#10;Giặt máy ở nhiệt độ thường"
                className={INPUT_CLASS}
                rows={3}
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 transition hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#121212]">
              <div className="flex items-center gap-2.5">
                <Star size={16} className={hot ? "fill-amber-400 text-amber-400" : "text-neutral-400"} />
                <div>
                  <p className="text-sm font-medium">Sản phẩm nổi bật</p>
                  <p className="text-xs text-neutral-500">Hiển thị ưu tiên ở mục Sản phẩm nổi bật trên trang chủ</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={hot}
                onChange={(e) => setHot(e.target.checked)}
                className="h-4 w-4 accent-neutral-900 dark:accent-white"
              />
            </label>
          </section>

          {/* Media Card */}
          <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-[#171717] sm:p-7">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Hình ảnh sản phẩm
            </h2>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <Field label="Ảnh đại diện (URL)" value={thumbnail} onChange={setThumbnail} />
              </div>
              <div className="shrink-0">
                <ImageUploadButton label="Upload ảnh đại diện" onUploaded={setThumbnail} />
              </div>
            </div>

            {thumbnail && (
              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-[#121212]">
                <img
                  src={thumbnail}
                  alt="Xem trước ảnh đại diện"
                  className="h-56 w-full object-contain sm:h-64"
                />
              </div>
            )}

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  Thư viện ảnh phụ (mỗi dòng 1 URL)
                </label>
                <ImageUploadButton
                  label="+ Upload thêm ảnh"
                  onUploaded={(url) => setImages((prev) => (prev.trim() ? `${prev.trim()}\n${url}` : url))}
                />
              </div>
              <textarea
                value={images}
                onChange={(e) => setImages(e.target.value)}
                placeholder="https://..."
                className={INPUT_CLASS}
                rows={3}
              />
            </div>

            {galleryList.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {galleryList.map((image, idx) => (
                  <img
                    key={`${image}-${idx}`}
                    src={image}
                    alt={`Ảnh sản phẩm ${idx + 1}`}
                    className="h-24 w-full rounded-xl border border-neutral-200 object-cover dark:border-neutral-700"
                  />
                ))}
              </div>
            )}
          </section>

          {/* Variants Card */}
          <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-[#171717] sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
                  Biến thể sản phẩm ({variants.length})
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Cấu hình size, màu sắc, giá bán, tồn kho và ảnh riêng cho từng màu.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [...prev, { size: "", color: "", price: "0", stock: "0", image: "" }])
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-3.5 py-2 text-xs font-medium transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
              >
                <Plus size={14} /> Thêm biến thể
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((v, i) => (
                <div
                  key={v.id ?? `new-${i}`}
                  className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-[#131313]"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-neutral-500">
                      Biến thể #{i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setVariants((prev) => prev.filter((_, index) => index !== i))}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-500 transition hover:text-rose-700"
                    >
                      <Trash2 size={13} /> Xóa
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-[11px] text-neutral-500">Size *</label>
                      <select
                        value={v.size}
                        onChange={(event) => updateVariant(i, "size", event.target.value)}
                        className={INPUT_CLASS}
                        required
                      >
                        <option value="">Chọn size</option>
                        {[...new Set([...options.sizes, v.size].filter(Boolean))].map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-neutral-500">Màu sắc *</label>
                      <select
                        value={v.color}
                        onChange={(event) => updateVariant(i, "color", event.target.value)}
                        className={INPUT_CLASS}
                        required
                      >
                        <option value="">Chọn màu</option>
                        {[...new Set([...options.colors, v.color].filter(Boolean))].map((color) => (
                          <option key={color} value={color}>
                            {color}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-neutral-500">Giá (VNĐ)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={v.price}
                        onChange={(event) => updateVariant(i, "price", event.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-neutral-500">Tồn kho</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={v.stock}
                        onChange={(event) => updateVariant(i, "stock", event.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div className="mt-2.5">
                    <label className="mb-1 block text-[11px] text-neutral-500">
                      URL ảnh theo màu (không bắt buộc)
                    </label>
                    <input
                      placeholder="https://..."
                      value={v.image}
                      onChange={(event) => updateVariant(i, "image", event.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Submit Actions */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link
              href="/admin/products"
              className="inline-flex items-center justify-center rounded-full border border-neutral-300 px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] transition hover:border-black dark:border-neutral-700 dark:hover:border-white"
            >
              Hủy
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-900 px-8 py-3 text-xs font-medium uppercase tracking-[0.18em] text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <Save size={15} />
              {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        </form>
      </main>
    </AdminShell>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={INPUT_CLASS}
      />
    </div>
  );
}
