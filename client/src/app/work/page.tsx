import { get } from "@/lib/api";
import { Head, seo } from "@/components/sections";
import { Projects } from "@/components/catalog";
export const metadata = seo(
  "Our Work",
  "Explore example industrial installations, changeovers and retrofits.",
  "/work",
);
export default async function Page() {
  return (
    <>
      <Head
        title="Our work"
        subtitle="Explore sample site requirements and proposed solutions. Photos show example equipment and installations."
      />
      <div className="wrap section">
        <Projects rows={await get("projects")} />
      </div>
    </>
  );
}
