import { site } from "@/config/site";
export function wa(
  message = "Hello, I'd like a quote for my power requirements.",
  path = "",
) {
  return (
    "https://wa.me/" +
    site.wa +
    "?text=" +
    encodeURIComponent(message + "\n" + site.url + path)
  );
}
export function track(event: string) {
  const w = window as Window & {
    dataLayer?: object[];
    fbq?: (type: string, event: string) => void;
  };
  (w.dataLayer ??= []).push({ event });
  w.fbq?.("trackCustom", event);
}
