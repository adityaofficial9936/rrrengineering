import local from "next/font/local";
import Link from "next/link";
import { site } from "@/config/site";
import { get } from "@/lib/api";
import { wa } from "@/lib/whatsapp";
import Nav, { Logo } from "@/components/nav";
import { Floating, Call, Whats } from "@/components/contact";
import "./globals.css";
const heading = local({
  src: "../../../node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff2",
  variable: "--heading",
});
const body = local({
  src: [
    {
      path: "../../../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2",
      weight: "400",
    },
    {
      path: "../../../node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2",
      weight: "600",
    },
  ],
  variable: "--body",
});
export const metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: "%s | " + site.name },
  keywords: [
    "diesel generator dealer in Noida",
    "DG set supplier Delhi NCR",
    "AMF panel",
    "servo stabilizer",
    "RECD retrofit",
    "acoustic enclosure",
  ],
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [products, services] = await Promise.all([
    get("categories"),
    get("services"),
  ]);
  return (
    <html lang="en">
      <body className={heading.variable + " " + body.variable}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "LocalBusiness",
              name: site.name,
              alternateName: site.brand,
              foundingDate: String(site.founded),
              founder: {
                "@type": "Person",
                name: site.director,
                jobTitle: "Founder and Director",
                image: new URL(site.portrait, site.url).href,
              },
              logo: new URL("/images/rrr-logo.png", site.url).href,
              url: site.url,
              telephone: site.phones[0],
              email: site.emails[0],
              address: site.address,
            }),
          }}
        />
        <Nav products={products} services={services} />
        <main>{children}</main>
        <section className="band">
          <div className="wrap flex flex-wrap justify-between items-center gap-6">
            <h2>Let’s plan your power supply.</h2>
            <div className="actions">
              <Call />
              <a className="btn" href={wa()}>
                <Whats />
                Get Quote
              </a>
            </div>
          </div>
        </section>
        <footer className="wrap grid gap-8 md:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-5 font-semibold">{site.name}</p>
            <p>{site.address}</p>
            <p className="mt-2 text-sm">GSTIN: {site.gst}</p>
          </div>
          <div className="grid grid-cols-2">
            {[...site.nav, "Industries"].map((n) => (
              <Link key={n} href={n === "Home" ? "/" : "/" + n.toLowerCase()}>
                {n}
              </Link>
            ))}
          </div>
          <div>
            {site.phones.map((p) => (
              <a key={p} className="block mb-2" href={"tel:" + p}>
                {p}
              </a>
            ))}
            <a href={"mailto:" + site.emails[0]}>{site.emails[0]}</a>
          </div>
        </footer>
        <Floating />
      </body>
    </html>
  );
}
