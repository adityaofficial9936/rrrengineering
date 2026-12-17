import { get } from "@/lib/api";
import { Services, Head, seo, Timeline } from "@/components/sections";
export const metadata = seo(
  "Services",
  "Generator transportation, installation, repairs, maintenance and electrical work in Noida.",
  "/services",
);
export default async function Page() {
  return (
    <>
      <Head
        title="Services"
        subtitle="Get engineering support from the first survey through preventive maintenance."
      />
      <div className="wrap section">
        <Services items={await get("services")} />
      </div>
      <Timeline />
    </>
  );
}
