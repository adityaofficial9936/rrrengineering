import Link from "next/link";
import { industries, FAQ, Head, seo } from "@/components/sections";
export const metadata = seo(
  "Industries",
  "Power systems for hospitals, manufacturing, residential, retail and commercial sites.",
  "/industries",
);
export default function Page() {
  return (
    <>
      <Head
        title="Who we serve"
        subtitle="Browse equipment by site and operating requirement."
      />
      <div className="wrap section">
        <div className="cards">
          {industries.map((n, i) => {
            const category = [
              "Transformers",
              "ATS",
              "Acoustic Enclosures",
              "AMF Panels",
              "Servo Stabilizers",
              "Distribution and Electrical Panels",
              "Gas Generators",
              "Diesel Generators",
            ][i];
            return (
              <Link
                className="card pad"
                href={"/products?category=" + encodeURIComponent(category)}
                key={n}
              >
                <h3>{n}</h3>
                <span className="link">{category} →</span>
              </Link>
            );
          })}
        </div>
      </div>
      <FAQ />
    </>
  );
}
