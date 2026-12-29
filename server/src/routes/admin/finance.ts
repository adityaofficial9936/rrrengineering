import { model, Schema } from "mongoose";
import { z } from "zod";
import { ready, send } from "../../mail";
import { order } from "./quote";
import { team } from "./team";
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
export const expense = z.object({
  date: z.iso.date().refine((d) => d <= today()),
  reference: z.string().trim().toUpperCase().min(1).max(60),
  category: z.enum(["Equipment", "Transport", "Labour", "Overhead", "Other"]),
  note: z.string().trim().min(1).max(150),
  amount: z.number().int().positive().max(99999999999),
  order: z.string().max(30),
});
export const Expense = model(
  "Expense",
  new Schema(
    {
      date: String,
      reference: { type: String, unique: true },
      category: String,
      note: String,
      amount: Number,
      order: String,
      user: String,
    },
    { timestamps: true },
  ),
);
const Digest = model(
  "OwnerDigest",
  new Schema({ _id: String, status: String }, { timestamps: true }),
);
export const subtotal = (d: z.infer<typeof order>) =>
  d.lines.reduce((s, l) => s + Math.round(l.price * 100) * l.qty, 0);
export async function summary() {
  const orders = await model<{ details: unknown; paid?: number }>("Quote")
    .find(
      {
        "purchase.number": { $exists: true },
        "purchase.stage": { $ne: "Cancelled" },
      },
      "details purchase.number paid",
    )
    .lean();
  const rows = await Expense.find().sort("-date -createdAt").lean();
  const sales = orders.reduce(
    (s, q) => s + subtotal(order.parse(q.details)),
    0,
  );
  const costs = rows.reduce((s, r) => s + (r.amount || 0), 0);
  const collected = orders.reduce((s, q) => s + Number(q.paid || 0), 0);
  return { rows, sales, costs, collected, profit: sales - costs };
}
export async function dailyReport(now = new Date()) {
  if (process.env.OWNER_DAILY_REPORT !== "true" || !ready()) return;
  const day = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
  if (
    Number(
      now.toLocaleString("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        hourCycle: "h23",
      }),
    ) < 18
  )
    return;
  const owners = (await team()).filter((u) => u.role === "owner" && u.email);
  for (const user of owners) {
    const key = day + "/" + user.name;
    const claim = await Digest.updateOne(
      { _id: key },
      { $setOnInsert: { status: "pending" } },
      { upsert: true, timestamps: false },
    );
    if (!claim.upsertedCount) continue;
    try {
      const s = await summary();
      const money = (n: number) => "INR " + (n / 100).toFixed(2);
      await send(
        user.email!,
        "RRR Engineering | Owner report " + day,
        [
          "All-time totals through " + day + " IST",
          "Pre-tax orders " + money(s.sales),
          "Payments received including tax " + money(s.collected),
          "Recorded expenses " + money(s.costs),
          "Estimated profit " + money(s.profit),
          "Missing costs will overstate profit. Review Reports in the sales desk.",
        ].join("\n"),
      );
      await Digest.updateOne({ _id: key }, { status: "sent" });
    } catch {
      await Digest.updateOne({ _id: key }, { status: "check delivery" });
      console.error("Owner report failed. Verify delivery before retrying.");
    }
  }
}
