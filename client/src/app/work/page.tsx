import Image from "next/image";
import { get } from "@/lib/api";
import { seo } from "@/components/sections";
import { Projects } from "@/components/catalog";

export const metadata = seo(
  "Our Work",
  "Explore example industrial installations, changeovers and retrofits.",
  "/work",
);

export default async function Page() {
  return (
    <>
      <section className="bg-[var(--soft)] border-b border-[var(--edge)]">
        <div className="wrap grid items-center gap-6 py-7 md:grid-cols-2 lg:gap-12 lg:py-9">
          <div>
            <div className="eyebrow">Industrial power projects</div>
            <h1 className="text-[clamp(36px,4vw,58px)]">
              Our <span className="accent">work</span>
              <span className="text-amber">.</span>
            </h1>
            <p className="mt-4 max-w-xl lg:text-lg">
              Explore example projects to see how we plan generator
              installations, electrical panel upgrades and exhaust retrofits
              around each site’s power needs.
            </p>
          </div>
          <Image
            priority
            width={1672}
            height={941}
            className="w-full h-auto rounded-2xl"
            sizes="(min-width: 1440px) 616px, (min-width: 768px) 44vw, 89vw"
            src="/images/work-installation.webp"
            alt="Illustration of engineers reviewing a generator and electrical panel installation at a factory"
          />
        </div>
      </section>
      <div className="wrap pt-7 pb-12">
        <Projects rows={await get("projects")} />
      </div>
    </>
  );
}
