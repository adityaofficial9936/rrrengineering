const brand = "RRR Engineering";

function publicSiteOrigin(value?: string) {
  const fallback = "https://www.rrrengineeringpvtltd.com";
  if (!value) return fallback;

  try {
    const { protocol, hostname, origin } = new URL(value);
    const local = /(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::1\]$/.test(
      hostname,
    );
    return protocol === "https:" && !local ? origin : fallback;
  } catch {
    return fallback;
  }
}

export const site = {
  brand,
  name: brand + " Pvt. Ltd.",
  founded: 2025,
  gst: "09AAOCR9344M1ZF",
  portrait: "/images/mahendra-sharma.webp",
  director: "Mahendra Sharma",
  phones: [
    process.env.NEXT_PUBLIC_PRIMARY_PHONE || "+919811940703",
    process.env.NEXT_PUBLIC_OFFICE_PHONE || "+919456222703",
    process.env.NEXT_PUBLIC_SECONDARY_PHONE || "+919266113703",
    process.env.NEXT_PUBLIC_ADDITIONAL_PHONE || "+919266114954",
  ],
  wa: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919811940703",
  emails: [
    process.env.NEXT_PUBLIC_CONTACT_EMAIL || "rrrengineering03@gmail.com",
  ],
  address:
    "Chauhan Complex, Village Sadarpur, Pandit Wali Gali, Sector 45, Near Balaji Temple, Noida, G.B. Nagar, 201301",
  hours: "Please call to confirm visiting hours.",
  url: publicSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL),
  nav: ["Home", "About", "Products", "Services", "Work", "Contact"],
};
