import { range } from "@/config/business";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Wrench,
  Cable,
  Settings,
  ShieldCheck,
  Gauge,
  Leaf,
  Phone,
  ClipboardList,
  MapPin,
  CalendarDays,
} from "lucide-react";
import { get } from "@/lib/api";
import { seo } from "@/components/sections";
import { Whats } from "@/components/contact";
import { wa } from "@/lib/whatsapp";
import { site } from "@/config/site";
import photos from "@/data/photos.json";
import styles from "./services.module.css";

export const metadata = seo(
  "Generator & Electrical Services",
  "Plan a DG installation, schedule preventive maintenance or request electrical repairs and emission retrofit support in Noida.",
  "/services",
);

const highlights = [
  {
    slug: "installation-and-commissioning",
    title: "Installation & Commissioning",
    image: "/images/dg-kirloskar-green-installed.webp",
    icon: Settings,
    scope:
      "Foundation checks, alignment, exhaust routing, cabling and earthing. We test the generator under load before handover.",
  },
  {
    slug: "amc-and-preventive-maintenance",
    title: "Annual Maintenance (AMC)",
    image: "/images/panel-abb-breaker-internals.webp",
    icon: Wrench,
    scope:
      "Plan inspections around your operating hours. We check batteries, fluids and filters and agree on a service schedule with your team.",
  },
  {
    slug: "panel-fabrication-and-electrical-work",
    title: "Electrical Panels & Cabling",
    image: "/images/panels-amf-distribution-row.webp",
    icon: Cable,
    scope:
      "We fabricate control and distribution panels, lay and terminate cables and test connections before commissioning.",
  },
  {
    slug: "recd-and-cpcb-iv-consultation",
    title: "RECD & CPCB IV+ Consultation",
    image: "/images/recd-unit-closeup.webp",
    icon: Leaf,
    scope:
      "Share your engine details and exhaust layout. We review retrofit compatibility and the emission documents for your equipment.",
  },
  {
    slug: "dg-pipeline-cladding",
    title: "Exhaust Pipe Cladding",
    image: "/images/dg-powerol-exhaust-cladding.webp",
    icon: Gauge,
    scope:
      "We measure the exhaust route and fit insulation and metal cladding to exposed pipes and silencers to reduce surface heat.",
  },
  {
    slug: "chemical-earthing",
    title: "Chemical Earthing",
    image: "/images/earthing-copper-bonded-electrodes.webp",
    icon: ShieldCheck,
    scope:
      "We assess ground conditions, select copper-bonded or GI electrodes and check earth resistance after installation.",
  },
] as const;

const stages = [
  [
    "Site survey",
    "We review the equipment rating, available space, access route and existing electrical connections.",
  ],
  [
    "Scope and quotation",
    "You receive a breakdown of the equipment, labour and transport involved, along with a proposed schedule.",
  ],
  [
    "Installation and testing",
    "Our engineers coordinate the shutdown, complete the connections and check operation under load.",
  ],
  [
    "Handover and maintenance",
    "We walk your team through the controls and agree on service intervals based on operating hours.",
  ],
];

export default async function Page() {
  const services = await get("services");
  const featured = highlights.filter((h) =>
    services.some((s) => s.slug === h.slug),
  );
  const other = services.filter(
    (s) => !featured.some((h) => h.slug === s.slug),
  );
  return (
    <>
      <section className={styles.hero}>
        <div className="wrap">
          <div className={styles.copy}>
            <div className="eyebrow">Engineering services · Noida</div>
            <h1>
              Generator &amp; <br />
              <em>Electrical Services</em>
            </h1>
            <p>
              We install, test and maintain {range} generators, along with the
              panels, cabling and earthing that connect them to your site.
            </p>
            <div className="actions">
              <a
                className="btn"
                href={wa(
                  "I’d like to arrange a site visit. What details do you need?",
                  "/services",
                )}
              >
                <Whats /> Request a Site Visit
              </a>
              <a className={styles.call} href={"tel:" + site.phones[0]}>
                <Phone size={17} />
                Call an Engineer
              </a>
            </div>
          </div>
        </div>
        <div className={styles.heroPhoto}>
          <Image
            priority
            fill
            src="/images/generator-inspection.webp"
            alt="Engineer checking the controller of a generator set"
            sizes="(max-width: 760px) 100vw, 54vw"
          />
        </div>
      </section>
      {services.length > 0 && (
        <section className={"wrap " + styles.directory}>
          <div className={styles.heading}>
            <h2>Our services</h2>
            <a href="#process">
              How we work <ArrowRight size={17} />
            </a>
          </div>
          <div className={styles.grid}>
            {featured.map(({ slug, title, image, icon: Icon, scope }) => (
              <Link
                href={"/services/" + slug}
                key={slug}
                className={"card " + styles.tile}
              >
                <div className={styles.photo}>
                  <Image
                    fill
                    src={image}
                    alt={photos[image].alt}
                    placeholder="blur"
                    blurDataURL={photos[image].blur}
                    sizes="(max-width:640px) 94vw,(max-width:1023px) 47vw, 420px"
                  />
                  <span>
                    <Icon size={23} />
                  </span>
                </div>
                <div className={styles.content}>
                  <h3>{title}</h3>
                  <p>{scope}</p>
                  <span>
                    View service <ArrowRight size={17} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
          {other.length > 0 && (
            <>
              <h2 className={styles.additional}>Additional support</h2>
              <div className={styles.support}>
                {other.map((s) => (
                  <Link key={s.slug} href={"/services/" + s.slug}>
                    <div>
                      <h3>{s.name}</h3>
                      <p>{s.description}</p>
                    </div>
                    <ArrowUpRight size={20} />
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      )}
      <section id="process" className={"soft " + styles.process}>
        <div className="wrap">
          <div className="eyebrow">How we work</div>
          <h2>From site survey to handover</h2>
          <ol>
            {stages.map(([title, description], i) => (
              <li key={title}>
                <b>0{i + 1}</b>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className={"wrap " + styles.visit}>
        <div className={styles.visitPhoto}>
          <Image
            fill
            src="/images/panel-control-wiring-interior.webp"
            alt="Control panel relays and wiring"
            sizes="(max-width:760px) 95vw, 40vw"
          />
        </div>
        <div>
          <div className="eyebrow">Prepare for your visit</div>
          <h2>What to send with your enquiry</h2>
          <ul>
            <li>
              <MapPin />
              Site address and any access restrictions
            </li>
            <li>
              <ClipboardList />
              Equipment model, kVA rating and a photo of the nameplate
            </li>
            <li>
              <CalendarDays />
              Preferred visit date and available shutdown window
            </li>
          </ul>
          <Link className="btn" href="/contact">
            Send an enquiry <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
