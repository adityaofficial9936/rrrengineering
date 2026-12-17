"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, ChevronDown, Zap, ArrowUpRight } from "lucide-react";
import { motion, useScroll, MotionConfig } from "framer-motion";
import { site } from "@/config/site";
import { Call, Modal, Whats } from "./contact";
import { wa } from "@/lib/whatsapp";
export function Logo() {
  const words = site.brand.split(" ");
  return (
    <Link className="logo" href="/">
      <svg aria-hidden="true" width="46" height="50" viewBox="0 0 48 52">
        <path fill="#0b2340" d="M24 0 46 12V38L24 51 2 38V12Z" />
        <path fill="#ffb400" d="M28 2 9 30H22L18 50 39 20H25Z" />
      </svg>
      <span>
        {words.slice(0, -1).join(" ")} <small>{words.at(-1)}</small>
      </span>
    </Link>
  );
}
type Items = { slug: string; name: string }[];
export default function Nav({
  products,
  services,
}: {
  products: Items;
  services: Items;
}) {
  const path = usePathname(),
    [menu, set] = useState(""),
    [drawer, toggle] = useState(false),
    [scroll, move] = useState(""),
    [hover, over] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined),
    { scrollYProgress } = useScroll();
  function change(name = "", delay = 0) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => set(name), delay);
  }
  useEffect(() => {
    toggle(false);
    change();
    over("");
  }, [path]);
  useEffect(() => {
    let last = 0;
    function update() {
      if (Math.abs(scrollY - last) > 6) {
        move(
          scrollY > 90 && scrollY > last ? "hide" : scrollY > 30 ? "small" : "",
        );
        last = scrollY;
      }
    }
    window.addEventListener("scroll", update);
    return () => window.removeEventListener("scroll", update);
  }, []);
  const buttons = (
    <div className="actions">
      <Call />
      <a className="btn" href={wa(undefined, path)}>
        <Whats />
        Get Quote
      </a>
    </div>
  );
  function links(mobile = false) {
    return site.nav.map((name) => {
      const root = name === "Home" ? "/" : "/" + name.toLowerCase(),
        items =
          name === "Products"
            ? products
            : name === "Services"
              ? services
              : null;
      const children = items && (
        <div className="sub">
          {items.map((item) => (
            <Link
              key={item.slug}
              href={
                name === "Products"
                  ? root + "?category=" + encodeURIComponent(item.name)
                  : root + "/" + item.slug
              }
            >
              <Zap size={15} />
              {item.name}
            </Link>
          ))}
          <Link
            href={
              name === "Products"
                ? "/products/kirloskar-62-5-kva-diesel-generator"
                : "/industries"
            }
          >
            {name === "Products" ? "Featured • 62.5 kVA DG" : "Who we serve"}
            <ArrowUpRight size={16} />
          </Link>
        </div>
      );
      const active = (hover || "/" + path.split("/")[1]) === root;
      if (mobile)
        return items ? (
          <details key={name}>
            <summary>{name}</summary>
            <Link href={root}>All {name}</Link>
            {children}
          </details>
        ) : (
          <Link key={name} href={root}>
            {name}
          </Link>
        );
      return (
        <div
          key={name}
          onMouseEnter={() => {
            change(items ? name : "", 160);
            over(root);
          }}
          onMouseLeave={() => {
            change("", 180);
            over("");
          }}
        >
          <Link
            href={root}
            onFocus={() => change()}
            onKeyDown={(e) => {
              if (items && e.key === "ArrowDown") {
                e.preventDefault();
                clearTimeout(timer.current);
                set(name);
                const el = e.currentTarget;
                setTimeout(
                  () =>
                    el.parentElement
                      ?.querySelector<HTMLAnchorElement>(".sub a")
                      ?.focus(),
                  40,
                );
              }
            }}
            aria-expanded={items ? menu === name : undefined}
          >
            {name}
            {items && <ChevronDown size={14} />}
            {active && <motion.i layoutId="underline" />}
          </Link>
          {menu === name && children}
        </div>
      );
    });
  }
  return (
    <MotionConfig reducedMotion="user">
      <header className={drawer || menu ? "" : scroll}>
        <motion.div className="progress" style={{ scaleX: scrollYProgress }} />
        <div className="wrap flex items-center justify-between">
          <Logo />
          <nav
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) change();
            }}
            onKeyDown={(e) => {
              const a = Array.from(e.currentTarget.querySelectorAll("a")),
                i = a.indexOf(e.target as HTMLAnchorElement);
              if (e.key === "Escape") {
                (e.target as Element)
                  .closest("nav>div")
                  ?.querySelector("a")
                  ?.focus();
                change();
              }
              if (
                !e.defaultPrevented &&
                ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
                  e.key,
                )
              ) {
                e.preventDefault();
                a[
                  (i +
                    a.length +
                    (["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1)) %
                    a.length
                ].focus();
              }
            }}
          >
            {links()}
          </nav>
          {buttons}
          <button
            aria-label="Open menu"
            className="hamb"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
        </div>
      </header>
      {drawer && (
        <Modal drawer label="Navigation" close={() => toggle(false)}>
          <Logo />
          <div
            onClick={(e) => {
              if ((e.target as Element).closest("a")) toggle(false);
            }}
          >
            {links(true)}
          </div>
          {buttons}
        </Modal>
      )}
    </MotionConfig>
  );
}
