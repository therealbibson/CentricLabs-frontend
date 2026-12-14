import type { MetadataRoute } from "next";

const SITE_URL = "https://centric-labs-frontend.vercel.app";
const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "https://centriclabs-backend.onrender.com";

type ProductSummary = {
  id?: unknown;
  updatedAt?: unknown;
  createdAt?: unknown;
};

async function productRoutes(): Promise<MetadataRoute.Sitemap> {
  try {
    const response = await fetch(`${API_URL}/api/products`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return [];

    const data = (await response.json()) as unknown;
    const products = Array.isArray(data)
      ? (data as ProductSummary[])
      : [];

    return products
      .filter(
        (product): product is ProductSummary & { id: string } =>
          typeof product.id === "string" && product.id.length > 0,
      )
      .map((product) => ({
        url: `${SITE_URL}/shop/${encodeURIComponent(product.id)}`,
        lastModified:
          typeof product.updatedAt === "string"
            ? product.updatedAt
            : typeof product.createdAt === "string"
              ? product.createdAt
              : new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }));
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/shop`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/services`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  return [...pages, ...(await productRoutes())];
}
