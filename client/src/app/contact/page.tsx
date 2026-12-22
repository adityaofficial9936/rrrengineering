import Image from "next/image";
import { ArrowDown, ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { site } from "@/config/site";
import { seo } from "@/components/sections";
import { Call, Whats } from "@/components/contact";
import { Form } from "@/components/form";
import { wa } from "@/lib/whatsapp";

export const metadata = seo(
  "Contact",
  "Contact RRR Engineering in Noida for generator pricing, electrical panels, installation and maintenance. Call, chat on WhatsApp or request a quote.",
  "/contact",
);

const location = encodeURIComponent(site.address);

export default function Page() {
  return (
    <>
      <section className="bg-[var(--soft)] border-b border-[var(--edge)]">
        <div className="wrap grid items-center gap-7 py-8 lg:grid-cols-2 lg:gap-12 lg:py-12">
          <div>
            <div className="eyebrow">Contact {site.brand}</div>
            <h1 className="text-[clamp(34px,4vw,58px)]">
              Let’s talk about <br />
              <span className="accent">your power needs</span>
              <span className="text-[var(--amber)]">.</span>
            </h1>
            <p className="mt-4 max-w-xl lg:text-lg">
              Need a generator quote, a new electrical panel or a service visit?
              Tell us where your site is and what needs to stay running. Our
              Noida team can help you choose the right capacity and plan
              installation.
            </p>
            <div className="actions mt-6 max-sm:[&>a]:px-3 max-sm:[&>a]:text-sm">
              <a
                className="btn"
                href={wa(
                  "Hello RRR Engineering, I’d like to discuss pricing and availability for my site.",
                  "/contact",
                )}
              >
                <Whats /> Chat on WhatsApp
              </a>
              <Call />
            </div>
            <a
              className="mt-5 inline-flex items-center gap-2 font-semibold accent"
              href="#enquiry"
            >
              Request a written quote <ArrowDown size={17} aria-hidden />
            </a>
          </div>
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl lg:aspect-[3/2]">
            <Image
              priority
              fill
              className="object-cover object-[center_30%]"
              sizes="(min-width: 1440px) 616px, (min-width: 1024px) 43vw, 89vw"
              src="/images/generator-consultation.webp"
              alt="Engineer discussing a generator quote with a customer"
            />
          </div>
        </div>
      </section>

      <section className="wrap grid items-start gap-9 py-10 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:py-14">
        <div className="min-w-0">
          <div className="eyebrow">Get in touch</div>
          <div className="flex items-center gap-4">
            <Image
              className="rounded-full"
              width={72}
              height={72}
              src={site.portrait}
              alt={site.director}
            />
            <div>
              <h2 className="text-2xl">{site.director}</h2>
              <p>Founder &amp; Director</p>
            </div>
          </div>
          <address className="mt-6 grid gap-5 not-italic [&_svg]:shrink-0 [&_svg]:mt-1">
            <div className="flex gap-4">
              <Phone className="accent" size={20} aria-hidden />
              <div className="grid gap-2 font-semibold">
                {site.phones.map((phone) => (
                  <a key={phone} href={"tel:" + phone}>
                    {phone.replace(/^(\+91)(\d{5})(\d{5})$/, "$1 $2 $3")}
                  </a>
                ))}
              </div>
            </div>
            {site.emails.map((email) => (
              <a
                className="flex gap-4 break-all"
                key={email}
                href={"mailto:" + email}
              >
                <Mail className="accent" size={20} aria-hidden />
                {email}
              </a>
            ))}
            <div className="flex gap-4">
              <MapPin className="accent" size={20} aria-hidden />
              <div>
                <strong>Noida office</strong>
                <p className="mt-1 text-sm">{site.address}</p>
                <p className="text-sm">{site.hours}</p>
                <p className="mt-1 text-sm font-semibold">GSTIN: {site.gst}</p>
                <a
                  href={
                    "https://www.google.com/maps/search/?api=1&query=" +
                    location
                  }
                  className="mt-2 inline-flex items-center gap-1 font-semibold accent"
                >
                  Open in Google Maps <ArrowUpRight size={17} aria-hidden />
                </a>
              </div>
            </div>
          </address>
          <iframe
            className="mt-5 rounded-xl"
            title="RRR Engineering office area in Sector 45, Noida"
            loading="lazy"
            width="100%"
            height="180"
            src={"https://maps.google.com/maps?q=" + location + "&output=embed"}
          />
        </div>
        <div
          id="enquiry"
          tabIndex={-1}
          className="min-w-0 scroll-mt-24 max-lg:order-first"
        >
          <Form />
        </div>
      </section>
    </>
  );
}
