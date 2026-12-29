import PDFDocument from "pdfkit";
import { z } from "zod";
import { existsSync, readFileSync } from "node:fs";
import { site } from "../../../../client/src/config/site";
import type { order } from "./quote";
const bankPath = ".env.quotation-bank";
const bank =
  process.env.QUOTE_BANK_DETAILS ||
  (existsSync(bankPath) ? readFileSync(bankPath, "utf8").trim() : "");
export const hasBank = Boolean(bank);
export const formats = [
  "Bill of materials",
  "ATS panel",
  "AVM pads",
  "Genset installation",
  "Cummins generator",
  "Kirloskar generator",
] as const;
export const sections = {
  freight: "Freight",
  delivery: "Delivery / dispatch",
  validity: "Offer validity",
  warranty: "Warranty",
  insurance: "Insurance",
  installation: "Installation / customer scope",
  commissioning: "Commissioning",
  notes: "Additional conditions",
};
export const specs = {
  capacity: "Rating (kVA)",
  phase: "Phase",
  emission: "Emission standard",
  engine: "Engine model",
  bhp: "Engine power (BHP)",
  alternator: "Alternator",
  cooling: "Cooling system",
  starting: "Starting system",
  frequency: "Frequency (Hz)",
  voltage: "Voltage (V)",
  factor: "Power factor",
  panel: "Control panel",
  controller: "Digital controller",
  fuel: "Fuel tank",
  dimensions: "Dimensions",
  weight: "Weight",
  canopy: "Acoustic enclosure",
};
const optional = z.string().trim().max(600).optional();
export const offer = z.object({
  format: z.enum(formats),
  title: z.string().trim().min(1).max(150),
  date: z.iso.date(),
  recipient: z.string().trim().min(1).max(100),
  contact: optional,
  address: z.string().trim().min(1).max(220),
  intro: optional,
  scope: z.string().trim().max(1600).optional(),
  features: z.string().trim().max(1800).optional(),
  ...Object.fromEntries(Object.keys(sections).map((k) => [k, optional])),
  ...Object.fromEntries(
    Object.keys(specs).map((k) => [k, z.string().trim().max(120).optional()]),
  ),
  includeBank: z.boolean().default(false),
  signer: z.string().trim().min(1).max(80),
});
export function offerPdf(
  input: z.infer<typeof order>,
  customer: { phone: string; email?: string },
  number: string,
) {
  const info = input.offer!;
  const fields: Record<string, unknown> = info;
  const text = (k: string) => String(fields[k] || "");
  const long = info.format.endsWith("generator");
  const money = (n: number) =>
    (n / 100).toLocaleString("en-IN", {
      minimumFractionDigits: n % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    });
  return new Promise<Buffer>((resolve, reject) => {
    const d = new PDFDocument({ size: "A4", margin: 0 });
    const chunks: Buffer[] = [];
    d.on("data", (b) => chunks.push(b))
      .on("error", reject)
      .on("end", () => resolve(Buffer.concat(chunks)));
    const ink = "#221f1f",
      green = "#008146",
      orange = "#f36e20",
      width = 515;
    const font = long ? "Helvetica" : "Times-Roman",
      bold = long ? "Helvetica-Bold" : "Times-Bold";
    let y = 0,
      page = 0;
    function start() {
      if (page++) d.addPage();
      d.image("portal/logo.png", 40, 29, { width: 60 });
      d.font(bold)
        .fontSize(21)
        .fillColor(orange)
        .text("RRR Engineering Private Limited", 102, 27, {
          width: 453,
          align: "center",
        });
      d.fillColor(ink)
        .font(font)
        .fontSize(9.5)
        .text(
          "Diesel & gas generators, distribution and AMF panels, RECD supply & installation, servo stabilisers, transformers and engineering works",
          110,
          55,
          { width: 438, align: "center" },
        );
      d.rect(40, 85, width, 1.5).fill(orange);
      d.fillColor(ink)
        .fontSize(9)
        .text("Ref. " + (input.reference || number), 40, 95, { width: 385 })
        .text("Date: " + info.date.split("-").reverse().join("-"), 425, 95, {
          width: 130,
          align: "right",
        });
      d.rect(40, 774, width, 1).fill(orange);
      d.fillColor(ink)
        .font(font)
        .fontSize(9)
        .text(site.address, 40, 782, { width, align: "center" })
        .text(
          site.emails[0] + "    |    " + number + "    |    Page " + page,
          40,
          804,
          { width, align: "center" },
        );
      y = 121;
    }
    function room(h: number) {
      if (y + h > 757) start();
    }
    function paragraph(
      t: string,
      heading = false,
      color = ink,
      center = false,
    ) {
      if (!t) return;
      const style = heading ? bold : font,
        size = heading ? 12 : 11;
      const options = {
        width,
        lineGap: 2,
        align: center ? ("center" as const) : ("left" as const),
      };
      const h = d.font(style).fontSize(size).heightOfString(t, options);
      if (h > 560) {
        const split = Math.floor(t.length / 2);
        paragraph(t.slice(0, split), heading, color, center);
        paragraph(t.slice(split), heading, color, center);
        return;
      }
      room(h + (heading ? 34 : 5));
      d.font(style).fontSize(size).fillColor(color).text(t, 40, y, options);
      y += h + 6;
    }
    function row(cells: string[], widths: number[], strong = false) {
      const style = strong ? bold : font;
      const h = Math.max(
        24,
        ...cells.map(
          (v, i) =>
            d
              .font(style)
              .fontSize(10)
              .heightOfString(v, { width: widths[i] - 10 }) + 12,
        ),
      );
      room(h);
      let x = 40;
      cells.forEach((v, i) => {
        if (strong) d.rect(x, y, widths[i], h).fill("#fff3e8");
        d.rect(x, y, widths[i], h).lineWidth(0.5).stroke("#595959");
        d.font(style)
          .fontSize(10)
          .fillColor(ink)
          .text(v, x + 5, y + 6, {
            width: widths[i] - 10,
            align:
              i === cells.length - 1 || (cells.length === 5 && i >= 2)
                ? "right"
                : "left",
          });
        x += widths[i];
      });
      y += h;
    }
    start();
    paragraph(info.recipient, true);
    if (info.contact) paragraph("Kind attention: " + info.contact);
    paragraph("Address: " + info.address);
    paragraph(
      ["Mobile: " + customer.phone, customer.email]
        .filter(Boolean)
        .join("     |     "),
    );
    y += 6;
    if (long) {
      paragraph("TECHNICAL & COMMERCIAL PROPOSAL", true, ink, true);
      paragraph("Subject: " + info.title, true);
      paragraph("Dear Sir / Madam,");
      paragraph(
        info.intro ||
          "Thank you for your enquiry. We are pleased to submit our offer for " +
            info.title +
            ".",
      );
      paragraph(
        "The enclosed proposal covers the price schedule and commercial terms. Please contact us if you would like to discuss the equipment or site requirements.",
      );
      paragraph(
        "Best regards,\n" +
          info.signer +
          "\n" +
          site.phones[1] +
          "   |   " +
          site.emails[0],
        false,
        green,
      );
      start();
      paragraph("ANNEXURE I    /    PRICE SCHEDULE", true, ink, true);
    }
    paragraph(info.title, true, ink, true);
    const widths = [33, 229, 92, 65, 96];
    const header = () =>
      row(
        [
          "SN",
          long ? "Equipment / description" : "Bill of Materials",
          "Unit price (Rs.)",
          "Qty.",
          "Total cost (Rs.)",
        ],
        widths,
        true,
      );
    room(100);
    header();
    let base = 0;
    input.lines.forEach((l, i) => {
      const cents = Math.round(l.price * 100);
      base += cents * l.qty;
      if (y > 675) {
        start();
        header();
      }
      row(
        [
          String(i + 1),
          l.name,
          money(cents),
          [l.qty, l.unit].filter(Boolean).join(" "),
          money(cents * l.qty),
        ],
        widths,
      );
    });
    const tax = Math.round((base * input.tax) / 100);
    room(84);
    row(["Basic amount", money(base)], [419, 96]);
    row(["GST @ " + input.tax + "%", money(tax)], [419, 96]);
    row(["Grand total (INR)", money(base + tax)], [419, 96], true);
    y += 14;
    if (info.scope) {
      paragraph("Scope of supply", true);
      paragraph(info.scope);
    }
    if (long)
      paragraph("ANNEXURE II    /    COMMERCIAL TERMS & CONDITIONS", true);
    paragraph("Payment terms: " + input.terms);
    for (const [key, label] of Object.entries(sections))
      if (text(key)) paragraph(label + ": " + text(key));
    if (long && Object.keys(specs).some((k) => text(k))) {
      start();
      paragraph(
        "ANNEXURE III    /    TECHNICAL SPECIFICATIONS",
        true,
        ink,
        true,
      );
      for (const [key, label] of Object.entries(specs))
        if (text(key)) row([label, text(key)], [190, 325]);
      y += 12;
    }
    if (info.features) {
      paragraph("Features & additional specifications", true);
      paragraph(info.features);
    }
    if (info.includeBank && hasBank) {
      room(180);
      paragraph("Bank details", true, green);
      paragraph(bank, false, green);
    }
    room(95);
    paragraph(
      "With best regards,\nFor RRR Engineering Pvt. Ltd.\n" +
        info.signer +
        "\n" +
        site.phones[1] +
        "   |   " +
        site.phones[3] +
        "   |   " +
        site.emails[0],
      false,
      green,
    );
    d.end();
  });
}
