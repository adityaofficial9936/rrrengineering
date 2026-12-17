"use client";
import Link from "next/link";
import type data from "@/data/catalog.json";
import { Modal } from "./contact";
import { Gallery } from "./catalog";
export default function Lightbox({
  open,
  close,
}: {
  open: (typeof data.projects)[number];
  close: () => void;
}) {
  return (
    <Modal label={open.name} close={close}>
      <h3>{open.name}</h3>
      <Gallery {...open} />
      <p>
        {open.before} {open.after}
      </p>
      <Link
        className="link"
        href={"/products?category=" + encodeURIComponent(open.category)}
      >
        See equipment →
      </Link>
    </Modal>
  );
}
