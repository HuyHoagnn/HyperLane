import type { Metadata } from "next";
import ProductDetailClient from "./ProductDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const apiBase = process.env.NEXT_PUBLIC_API_BASE;

  if (apiBase) {
    try {
      const response = await fetch(`${apiBase}/api/products/slug/${slug}`, {
        cache: "no-store",
      });
      if (response.ok) {
        const product = await response.json();
        const title = `${product.name} | HyperLane`;
        const description =
          product.description?.slice(0, 160) ||
          `Mua ngay ${product.name} chính hãng tại HyperLane — Miễn phí vận chuyển đơn từ 500.000₫.`;
        const image = product.thumbnail || product.images?.[0];

        return {
          title,
          description,
          openGraph: {
            title,
            description,
            type: "website",
            ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
          },
        };
      }
    } catch {
      // Fallback to default metadata
    }
  }

  return {
    title: "Chi tiết sản phẩm | HyperLane",
    description: "Khám phá thiết kế thời trang tối giản, hiện đại tại HyperLane.",
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailClient slug={slug} />;
}
