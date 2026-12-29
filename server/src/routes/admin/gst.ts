import PDFDocument from "pdfkit";
import { z } from "zod";
import { site } from "../../../../client/src/config/site";
import { order } from "./quote";
import { subtotal } from "./finance";
export const billing = z.object({
  buyer: z.string().trim().min(2).max(90),
  address: z.string().trim().min(5).max(180),
  delivery: z.string().trim().min(5).max(180),
  gstin: z.union([
    z.literal(""),
    z
      .string()
      .toUpperCase()
      .regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/),
  ]),
  state: z
    .string()
    .trim()
    .regex(/^(0[1-9]|[12][0-9]|3[0-8]) [A-Za-z &.-]+$/),
  codes: z
    .array(
      z.object({
        code: z.string().regex(/^\d{4}(\d{2}){0,2}$/),
        unit: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z]{3}$/),
      }),
    )
    .min(1)
    .max(10),
});
export function draft(
  input: z.infer<typeof order>,
  b: z.infer<typeof billing>,
  po: string,
) {
  const base = subtotal(input),
    tax = Math.round((base * input.tax) / 100);
  const local = b.state.slice(0, 2) === site.gst.slice(0, 2);
  const money = (n: number) => (n / 100).toFixed(2);
  return new Promise<Buffer>((resolve, reject) => {
    const d = new PDFDocument({ size: "A4", margin: 42 });
    const chunks: Buffer[] = [];
    d.on("data", (v) => chunks.push(v))
      .on("error", reject)
      .on("end", () => resolve(Buffer.concat(chunks)));
    function header() {
      d.rect(42, 42, 510, 35).fill("#0b213e");
      d.fillColor("#ffb400")
        .font("Helvetica-Bold")
        .fontSize(13)
        .text("GST INVOICE DRAFT   /   NOT VALID FOR TAX CREDIT", 52, 54);
      d.fillColor("#0b213e")
        .fontSize(11)
        .text(site.name + "   |   GSTIN " + site.gst, 42, 92);
      d.font("Helvetica")
        .fontSize(10)
        .text(site.address, { width: 510 })
        .moveDown();
      d.text(
        "Order " +
          po +
          "    /    Draft date " +
          new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }),
      ).moveDown();
    }
    header();
    d.text("Bill to: " + b.buyer + "   /   " + (b.gstin || "Unregistered"))
      .text(b.address)
      .moveDown(0.5)
      .text("Ship to: " + b.delivery)
      .text("Place of supply: " + b.state + "    /    Reverse charge: No")
      .moveDown();
    input.lines.forEach((l, i) => {
      if (d.y > 660) {
        d.addPage();
        header();
      }
      const item = b.codes[i];
      d.font("Helvetica-Bold")
        .text(i + 1 + ". " + l.name)
        .font("Helvetica")
        .text(
          "HSN/SAC " +
            item.code +
            "    /    " +
            l.qty +
            " " +
            item.unit +
            " x INR " +
            money(Math.round(l.price * 100)) +
            "    /    Taxable INR " +
            money(Math.round(l.price * 100) * l.qty),
        )
        .moveDown();
    });
    if (d.y > 600) {
      d.addPage();
      header();
    }
    d.text("Taxable value INR " + money(base));
    if (local)
      d.text(
        "CGST " + input.tax / 2 + "% INR " + money(Math.round(tax / 2)),
      ).text(
        "SGST " + input.tax / 2 + "% INR " + money(tax - Math.round(tax / 2)),
      );
    else d.text("IGST " + input.tax + "% INR " + money(tax));
    d.moveDown()
      .font("Helvetica-Bold")
      .fontSize(15)
      .fillColor("#00816e")
      .text("Order total INR " + money(base + tax));
    d.moveDown()
      .fontSize(10)
      .fillColor("#0b213e")
      .text(
        "For accounts review only. No invoice number or IRN has been issued.",
      );
    d.end();
  });
}
