"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Grid2X2,
  List,
  ArrowUpRight,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Product } from "@/lib/api";
import dynamic from "next/dynamic";
import { ProductActions } from "./contact";
import { Carousel } from "./motion";
import photos from "@/data/photos.json";
import type data from "@/data/catalog.json";
export function Picture({ src, name }: { src: string; name: string }) {
  const [bad, set] = useState(false);
  const photo = bad ? undefined : photos[src as keyof typeof photos];
  return (
    <div
      className={
        photo
          ? "picture photo " + (photo.studio ? "studio" : "sitePhoto")
          : "picture"
      }
    >
      <Image
        fill
        sizes="(max-width:768px) 100vw, (max-width:1150px) 50vw, 580px"
        src={bad ? "/images/generator.svg" : src}
        onError={() => set(true)}
        alt={photo?.alt ?? name}
        placeholder="blur"
        blurDataURL={
          photo?.blur ??
          "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16'%3E%3Crect x='3' y='4' width='14' height='9' fill='%23dce7ea'/%3E%3C/svg%3E"
        }
      />
    </div>
  );
}
export function Card({ p, q = "" }: { p: Product; q?: string }) {
  const i = p.name.toLowerCase().indexOf(q.toLowerCase());
  return (
    <article className="card product">
      <Link href={"/products/" + p.slug}>
        <Picture src={p.images[0]} name={p.name} />
        <div className="pad">
          <div className="flex justify-between text-sm font-semibold">
            {p.category}
            <ArrowUpRight size={18} />
          </div>
          <h3>
            {i < 0 || !q ? (
              p.name
            ) : (
              <>
                {p.name.slice(0, i)}
                <mark>{p.name.slice(i, i + q.length)}</mark>
                {p.name.slice(i + q.length)}
              </>
            )}
          </h3>
          <p>{p.shortDescription}</p>
        </div>
      </Link>
      <ProductActions product={p} />
    </article>
  );
}
export function Catalog({
  items,
  category,
  brand = "",
}: {
  items: Product[];
  category: string;
  brand?: string;
}) {
  const [expanded, expand] = useState(false);
  const [filters, set] = useState<Record<string, string>>({ category, brand }),
    [search, type] = useState(""),
    [q, query] = useState(""),
    [limit, more] = useState(9),
    [list, toggle] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      query(search.trim());
      more(9);
    }, 220);
    return () => clearTimeout(t);
  }, [search]);
  function update(k: string, v: string) {
    set({
      ...filters,
      ...(k === "category" &&
      v &&
      !items.some((p) => p.category === v && p.brand === filters.brand)
        ? { brand: "" }
        : {}),
      [k]: v,
    });
    more(9);
  }
  const keys = ["category", "brand", "phase", "type"] as const;
  const filtered = items
    .filter(
      (p) =>
        keys.every((k) => !filters[k] || p[k] === filters[k]) &&
        p.name.toLowerCase().includes(q.toLowerCase()) &&
        p.capacityKVA >= Number(filters.min || 0) &&
        (!filters.max ||
          (p.capacityKVA > 0 && p.capacityKVA <= Number(filters.max))),
    )
    .sort((a, b) =>
      filters.sort === "Newest"
        ? Date.parse(b.createdAt || "1970") -
            Date.parse(a.createdAt || "1970") || b.order - a.order
        : a.order - b.order,
    );
  const active = ["brand", "phase", "type", "min", "max"].filter(
    (k) => filters[k],
  ).length;
  function clear() {
    set({});
    type("");
    query("");
    more(9);
  }
  function dropdown(k: (typeof keys)[number]) {
    return (
      <select
        aria-label={k}
        key={k}
        value={filters[k] || ""}
        onChange={(e) => update(k, e.target.value)}
      >
        <option value="">Any {k}</option>
        {Array.from(
          new Set(
            items
              .filter(
                (p) =>
                  k !== "brand" ||
                  !filters.category ||
                  p.category === filters.category,
              )
              .map((p) => p[k])
              .filter(Boolean),
          ),
        ).map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    );
  }
  return (
    <>
      <div className="catalogueHeading">
        <h1>Products</h1>
        <span role="status" aria-label="Matching products">
          {filtered.length}
        </span>
        <div className="viewOptions">
          <button
            aria-label="Grid"
            aria-pressed={!list}
            onClick={() => toggle(false)}
          >
            <Grid2X2 />
          </button>
          <button
            aria-label="List"
            aria-pressed={list}
            onClick={() => toggle(true)}
          >
            <List />
          </button>
        </div>
      </div>
      <div className="catalogueTools">
        <label className="relative min-w-0">
          <Search className="absolute left-3 top-3" size={19} />
          <input
            aria-label="Search products"
            style={{ paddingLeft: 40 }}
            placeholder="Search products"
            value={search}
            onChange={(e) => type(e.target.value)}
          />
        </label>

        {dropdown("category")}
        <select
          aria-label="Sort"
          value={filters.sort || "Popularity"}
          onChange={(e) => update("sort", e.target.value)}
        >
          <option>Popularity</option>
          <option>Newest</option>
        </select>

        <button
          className="filterToggle"
          aria-controls="extraFilters"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          <SlidersHorizontal size={17} /> Filters
          {active > 0 && " (" + active + ")"}
        </button>
      </div>
      <div id="extraFilters" hidden={!expanded}>
        <div className="filters">
          {keys.slice(1).map(dropdown)}
          {["min", "max"].map((k) => (
            <input
              key={k}
              type="number"
              min="0"
              step=".1"
              aria-label={k + " kVA"}
              placeholder={k + " kVA"}
              value={filters[k] || ""}
              onChange={(e) => update(k, e.target.value)}
            />
          ))}
        </div>
      </div>
      {(search ||
        filters.category ||
        active > 0 ||
        filters.sort === "Newest") && (
        <button className="link" onClick={clear}>
          {filters.brand && !expanded ? filters.brand + " · " : ""}Clear filters
        </button>
      )}
      {!filtered.length && (
        <p className="mt-6">
          No products match your search. Try another category or clear the
          filters.
        </p>
      )}
      <div className={list ? "cards list" : "cards"}>
        {filtered.slice(0, limit).map((p) => (
          <Card key={p.slug} p={p} q={q} />
        ))}
      </div>
      {filtered.length > limit && (
        <button className="btn" onClick={() => more(limit + 9)}>
          Load more
        </button>
      )}
    </>
  );
}
export function Gallery({ images, name }: { images: string[]; name: string }) {
  return (
    <Carousel label={name} wide>
      {images.map((src, i) => (
        <Picture key={src} src={src} name={name + (i ? " detail" : "")} />
      ))}
    </Carousel>
  );
}
const Lightbox = dynamic(() => import("./lightbox"), { ssr: false });
export function Projects({
  rows,
  preview = false,
}: {
  rows: typeof data.projects;
  preview?: boolean;
}) {
  const [filter, set] = useState(""),
    [open, show] = useState<(typeof rows)[number]>();
  const cards = rows
    .filter((r) => !filter || filter === r.category)
    .map((r) => (
      <button key={r.slug} className="card text-left" onClick={() => show(r)}>
        <Picture src={r.images[0]} name={r.name} />
        <div className="pad">
          <h3>{r.name}</h3>
          <p>
            <b>Before</b> · {r.before}
          </p>
          <p>
            <b>After</b> · {r.after}
          </p>
        </div>
      </button>
    ));
  return (
    <>
      {preview ? (
        <Carousel label="projects">{cards}</Carousel>
      ) : (
        <>
          <select
            aria-label="Project category"
            value={filter}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">All projects</option>
            {Array.from(new Set(rows.map((r) => r.category))).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <div className="cards">{cards}</div>
        </>
      )}
      {open && <Lightbox open={open} close={() => show(undefined)} />}
    </>
  );
}
