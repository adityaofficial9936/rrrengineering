import { get } from "@/lib/api";
import { notFound } from "next/navigation";
import { Head, Json, seo } from "@/components/sections";
import { Form } from "@/components/form";
import { Whats } from "@/components/contact";
import { wa } from "@/lib/whatsapp";
import { site } from "@/config/site";
import Link from "next/link";
type Props = { params: Promise<{ slug: string }> };
async function find({ params }: Props) {
  const { slug } = await params;
  return (await get("services")).find((s) => s.slug === slug) || notFound();
}
export async function generateMetadata(props: Props) {
  const s = await find(props);
  return seo(s.name, s.description, "/services/" + s.slug);
}
export default async function Page(props: Props) {
  const s = await find(props);
  return (
    <>
      <Json
        value={{
          "@type": "Service",
          name: s.name,
          description: s.description,
          provider: {
            "@type": "LocalBusiness",
            name: site.name,
            url: site.url,
          },
        }}
      />
      <Head title={s.name} root="Services" subtitle={s.description} />
      <div className="wrap section grid md:grid-cols-2 gap-10">
        <div className="prose">
          <h2>Plan a site visit</h2>
          <p>
            Include your site address, equipment rating, access restrictions and
            preferred dates. Our engineers will confirm the scope and prepare a
            quotation.
          </p>
          <a
            className="btn"
            href={wa("Please quote for " + s.name, "/services/" + s.slug)}
          >
            <Whats /> Discuss on WhatsApp
          </a>
          <br />
          <Link
            className="link"
            href={"/products?category=" + encodeURIComponent(s.category)}
          >
            Explore {s.category} →
          </Link>
        </div>
        <Form interest={s.name} />
      </div>
    </>
  );
}
