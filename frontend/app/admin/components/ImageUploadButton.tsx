"use client";

import { useState } from "react";
import { Upload } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_BASE;

export default function ImageUploadButton({
  label = "Tải ảnh từ máy",
  onUploaded,
}: {
  label?: string;
  onUploaded: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const token = localStorage.getItem("token") || "";
    const formData = new FormData();
    formData.append("image", file);

    setUploading(true);
    setError("");
    try {
      const response = await fetch(`${API}/api/products/upload-image`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) {
        setError(data.message || "Không thể tải ảnh lên");
        return;
      }
      const fullUrl = data.url.startsWith("http") ? data.url : `${API}${data.url}`;
      onUploaded(fullUrl);
    } catch {
      setError("Lỗi kết nối khi tải ảnh");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 px-3.5 py-2 text-xs font-medium transition hover:border-black hover:bg-neutral-100 dark:border-neutral-700 dark:bg-[#1a1a1a] dark:hover:border-white">
        <Upload size={14} />
        <span>{uploading ? "Đang tải lên..." : label}</span>
        <input
          type="file"
          accept="image/*"
          disabled={uploading}
          onChange={handleFileChange}
          className="hidden"
        />
      </label>
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  );
}
