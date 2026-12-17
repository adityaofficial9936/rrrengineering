const brand = "RRR Engineering";

export const site = {
  brand,
  name: brand + " Pvt. Ltd.",
  director: "Mahendra Sharma",
  phones: [
    process.env.NEXT_PUBLIC_PRIMARY_PHONE || "+919811940703",
    "+919266113703",
    "+919999109237",
  ],
  wa: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919811940703",
  emails: ["rrrengineering03@gmail.com"],
  address:
    "Chauhan Complex, Village Sadarpur, Pandit Wali Gali, Sector 45, Near Balaji Temple, Noida, G.B. Nagar, 201301",
  hours: "Please call to confirm visiting hours.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3077",
  nav: ["Home", "About", "Products", "Services", "Work", "Contact"],
};
