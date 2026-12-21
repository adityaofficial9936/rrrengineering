import { get } from "@/lib/api";
import { seo } from "@/components/sections";
import { Catalog } from "@/components/catalog";
export const metadata = seo(
  "Products",
  "Explore generators, AMF panels, stabilizers, RECD and electrical equipment.",
  "/products",
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string | string[];
    brand?: string | string[];
  }>;
}) {
  const [items, params] = await Promise.all([get("products"), searchParams]);
  const category = typeof params.category === "string" ? params.category : "";
  const brand = typeof params.brand === "string" ? params.brand : "";
  return (
    <div className="wrap catalogue">
      <Catalog
        items={items}
        category={category}
        brand={brand}
        key={category + "|" + brand}
      />
      <p className="mt-6 text-sm">
        Photos are for reference. Please confirm model specifications with our
        team.
      </p>
    </div>
  );
}
