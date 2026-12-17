import { Suspense } from "react";
import { get } from "@/lib/api";
import { Head, seo } from "@/components/sections";
import { Catalog } from "@/components/catalog";
import Loading from "../loading";
export const metadata = seo(
  "Products",
  "Explore generators, AMF panels, stabilizers, RECD and electrical equipment.",
  "/products",
);
export default async function Page() {
  return (
    <>
      <Head
        title="Products"
        subtitle="Compare generators and electrical equipment. Photos are for reference. Please confirm model specifications with our team."
      />
      <div className="wrap section">
        <Suspense fallback={<Loading />}>
          <Catalog items={await get("products")} />
        </Suspense>
      </div>
    </>
  );
}
