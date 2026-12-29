import {
  generatorBrands,
  generatorCategories,
  ratings,
} from "@/config/business";
import data from "@/data/catalog.json";
export type Product = (typeof data.products)[number] & {
  createdAt?: string;
  brochure?: string;
  imageAlt?: string;
  seo: { title?: string; description?: string };
};
export type Service = (typeof data.services)[number];
export const api =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5051/api/v1";
export async function get<K extends keyof typeof data>(
  key: K,
): Promise<(typeof data)[K]> {
  try {
    const rows = [];
    for (let page = 1; ; page++) {
      const response = await fetch(
        api + "/" + key + (key === "products" ? "?limit=100&page=" + page : ""),
        { next: { revalidate: 300 }, signal: AbortSignal.timeout(3000) },
      );
      if (!response.ok) throw Error();
      const { data: items, meta } = await response.json();
      rows.push(...items);
      if (!items.length || !meta || rows.length >= meta.total) break;
    }
    if (
      !rows.length &&
      process.env.NODE_ENV === "development" &&
      process.env.PREVIEW_SAMPLE_PRODUCTS === "true" &&
      (key === "products" || key === "categories" || key === "services")
    ) {
      return data[key];
    }
    if (key === "products") {
      return (rows as Product[]).filter(
        (p) =>
          !generatorCategories.includes(p.category) ||
          (generatorBrands.includes(p.brand) &&
            p.capacityKVA >= ratings.min &&
            p.capacityKVA <= ratings.max),
      ) as (typeof data)[K];
    }
    return rows as (typeof data)[K];
  } catch {
    return data[key];
  }
}
