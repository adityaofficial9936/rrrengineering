import { offer, offerPdf } from "./offer";
import PDFDocument from "pdfkit";
import { z } from "zod";
import { site } from "../../../../client/src/config/site";
export const order = z.object({
  offer: offer.optional(),
  lines: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(90),
        unit: z.string().trim().max(12).optional(),
        qty: z.number().int().min(1).max(999),
        price: z.number().positive().max(99999999).multipleOf(0.01),
      }),
    )
    .min(1)
    .max(10),
  tax: z.number().min(0).max(100),
  terms: z.string().trim().min(1).max(600),
  reference: z.string().trim().max(80),
});
export function render(
  input: z.infer<typeof order>,
  customer: { name: string; city: string; phone: string },
  number: string,
  billing?: {
    at: Date;
    orderNumber: string;
    receipt?: { amount: number; reference: string };
  },
) {
  const money = (paise: number) =>
    (paise / 100).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const values = input.lines.map((i) => Math.round(i.price * 100) * i.qty);
  const subtotal = values.reduce((a, b) => a + b, 0),
    tax = Math.round((subtotal * input.tax) / 100);
  const total = money(subtotal + tax);
  if (input.offer && !billing)
    return { total, pdf: offerPdf(input, customer, number) };
  const pdf = new Promise<Buffer>((resolve, reject) => {
    const d = new PDFDocument({ size: "A4", margin: 40 });
    const chunks: Buffer[] = [];
    d.on("data", (b) => chunks.push(b))
      .on("end", () => resolve(Buffer.concat(chunks)))
      .on("error", reject);
    d.image("portal/logo.png", 40, 36, { width: 70 });
    d.fillColor("#0b213e")
      .font("Helvetica-Bold")
      .fontSize(17)
      .text(site.name, 125, 42);
    d.font("Helvetica")
      .fontSize(10)
      .text(site.phones[0] + "   |   " + site.emails[0], 125, 68);
    d.rect(40, 95, 515, 3).fill("#ffb400");
    d.fillColor("#0b213e")
      .fontSize(16)
      .text(
        (billing
          ? billing.receipt
            ? "Payment receipt "
            : "Pro forma invoice "
          : "Quotation ") + number,
        40,
        115,
        { width: 390 },
      );
    d.fontSize(10).text(
      (billing?.at ?? new Date()).toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
      }),
      430,
      119,
      { align: "right" },
    );
    d.text(
      [
        customer.name,
        customer.city,
        customer.phone,
        billing?.orderNumber ?? input.reference,
      ]
        .filter(Boolean)
        .join("  /  "),
      40,
      150,
      { width: 515 },
    );
    if (billing?.receipt) {
      const receipt = billing.receipt;
      d.rect(40, 215, 515, 80).fill("#0b213e");
      d.fillColor("#ffffff").fontSize(11).text("AMOUNT RECEIVED", 58, 230);
      d.font("Helvetica-Bold")
        .fontSize(21)
        .text("INR " + money(receipt.amount), 58, 251);
      d.fillColor("#0b213e").fontSize(12).text("Payment reference", 40, 325);
      d.font("Helvetica").text(receipt.reference, 40, 347, { width: 510 });
      d.fontSize(10).text(
        "This receipt acknowledges only the payment listed above.",
        40,
        440,
      );
      d.moveDown().text(site.address, { width: 510 });
      d.end();
      return;
    }
    let y = Math.max(195, d.y + 16);
    if (billing) {
      d.font("Helvetica-Bold").text(
        "For payment planning only. No tax invoice issued by this document.",
        40,
        y,
      );
      y += 28;
    }
    function row(a: string, b: string, c: string, e: string) {
      d.text(a, 45, y, { width: 230 });
      d.text(b, 280, y, { width: 35, align: "right" });
      d.text(c, 320, y, { width: 100, align: "right" });
      d.text(e, 425, y, { width: 125, align: "right" });
      y += Math.max(25, d.heightOfString(a, { width: 230 }) + 10);
    }
    d.font("Helvetica-Bold");
    row("Equipment / service", "Qty", "Rate (INR)", "Amount (INR)");
    d.font("Helvetica");
    input.lines.forEach((l, i) => {
      if (y > 665) {
        d.addPage();
        y = 50;
      }
      row(
        l.name,
        String(l.qty),
        money(Math.round(l.price * 100)),
        money(values[i]),
      );
    });
    if (y > 575) {
      d.addPage();
      y = 50;
    }
    row("Subtotal", "", "", money(subtotal));
    row("Tax (" + input.tax + "%)", "", "", money(tax));
    d.font("Helvetica-Bold").fillColor("#00816e");
    row(billing ? "Order total (INR)" : "Total payable (INR)", "", "", total);
    d.font("Helvetica")
      .fillColor("#0b213e")
      .text("Terms", 40, y + 16)
      .text(input.terms, 40, y + 34, { width: 510 });
    d.moveDown().fontSize(9).text(site.address, { width: 510 });
    d.end();
  });
  return { pdf, total };
}
