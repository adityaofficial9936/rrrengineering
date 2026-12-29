"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Send, CheckCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { wa, track } from "@/lib/whatsapp";
import { schema, Lead } from "@/lib/schema";
import { api } from "@/lib/api";
const fields = {
  name: "Name",
  phone: "Mobile number",
  email: "Email (optional)",
  interest: "Product or service",
  requirement: "Requirement or capacity",
  city: "City",
  message: "Message",
};
export function Form({ interest = "" }: { interest?: string }) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Lead>({
    resolver: zodResolver(schema),
    defaultValues: { interest, website: "" },
  });
  const [state, set] = useState("");
  const [review, setReview] = useState(false);
  const values = watch();
  const message = Object.entries(fields)
    .map(([key, name]) =>
      values[key as keyof Lead] ? name + " - " + values[key as keyof Lead] : "",
    )
    .filter(Boolean)
    .join("\n");
  const path = usePathname();
  if (state === "ok")
    return (
      <div role="status" className="success">
        <CheckCircle />
        Thank you. Your enquiry has been received.
      </div>
    );
  return (
    <form
      onSubmit={handleSubmit(async (lead) => {
        if (!review) {
          setReview(true);
          return;
        }
        try {
          const r = await fetch(api + "/enquiries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(lead),
            signal: AbortSignal.timeout(12000),
          });
          if (!r.ok || !(await r.json()).data?.saved) throw Error();
          set("ok");
          sessionStorage.contacted = "1";
          track("enquiry_submit");
        } catch {
          set("Could not confirm delivery. Please call or send on WhatsApp.");
        }
      })}
    >
      {path === "/contact" ? (
        <>
          <h2 className="text-2xl">Request a quote</h2>
          <p className="mt-2 text-sm">
            For a new generator, share the kVA rating or list the equipment you
            need to power. For service, include the model and describe the
            fault.
          </p>
        </>
      ) : (
        <h3>Send an enquiry</h3>
      )}
      <input hidden tabIndex={-1} autoComplete="off" {...register("website")} />
      {review && (
        <section className="my-5">
          <h3>Review your enquiry</h3>
          <p className="whitespace-pre-wrap break-words">{message}</p>
          <button
            type="button"
            className="link"
            disabled={isSubmitting}
            onClick={() => setReview(false)}
          >
            Edit details
          </button>
        </section>
      )}
      <div className={review ? "hidden" : "grid sm:grid-cols-2 gap-3 my-5"}>
        {Object.entries(fields).map(([key, title]) => {
          const k = key as keyof Lead;
          return (
            <label
              key={key}
              className={key === "message" ? "sm:col-span-2" : ""}
            >
              {title}
              {key === "message" ? (
                <textarea {...register(k)} />
              ) : (
                <input
                  type={key === "phone" ? "tel" : "text"}
                  {...register(k)}
                />
              )}
              <small role="alert">{errors[k]?.message}</small>
            </label>
          );
        })}
      </div>
      {state && <p role="alert">{state}</p>}
      <div className="actions">
        <button className="btn" disabled={isSubmitting}>
          <Send size={16} />
          {isSubmitting
            ? "Sending…"
            : review
              ? "Submit enquiry"
              : "Review enquiry"}
        </button>
        <a
          href={wa("Hello, please contact me.\n" + message, path)}
          className="link"
        >
          Send on WhatsApp instead
        </a>
      </div>
    </form>
  );
}
