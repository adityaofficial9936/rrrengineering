import { site } from "@/config/site";
import { Head, seo } from "@/components/sections";
import { Form } from "@/components/form";
export const metadata = seo(
  "Contact",
  "Request a quote or contact Mahendra Sharma in Sector 45, Noida.",
  "/contact",
);
export default function Page() {
  return (
    <>
      <Head
        title="Contact us"
        subtitle="Tell us about your site, load and preferred installation date."
      />
      <div className="wrap section grid md:grid-cols-2 gap-10">
        <div className="prose">
          <h3>{site.director} · Director</h3>
          {site.phones.map((p) => (
            <a className="block py-1" key={p} href={"tel:" + p}>
              {p}
            </a>
          ))}
          {site.emails.map((e) => (
            <a key={e} className="block py-1" href={"mailto:" + e}>
              {e}
            </a>
          ))}
          <p>{site.address}</p>
          <p>Working hours · {site.hours}</p>
          <iframe
            title="Sector 45, Noida"
            loading="lazy"
            width="100%"
            height="240"
            src="https://maps.google.com/maps?q=Sector+45+Noida+India&output=embed"
          />
        </div>
        <Form />
      </div>
    </>
  );
}
