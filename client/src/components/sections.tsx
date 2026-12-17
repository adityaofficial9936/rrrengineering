import Link from "next/link";
import {
  ArrowRight,
  Truck,
  Wrench,
  Settings,
  Activity,
  Package,
  ChartColumn,
  Leaf,
  Cable,
  Volume2,
  Layers,
  Zap,
  Calendar,
  RefreshCw,
} from "lucide-react";
import { Service } from "@/lib/api";
import { Reveal, Sizer } from "./motion";
import { site } from "@/config/site";
export const processSteps = [
  "Enquiry",
  "Site survey",
  "Quotation",
  "Supply and transport",
  "Installation",
  "Commissioning",
  "AMC",
];
export const industries = [
  "Factories and manufacturing",
  "Hospitals",
  "Hotels",
  "Residential societies and high-rises",
  "Data centres and offices",
  "Schools and colleges",
  "Retail and malls",
  "Construction sites",
];
const faq = [
  [
    "How do I choose a generator size?",
    "List equipment that must run together, including the starting load of your largest motor. Use the estimator for a first range, then arrange a site survey.",
  ],
  [
    "What does an AMC include?",
    "Preventive checks, scheduled servicing and an agreed breakdown response. Confirm the visit schedule and parts coverage in your quote.",
  ],
  [
    "Can you retrofit an RECD?",
    "Share the engine model, rating and exhaust layout. We check fit and documentation before recommending a retrofit.",
  ],
  [
    "Do you supply CPCB IV+ generators?",
    "Ask for current model availability and the applicable emission documents with your quotation.",
  ],
  [
    "How long does installation take?",
    "Timing depends on equipment availability, foundation readiness, cable routes and shutdown access. We plan the schedule after a site visit.",
  ],
  [
    "Can you arrange transportation?",
    "Yes. We coordinate loading, transit, unloading and crane or rigging support for generators, panels and transformers.",
  ],
];
export function Json({ value }: { value: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...value,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
export function FAQ() {
  return (
    <Section
      title="Frequently asked questions"
      tag="Planning your installation"
    >
      <Json
        value={{
          "@type": "FAQPage",
          mainEntity: faq.map(([name, text]) => ({
            "@type": "Question",
            name,
            acceptedAnswer: { "@type": "Answer", text },
          })),
        }}
      />
      <div className="grid lg:grid-cols-2 gap-10 mt-8">
        <div>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
        <Sizer />
      </div>
    </Section>
  );
}
export function Section({
  title,
  tag,
  children,
  soft = false,
}: {
  title: string;
  tag: string;
  children: React.ReactNode;
  soft?: boolean;
}) {
  return (
    <section className={soft ? "soft" : ""}>
      <div className="wrap section">
        <Reveal>
          <div className="eyebrow">{tag}</div>
          <h2>{title}</h2>
        </Reveal>
        {children}
      </div>
    </section>
  );
}
export function Services({ items }: { items: Service[] }) {
  return (
    <div className="cards">
      {items.map((p, i) => {
        const Icon =
          [
            Truck,
            Wrench,
            Settings,
            Activity,
            Package,
            ChartColumn,
            Leaf,
            Cable,
            Volume2,
            Layers,
            Zap,
            Calendar,
            RefreshCw,
          ][i] || Zap;
        return (
          <Link key={p.slug} className="card pad" href={"/services/" + p.slug}>
            <Icon className="accent" />
            <h3>{p.name}</h3>
            <p>{p.description}</p>
            <ArrowRight className="mt-5" size={19} />
          </Link>
        );
      })}
    </div>
  );
}
export function Timeline() {
  return (
    <Section tag="Our process" title="From first call to commissioning" soft>
      <ol className="steps">
        {processSteps.map((s, i) => (
          <li key={s}>
            <b>0{i + 1}</b>
            {s}
          </li>
        ))}
      </ol>
    </Section>
  );
}
export function Head({
  title,
  root,
  subtitle,
}: {
  title: string;
  root?: string;
  subtitle: string;
}) {
  return (
    <div className="soft">
      <div className="wrap head">
        <div className="crumb">
          <Link href="/">Home</Link> /{" "}
          {root && (
            <>
              <Link href={"/" + root.toLowerCase()}>{root}</Link> /{" "}
            </>
          )}
          {title}
        </div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}
export function seo(title: string, description: string, path: string) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: title + " | " + site.name,
      description,
      url: path,
      images: ["/images/generator.svg"],
    },
  };
}
