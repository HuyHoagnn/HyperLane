"use client";

import { useEffect, useState } from "react";
import { Ruler, X } from "lucide-react";

const SIZE_CHART = [
  { size: "S", height: "155 - 165", weight: "48 - 57", chest: "86 - 92", waist: "70 - 76", hip: "88 - 94" },
  { size: "M", height: "163 - 172", weight: "56 - 65", chest: "92 - 98", waist: "76 - 82", hip: "94 - 100" },
  { size: "L", height: "170 - 178", weight: "64 - 74", chest: "98 - 104", waist: "82 - 88", hip: "100 - 106" },
  { size: "XL", height: "175 - 183", weight: "73 - 83", chest: "104 - 110", waist: "88 - 94", hip: "106 - 112" },
  { size: "XXL", height: "180 - 190", weight: "82 - 95", chest: "110 - 116", waist: "94 - 100", hip: "112 - 118" },
];

const recommendSize = (heightCm: number, weightKg: number): string => {
  if (!heightCm || !weightKg) return "";
  if (weightKg < 57 && heightCm < 166) return "S";
  if (weightKg < 65 && heightCm < 173) return "M";
  if (weightKg < 74 && heightCm < 179) return "L";
  if (weightKg < 83 && heightCm < 184) return "XL";
  return "XXL";
};

export default function SizeGuideModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("62");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const suggested = recommendSize(Number(height), Number(weight));

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hướng dẫn chọn size"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-6 text-neutral-900 shadow-2xl dark:border-neutral-800 dark:bg-[#161616] dark:text-neutral-100 md:p-8"
      >
        <div className="flex items-start justify-between border-b border-neutral-200 pb-4 dark:border-neutral-800">
          <div>
            <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-neutral-500">
              <Ruler size={13} /> HyperLane Size Guide
            </p>
            <h2 className="mt-2 text-2xl font-light">Bảng quy đổi kích cỡ</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng size"
            className="rounded-full p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-black dark:hover:bg-neutral-800 dark:hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Quick Size Finder */}
        <div className="mt-6 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-[#1d1d1d]">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-neutral-500">
            Gợi ý size nhanh theo số đo của bạn
          </p>
          <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
            <label className="block">
              <span className="mb-1.5 block text-xs text-neutral-500">Chiều cao (cm)</span>
              <input
                type="number"
                min={140}
                max={210}
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black dark:border-neutral-700 dark:bg-[#141414] dark:focus:border-white"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-neutral-500">Cân nặng (kg)</span>
              <input
                type="number"
                min={35}
                max={130}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-black dark:border-neutral-700 dark:bg-[#141414] dark:focus:border-white"
              />
            </label>
            <div className="rounded-lg bg-black px-4 py-2.5 text-center text-white dark:bg-white dark:text-black">
              <p className="text-[10px] uppercase tracking-[0.18em] opacity-75">Size đề xuất</p>
              <p className="text-lg font-semibold">{suggested || "—"}</p>
            </div>
          </div>
        </div>

        {/* Size Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-[10px] uppercase tracking-[0.18em] text-neutral-500 dark:border-neutral-800">
                <th className="py-3 pr-3">Size</th>
                <th className="py-3 px-3">Chiều cao (cm)</th>
                <th className="py-3 px-3">Cân nặng (kg)</th>
                <th className="py-3 px-3">Ngực (cm)</th>
                <th className="py-3 px-3">Eo (cm)</th>
                <th className="py-3 pl-3">Mông (cm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {SIZE_CHART.map((row) => (
                <tr
                  key={row.size}
                  className={
                    row.size === suggested
                      ? "bg-neutral-100 font-medium dark:bg-neutral-800/70"
                      : ""
                  }
                >
                  <td className="py-3 pr-3 font-medium">{row.size}</td>
                  <td className="py-3 px-3">{row.height}</td>
                  <td className="py-3 px-3">{row.weight}</td>
                  <td className="py-3 px-3">{row.chest}</td>
                  <td className="py-3 px-3">{row.waist}</td>
                  <td className="py-3 pl-3">{row.hip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-5 text-xs leading-6 text-neutral-500">
          * Lưu ý: Nếu bạn thích form rộng thoải mái (oversize) hoặc đang phân vân giữa 2 size, hãy chọn tăng lên 1 size. HyperLane hỗ trợ đổi size miễn phí trong vòng 30 ngày.
        </p>
      </div>
    </div>
  );
}
