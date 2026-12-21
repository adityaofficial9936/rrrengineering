import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { site } from "@/config/site";
import styles from "./founder.module.css";

export function Founder({ about = false }: { about?: boolean }) {
  const Heading = about ? "h1" : "h2";
  return (
    <section className={styles.story} aria-labelledby="founder-title">
      <div className={"wrap " + styles.inner}>
        <figure>
          <Image
            src={site.portrait}
            alt={site.director + ", founder of " + site.brand}
            width={1254}
            height={1254}
            sizes="(max-width: 720px) 90vw, 430px"
            priority={about}
          />
          <figcaption>
            <strong>{site.director}</strong>
            Founder &amp; Director
          </figcaption>
        </figure>
        <div>
          <div className="eyebrow">
            {about ? "About " + site.brand : "Our founder"}
          </div>
          <Heading id="founder-title">
            Serving India since <em>{site.founded}</em>.
          </Heading>
          <p>
            {site.director} founded {site.brand} in {site.founded} to serve
            India by helping businesses and public institutions keep essential
            services running when the power goes out.
          </p>
          <p>
            Based in Noida, our engineers start by asking what needs to stay on
            during an outage. That answer guides everything from generator
            sizing and panel design to installation, testing and maintenance.
          </p>
          <Link className={styles.link} href={about ? "/contact" : "/about"}>
            {about ? "Talk to our team" : "More about " + site.brand}{" "}
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
