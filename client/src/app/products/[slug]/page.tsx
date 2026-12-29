import { notFound } from "next/navigation";
import { get, Product } from "@/lib/api";
import { Head, Section, Json, seo } from "@/components/sections";
import { Gallery, Card } from "@/components/catalog";
import { ProductActions } from "@/components/contact";
import { site } from "@/config/site";
type Props = { params: Promise<{ slug: string }> };
async function find({ params }: Props) {
  const { slug } = await params,
    items = await get("products"),
    p: Product | undefined = items.find((p) => p.slug === slug);
  if (!p) notFound();
  return { p, items };
}
export async function generateMetadata(props: Props) {
  const { p } = await find(props);
  return seo(
    p.seo?.title || p.name,
    p.seo?.description || p.shortDescription,
    "/products/" + p.slug,
  );
}
export default async function Page(props: Props) {
  const { p, items } = await find(props);
  return (
    <>
      <Json
        value={{
          "@type": "Product",
          name: p.name,
          description: p.description,
          image: p.images.map((src) => new URL(src, site.url).href),
          category: p.category,
        }}
      />
      <Head title={p.name} subtitle={p.shortDescription} root="Products" />
      <div className="wrap section grid lg:grid-cols-2 gap-10">
        <div className="min-w-0">
          <Gallery {...p} name={p.imageAlt || p.name} />
          <div className="stickyActions">
            <ProductActions product={p} />
          </div>
        </div>
        <div className="prose">
          <h3>Technical specifications</h3>
          <p>
            Reference images may show a different capacity. Model and
            specifications are subject to owner confirmation.
          </p>
          <table>
            <tbody>
              {[{ label: "Brand", value: p.brand }, ...p.specs].map((s) => (
                <tr key={s.label}>
                  <th>{s.label}</th>
                  <td>{s.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {p.features.length > 0 && <h3>Features</h3>}
          <p>{p.features.join(" • ")}</p>
          {p.applications.length > 0 && <h3>Applications</h3>}
          <p>{p.applications.join(", ")}</p>
          <p>{p.description}</p>
          {p.brochure && (
            <a className="link" href={p.brochure} download>
              Download product brochure (PDF)
            </a>
          )}
        </div>
      </div>
      <Section tag="Explore more" title="Related products" soft>
        <div className="cards">
          {items
            .filter((x) => x.slug !== p.slug)
            .sort(
              (a, b) =>
                Number(b.category === p.category) -
                Number(a.category === p.category),
            )
            .slice(0, 3)
            .map((x) => (
              <Card key={x.slug} p={x} />
            ))}
        </div>
      </Section>
    </>
  );
}
