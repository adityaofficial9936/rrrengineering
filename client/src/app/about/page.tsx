import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { sales, range, generatorBrands } from "@/config/business";
import { seo, Timeline } from "@/components/sections";
import { site } from "@/config/site";

export const metadata = seo(
  "About us",
  `Founded in ${site.founded} by ${site.director}, ${site.brand} provides generator and electrical services from Noida.`,
  "/about",
);

const facts = [
  [sales.generators.toLocaleString("en-IN") + "+", "Generators sold"],
  [sales.panels + "+", "Panels sold"],
  [range, "Generator range"],
];

export default function Page() {
  return (
    <>
      <section className="aboutIntro">
        <div className="wrap aboutOverview">
          <div>
            <div className="eyebrow">About {site.brand}</div>
            <h1>
              Serving India since <em>{site.founded}</em>.
            </h1>
            <p>
              {site.director} founded {site.brand} to help businesses and public
              institutions stay operational during power cuts.
            </p>
            <p>
              Based in Noida, our engineers supply and install generators,
              design electrical panels and maintain backup power systems.
            </p>
            <p className="text-sm font-semibold">GSTIN: {site.gst}</p>
            <div className="actions">
              <Link className="btn" href="/contact">
                Talk to our team <ArrowRight size={17} />
              </Link>
              <Link className="btn outlineBtn" href="/services">
                Our services
              </Link>
            </div>
          </div>
          <figure style={{ width: "100%", maxWidth: 300 }}>
            <Image
              src={site.portrait}
              alt={site.director}
              width={300}
              height={300}
              sizes="(max-width: 720px) 88px, 300px"
              priority
            />
            <figcaption>
              <strong>{site.director}</strong>Founder &amp; Director
            </figcaption>
          </figure>
        </div>
      </section>
      <dl className="wrap aboutFacts" aria-label="Company figures">
        {facts.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <section className="wrap aboutWork">
        <div className="aboutImage">
          <Image
            fill
            sizes="(max-width:720px) 92vw, 550px"
            src="/images/panels-amf-distribution-row.webp"
            alt="Electrical distribution cabinets with control panels"
          />
        </div>
        <div>
          <div className="eyebrow">Our approach</div>
          <h2>Power systems built around your site</h2>
          <p>
            We start by identifying what needs to stay on during an outage. That
            helps us size the generator, plan the connections and test the
            system under load.
          </p>
          <ul>
            <li>
              <CheckCircle2 />{" "}
              <span>
                Choose from {generatorBrands.slice(0, -1).join(", ")} and{" "}
                {generatorBrands.at(-1)} generators.
              </span>
            </li>
            <li>
              <CheckCircle2 />{" "}
              <span>
                Coordinate delivery, installation and commissioning with one
                engineering team.
              </span>
            </li>
            <li>
              <CheckCircle2 />{" "}
              <span>
                Plan preventive maintenance around your working hours.
              </span>
            </li>
          </ul>
          <Link className="link" href="/products">
            Explore our products →
          </Link>
        </div>
      </section>
      <section className="wrap aboutPrinciples">
        <div>
          <h3>Our mission</h3>
          <p>
            Make backup power easier to operate and maintain, from the first
            site survey to scheduled servicing.
          </p>
        </div>
        <div>
          <h3>Our vision</h3>
          <p>
            Help more facilities across India keep essential equipment running
            as their power needs grow.
          </p>
        </div>
        <div>
          <h3>Compliance support</h3>
          <p>
            Ask our team about model-specific emission documents and retrofit
            options for your existing generator.
          </p>
        </div>
      </section>
      <Timeline />
    </>
  );
}
