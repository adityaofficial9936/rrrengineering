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
  "DG set supplier in Noida for 5 to 1010 kVA generators, panels, installation and AMC.",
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
      <div className="brands">
        <div className="wrap">
          <b>Supplied brands</b>
          <div>
            {[0, 1].map((i) => (
              <div className="track" key={i} aria-hidden={!!i}>
                {[
                  "Cummins",
                  "Kirloskar",
                  "Ashok Leyland",
                  "Mahindra Powerol",
                  "Sterling",
                  "KOEL",
                  "Servostar",
                  "ABB",
                ].map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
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
            [products.length, "Products"],
            [
              services.filter((s) => !s.description.startsWith("Subject"))
                .length,
              "Core services",
            ],
            [8, "Industries"],
            [1010, "Maximum kVA"],
          ].map(([n, l]) => (
            <div key={l}>
              <h2>
                <Count n={+n} />
              </h2>
              {l}
            </div>
          ))}
        </div>
      </div>
      <Section tag="Industries" title="Who we serve">
        <div className="flex flex-wrap gap-3 mt-7">
          {industries.map((s) => (
            <Link key={s} className="pill" href="/industries">
              {s}
            </Link>
          ))}
        </div>
      </Section>
      <Timeline />
      <Section title="Project gallery" tag="Illustrative projects">
        <Projects rows={projects} preview />
      </Section>
      {!!reviews.length && (
        <Section title="Sample testimonials" tag="Illustrative content" soft>
          <Carousel wide label="testimonials">
            {reviews.map((r) => (
              <blockquote key={r.slug} className="card pad">
                <h3>“{r.quote}”</h3>
                <p>{r.name}</p>
              </blockquote>
            ))}
          </Carousel>
        </Section>
      )}
      <FAQ />
    </>
  );
}
