"use client";
import { motion, useReducedMotion, useInView, animate } from "framer-motion";
import { Children, ReactNode, useRef, useState, useEffect } from "react";
import useEmbla from "embla-carousel-react";
import autoplay from "embla-carousel-autoplay";
import {
  ArrowLeft,
  ArrowRight,
  Factory,
  Hospital,
  House,
  Building2,
  ArrowUpRight,
  Zap,
  PanelsTopLeft,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { wa } from "@/lib/whatsapp";
import { range, ratings, sales } from "@/config/business";
import { Whats } from "./contact";
export function Reveal({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={false}
      whileInView={reduced ? {} : { opacity: [0.65, 1], y: [12, 0] }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
export function Count({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null),
    visible = useInView(ref, { once: true }),
    reduced = useReducedMotion();
  useEffect(() => {
    if (visible && !reduced) {
      const c = animate(n * 0.65, n, {
        duration: 0.9,
        onUpdate: (v) => {
          if (ref.current)
            ref.current.textContent = Math.round(v).toLocaleString("en-IN");
        },
      });
      return () => c.stop();
    }
  }, [visible, n, reduced]);
  return <span ref={ref}>{n.toLocaleString("en-IN")}</span>;
}
export function Carousel({
  children,
  label,
  wide = false,
}: {
  children: ReactNode;
  label: string;
  wide?: boolean;
}) {
  const reduced = useReducedMotion();
  const [ref, slider] = useEmbla(
    { loop: true, align: "start", duration: reduced ? 0 : 25 },
    reduced
      ? []
      : [
          autoplay({
            delay: 5500,
            stopOnMouseEnter: true,
            stopOnInteraction: false,
          }),
        ],
  );
  return (
    <div className={"carousel " + (wide ? "wide" : "")} aria-label={label}>
      <div className="controls">
        <button
          aria-label={"Previous " + label}
          onClick={() => slider?.scrollPrev()}
        >
          <ArrowLeft />
        </button>
        <button
          aria-label={"Next " + label}
          onClick={() => slider?.scrollNext()}
        >
          <ArrowRight />
        </button>
      </div>
      <div ref={ref} className="overflow-hidden">
        <div className="flex -ml-6 touch-pan-y py-4">
          {Children.map(children, (c) => (
            <div className="slide pl-6">{c}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
const nodes = [
  [101, 109],
  [480, 53],
  [668, 220],
  [557, 477],
];
export function Hero({ generator }: { generator: string }) {
  const reduced = useReducedMotion();
  return (
    <section className="hero">
      <div className="wrap heroGrid">
        <div className="intro">
          <div className="eyebrow">Power solutions • Noida, India</div>
          <h1>
            Industrial Power
            <br />
            <em>Solutions</em>
            <span>.</span>
          </h1>
          <p>
            We supply, install and service <strong>{range} generators</strong>,
            electrical panels and transformers for industrial and commercial
            sites.
          </p>
          <div className="actions">
            <a className="btn" href={wa()}>
              <Whats />
              WhatsApp Quote
              <ArrowUpRight size={17} />
            </a>
            <Link className="btn outlineBtn" href="/products">
              View Products
              <ArrowRight size={17} />
            </Link>
          </div>
          <div className="salesFigures">
            <div>
              <Zap aria-hidden />
              <div>
                <strong>
                  <Count n={sales.generators} />+
                </strong>
                Generators sold
              </div>
            </div>
            <div>
              <PanelsTopLeft aria-hidden />
              <div>
                <strong>
                  <Count n={sales.panels} />+
                </strong>
                Panels sold
              </div>
            </div>
          </div>
        </div>
        <div
          className="machine"
          onPointerMove={(e) => {
            if (!reduced && e.pointerType === "mouse") {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.transform =
                "translate(" +
                ((e.clientX - r.left) / r.width - 0.5) * 10 +
                "px," +
                ((e.clientY - r.top) / r.height - 0.5) * 10 +
                "px)";
            }
          }}
        >
          <svg
            viewBox="0 0 720 540"
            role="img"
            aria-label="Generator distributing power to factories, hospitals, offices and homes"
          >
            {[
              "M101 109V230L221 306",
              "M480 53H373L314 112V227",
              "M668 220V332L574 387H486",
              "M557 477H408L330 423",
            ].map((d) => (
              <g key={d} fill="none" strokeWidth="3">
                <path d={d} stroke="#91b7bc" />
                <path d={d} stroke="#ffae00" className="flow" />
              </g>
            ))}
            {/* Static, repository-owned vector only. Never substitute CMS markup here. */}
            <g
              transform="translate(45 65) scale(.97619)"
              dangerouslySetInnerHTML={{ __html: generator }}
            />
            <circle className="led" cx="362" cy="301" r="4" fill="#8aff9c" />
            <Settings
              x="524"
              y="301"
              width="42"
              height="42"
              className="gear"
              color="#74929a"
            />
            {[Factory, Hospital, Building2, House].map((Icon, i) => (
              <g key={i} transform={"translate(" + nodes[i] + ")"}>
                <rect
                  className="node"
                  x="-33"
                  y="-33"
                  width="66"
                  height="66"
                  rx="17"
                />
                <Icon x="-17" y="-17" size={34} strokeWidth={1.8} />
                <circle r="5" cx="30" cy="-29" fill="#ffb400" />
              </g>
            ))}
            {[
              [48, 331],
              [302, 49],
              [624, 109],
              [224, 474],
            ].map(([x, y]) => (
              <path
                key={x}
                className="spark"
                d={"M" + x + " " + y + "h14m-7 -7v14"}
                stroke="#efa500"
                strokeWidth="3"
              />
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}
export function Sizer() {
  const [kw, set] = useState(""),
    load = Number(kw);
  return (
    <div className="card pad">
      <h3>What size generator do I need?</h3>
      <label className="block my-4">
        Connected load (kW)
        <input
          type="number"
          min="0"
          value={kw}
          placeholder="e.g. 80"
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <b aria-live="polite">
        {load > 0 &&
          "Approx. " +
            Math.ceil(load * 1.25) +
            " – " +
            Math.ceil(load * 1.5) +
            " kVA"}
      </b>
      <p className="my-4">
        {load > 0 &&
          (Math.ceil(load * 1.25) < ratings.min ||
            Math.ceil(load * 1.5) > ratings.max) && (
            <>
              Our generator range is {range}. Ask our team to review this
              load.{" "}
            </>
          )}
        Estimate assumes a 0.8 power factor and up to 20% spare capacity. Motor
        starting loads can change the result. Final sizing requires a site
        survey.
      </p>
      <a
        className="link"
        href={wa(
          load > 0 ? "Please size a generator for " + kw + " kW." : undefined,
        )}
      >
        Get exact quote on WhatsApp →
      </a>
    </div>
  );
}
