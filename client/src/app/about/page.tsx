import { Head, seo, Timeline } from "@/components/sections";
import { site } from "@/config/site";
import { Picture } from "@/components/catalog";
export const metadata = seo(
  "About us",
  "Meet the Noida team behind our power and instrumentation projects.",
  "/about",
);
export default function Page() {
  return (
    <>
      <Head
        title={"About " + site.name}
        subtitle="Based in Sector 45, Noida, our engineers bring electrical, instrumentation and power project experience to each installation."
      />
      <div className="wrap section grid md:grid-cols-2 gap-10">
        <div>
          <Picture
            src="/images/panels-amf-distribution-row.webp"
            name="Row of electrical control panels"
          />
          <h3>Director’s note · {site.director}</h3>
          <p>
            Our priority is to understand your load, agree on a practical
            delivery schedule and stay available after commissioning.
          </p>
        </div>
        <div className="prose">
          <h2>Our mission</h2>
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
