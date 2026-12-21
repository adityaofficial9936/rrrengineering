import Image from "next/image";
import { Quote, MessageSquareText } from "lucide-react";
import { clients } from "@/data/clients";
import { Carousel } from "./motion";
import { Section } from "./sections";
import styles from "./clients.module.css";

export function Clients() {
  return (
    <Section
      tag="Long-standing relationships"
      title="Our clients & public sector supply"
    >
      <div className={styles.grid}>
        {clients.map((c) => (
          <article key={c.image} className={"card " + styles.client}>
            <div className={styles.cover}>
              <Image
                fill
                src={"/images/sector-" + c.image + ".webp"}
                alt=""
                sizes="(max-width:640px) 94vw, (max-width:980px) 45vw, 410px"
              />
            </div>
            <div className={styles.body}>
              <span>{c.sector}</span>
              <h3>{c.name}</h3>
              <p>{c.text}</p>
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}

export type Review = {
  name: string;
  slug: string;
  quote: string;
  approved?: boolean;
};
export function Testimonials({ reviews }: { reviews: Review[] }) {
  const published = reviews.filter((r) => r.approved === true);
  const summaries = !published.length && process.env.NODE_ENV === "development";
  if (!summaries && !published.length) return null;
  const entries = summaries
    ? clients.map((c) => ({ name: c.name, slug: c.image, quote: c.feedback }))
    : published;
  return (
    <Section
      title={summaries ? "What our clients value" : "Client testimonials"}
      tag="Client feedback"
      soft
    >
      <Carousel wide label="testimonials">
        {entries.map((r) => {
          const match = clients.find((c) => c.name === r.name);
          return (
            <figure className={"card " + styles.review} key={r.slug}>
              <div className={styles.cover}>
                <Image
                  fill
                  sizes="(max-width:640px) 90vw, 400px"
                  src={
                    match
                      ? "/images/sector-" + match.image + ".webp"
                      : "/images/generator-inspection.webp"
                  }
                  alt=""
                />
              </div>
              <div className={styles.body}>
                {summaries ? (
                  <>
                    <MessageSquareText color="var(--teal)" size={30} />
                    <p className={styles.summary}>{r.quote}</p>
                  </>
                ) : (
                  <>
                    <Quote color="var(--teal)" size={30} />
                    <blockquote>{r.quote}</blockquote>
                  </>
                )}
                <figcaption>{r.name}</figcaption>
              </div>
            </figure>
          );
        })}
      </Carousel>
    </Section>
  );
}
