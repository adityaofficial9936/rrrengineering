import { Founder } from "@/components/founder";
import { Clients, Testimonials } from "@/components/clients";
import { generatorBrands, range, ratings, sales } from "@/config/business";
import { readFileSync } from "node:fs";
import Link from "next/link";
import { Boxes, Wrench, ArrowRight } from "lucide-react";
import { Hero, Count, Carousel } from "@/components/motion";
import {
  Section,
  FAQ,
  Timeline,
  Services,
  industries,
  seo,
} from "@/components/sections";
import { get } from "@/lib/api";
import { Card, Projects } from "@/components/catalog";
export const revalidate = 300;
export const metadata = seo(
  "Industrial Power Solutions in Noida",
  `DG set supplier in Noida for ${range} generators, panels, installation and AMC.`,
  "/",
);
export default async function Home() {
  const [products, services, projects, reviews] = await Promise.all([
    get("products"),
    get("services"),
    get("projects"),
    get("testimonials"),
  ]);
  return (
    <>
      <Hero
        generator={readFileSync(
          process.cwd() + "/public/images/generator.svg",
          "utf8",
        ).replace(/^<svg[^>]*>|<\/svg>$/g, "")}
      />
      <section className="brands" aria-label="Generator brands">
        <div className="wrap">
          <b>Generator brands</b>
          <div className="brandWindow">
            {[false, true].map((duplicate) => (
              <div
                className="generatorMakes"
                key={duplicate ? "repeat" : "original"}
                aria-hidden={duplicate || undefined}
              >
                {generatorBrands.map((brand) => (
                  <Link
                    key={brand}
                    tabIndex={duplicate ? -1 : undefined}
                    href={"/products?brand=" + encodeURIComponent(brand)}
                  >
                    {brand}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="wrap sell grid md:grid-cols-2 gap-6">
        {["We Sell", "We Serve"].map((name, i) => (
          <Link
            className="card"
            key={name}
            href={i ? "/services" : "/products"}
          >
            <div>{i ? <Wrench /> : <Boxes />}</div>
            <div>
              <h2>{name}</h2>
              <p>
                {i
                  ? "Transportation, installation, commissioning, AMC, repairs, retrofits and electrical works."
                  : "DG sets, panels, stabilizers, transformers, RECD, acoustic enclosures and earthing materials."}
              </p>
            </div>
            <ArrowRight />
          </Link>
        ))}
      </div>
      <Section soft tag="Our catalogue" title="Featured products">
        <Carousel label="products">
          {products
            .filter((p) => p.isFeatured)
            .map((p) => (
              <Card key={p.slug} p={p} />
            ))}
        </Carousel>
        <Link href="/products" className="link">
          Browse all products →
        </Link>
      </Section>
      <Section tag="Engineering support" title="Our services">
        <Services items={services.slice(0, 6)} />
        <Link className="link" href="/services">
          All services →
        </Link>
      </Section>
      <div className="band">
        <div className="wrap flex flex-wrap justify-around gap-8 text-center">
          {[
            [sales.generators, "Generators sold"],
            [sales.panels, "Panels sold"],
            [
              services.filter((s) => !s.description.startsWith("Subject"))
                .length,
              "Core services",
            ],

            [ratings.max, "Maximum kVA"],
          ].map(([n, l]) => (
            <div key={l}>
              <h2>
                <Count n={+n} />
                {String(l).endsWith("sold") && "+"}
              </h2>
              {l}
            </div>
          ))}
        </div>
      </div>
      <Clients />
      <Section soft tag="Industries" title="Who we serve">
        <div className="flex flex-wrap gap-3 mt-7">
          {industries.map((s) => (
            <Link key={s} className="pill" href="/industries">
              {s}
            </Link>
          ))}
        </div>
      </Section>
      <Founder />
      <Timeline />
      {!!projects.length && (
        <Section title="Project gallery" tag="Illustrative projects">
          <Projects rows={projects} preview />
        </Section>
      )}
      <Testimonials reviews={reviews} />
      <FAQ />
    </>
  );
}
