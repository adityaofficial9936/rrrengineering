import { site } from "@/config/site";
import { get } from "@/lib/api";
export const revalidate = 300;
export default async function sitemap() {
  return [
    "",
    "about",
    "products",
    "services",
    "contact",
    "industries",
    "work",
    ...(await get("products")).map((i) => "products/" + i.slug),
    ...(await get("services")).map((i) => "services/" + i.slug),
  ].map((path) => ({ url: site.url + "/" + path }));
}
