"use client";
import { useEffect, useState, useRef, ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Phone, X, ArrowUp, Mail } from "lucide-react";
import dynamic from "next/dynamic";

import { site } from "@/config/site";
import { wa, track } from "@/lib/whatsapp";

import type { Product } from "@/lib/api";
const Form = dynamic(() => import("./form").then((m) => m.Form), {
  loading: () => <div role="status">Loading enquiry form…</div>,
});
export function Whats() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M12 1a11 11 0 0 0-9.6 16.4L1 23l5.8-1.5A11 11 0 1 0 12 1m0 2a9 9 0 1 1-4.9 16.4l-3.3.9.9-3.2A9 9 0 0 1 12 3"
      />
      <path d="M8 6.8q-3 2-.4 5.8t7 4.5q2.8 0 2.9-2.6l-3-1.5-1.5 1.5q-2.6-1.2-3.6-3.7l1.1-1.4-1.2-2.6Z" />
    </svg>
  );
}
export function Call() {
  return (
    <a className="btn outlineBtn" href={"tel:" + site.phones[0]}>
      <Phone size={17} /> Call Now
    </a>
  );
}
export function Modal({
  children,
  close,
  label,
  drawer = false,
}: {
  children: ReactNode;
  close: () => void;
  label: string;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={label}
      ref={ref}
      className={drawer ? "drawer" : ""}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <button aria-label="Close" className="close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function ProductActions({ product: p }: { product: Product }) {
  const [open, set] = useState(false);
  return (
    <>
      <div className="productActions">
        <a href={"tel:" + site.phones[0]}>
          <Phone size={16} />
          Call
        </a>
        <a
          href={wa(
            "Hello, I am interested in *" +
              p.name +
              "*. Please share price and availability.",
            "/products/" + p.slug,
          )}
        >
          <Whats />
          WhatsApp
        </a>
        <button onClick={() => set(true)}>
          <Mail size={16} /> Enquire
        </button>
      </div>
      {open && (
        <Modal label="Enquiry" close={() => set(false)}>
          <Form interest={p.name} />
        </Modal>
      )}
    </>
  );
}
export function Floating() {
  const bubble = useRef<HTMLButtonElement>(null);
  const startChat = useRef<HTMLAnchorElement>(null);
  const path = usePathname(),
    [open, set] = useState(""),
    [up, show] = useState(false);
  useEffect(() => set(""), [path]);
  useEffect(() => {
    if (open !== "chat") return;
    function dismissChat(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (
        bubble.current?.contains(target) ||
        startChat.current?.contains(target)
      )
        return;
      set("");
    }
    document.addEventListener("click", dismissChat, true);
    return () => document.removeEventListener("click", dismissChat, true);
  }, [open]);
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest("a");
      const href = link?.href || "";
      if (href.startsWith("https://wa.me/")) {
        sessionStorage.contacted = "1";
        track("whatsapp_click");
        if (link !== startChat.current) set("");
      }
      if (href.startsWith("tel:")) track("call_click");
    };
    const scroll = () => show(scrollY > 700);
    document.addEventListener("click", click);
    window.addEventListener("scroll", scroll);
    sessionStorage.entered ||= String(Date.now());
    const timer = setInterval(() => {
      if (
        sessionStorage.contacted ||
        sessionStorage.shown ||
        Date.now() - Number(localStorage.dismissed || 0) < 86400000
      ) {
        clearInterval(timer);
        return;
      }
      if (
        Date.now() - Number(sessionStorage.entered) >= 60000 &&
        !document.hidden &&
        !document.querySelector("dialog[open],.chat,form:focus-within")
      ) {
        sessionStorage.shown = "1";
        set("popup");
        track("popup_shown");
      }
    }, 500);
    return () => {
      clearInterval(timer);
      document.removeEventListener("click", click);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  const dismiss = () => {
    set("");
    localStorage.dismissed = String(Date.now());
  };
  return (
    <>
      {open === "popup" ? (
        <Modal label="Generator support" close={dismiss}>
          <h3>Need help choosing the right generator?</h3>
          <p className="my-5">Let’s discuss your requirement.</p>
          <div className="actions">
            <a
              className="btn green"
              href={wa("Please help me choose a generator for my site.", path)}
              onClick={() => track("popup_clicked")}
            >
              <Whats />
              Chat on WhatsApp
            </a>
            <button onClick={dismiss}>Maybe later</button>
          </div>
        </Modal>
      ) : (
        <div
          className={
            "floating " + (path.startsWith("/products/") ? "raised" : "")
          }
        >
          {open === "chat" && (
            <div className="chat">
              <b>Hello, I’m {site.director}.</b>
              <p className="my-3">
                What do you need to power? I’ll reply as soon as I’m available.
              </p>
              <a
                ref={startChat}
                className="btn green"
                href={wa(undefined, path)}
              >
                Start chat
              </a>
            </div>
          )}
          {up && (
            <button
              aria-label="Back to top"
              onClick={() => window.scrollTo(0, 0)}
            >
              <ArrowUp />
            </button>
          )}
          <a
            className="md:hidden"
            aria-label="Call"
            href={"tel:" + site.phones[0]}
          >
            <Phone size={20} />
          </a>
          <button
            ref={bubble}
            className="bubble"
            aria-expanded={open === "chat"}
            aria-label="Chat with the owner"
            title="Chat with the owner"
            onClick={() => set(open ? "" : "chat")}
          >
            <Whats />
          </button>
        </div>
      )}
    </>
  );
}
