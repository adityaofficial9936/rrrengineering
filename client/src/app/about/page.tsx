import { sales, range, generatorBrands } from "@/config/business";
import { seo, Timeline } from "@/components/sections";
import { Founder } from "@/components/founder";
import { site } from "@/config/site";
import { Picture } from "@/components/catalog";
export const metadata = seo(
  "About us",
  `Founded in ${site.founded} by ${site.director}, ${site.brand} provides generator and electrical services from Noida.`,
  "/about",
);
export default function Page() {
  return (
    <>
      <Founder about />
      <div className="wrap section grid md:grid-cols-2 gap-10">
        <div>
          <Picture
            src="/images/panels-amf-distribution-row.webp"
            name="Row of electrical control panels"
          />
        </div>
        <div className="prose">
          <h2>Our track record</h2>
          <p>
            We’ve sold over {sales.generators.toLocaleString("en-IN")}{" "}
            generators and over {sales.panels} electrical panels. Our {range}{" "}
            generator range includes {generatorBrands.slice(0, -1).join(", ")}{" "}
            and {generatorBrands.at(-1)}.
          </p>
          <h3>Our mission</h3>
          <p>
            Make reliable backup power easier to plan, install and maintain
            through one engineering team.
          </p>
          <h3>Our vision</h3>
          <p>
            Help sites across our region expand with dependable, maintainable
            electrical systems.
          </p>
          <h3>Why choose us?</h3>
          <p>
            Qualified engineers coordinate transport, installation and testing
            with the right instruments, tools and site schedule.
          </p>
          <h3>Certifications and compliance</h3>
          <p>
            Ask for model-specific emission documentation and RECD compatibility
            checks with your quotation. Company credentials are pending
            verification.
          </p>
        </div>
      </div>
      <Timeline />
    </>
  );
}
