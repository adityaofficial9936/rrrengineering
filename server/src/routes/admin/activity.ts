import type { RequestHandler } from "express";
import { model, Schema } from "mongoose";
const Activity = model(
  "PortalActivity",
  new Schema({
    at: { type: Date, default: Date.now, index: true },
    actor: String,
    area: String,
    operation: String,
    record: String,
    status: Number,
  }),
);
const areas: Record<string, string> = {
  login: "Sign in",
  logout: "Sign out",
  team: "Staff",
  catalogue: "Products",
  service: "Service",
  leads: "Leads",
  quotes: "Quotations",
  finance: "Expenses",
  stock: "Inventory",
};
const actions: Record<string, string> = {
  feedback: "Feedback",
  quotes: "Create quotation",
  payment: "Payment or due date",
  review: "Review",
  order: "Order status",
  whatsapp: "WhatsApp",
  send: "Email",
  gst: "GST draft",
  template: "Template",
  save: "Save product",
};
export const track: RequestHandler = (req, res, next) => {
  if (!["POST", "PATCH", "DELETE", "PUT"].includes(req.method)) return next();
  const [area, ...parts] = req.path.slice(1).split("/");
  if (!Object.hasOwn(areas, area)) return next();
  res.once("finish", () => {
    const actor = res.locals.user?.name;
    if (!actor) return;
    const key = parts.at(-1) || "";
    const record = parts.find((p) =>
      /^(RRR-[A-F0-9]{12}|[a-f0-9]{24})$/.test(p),
    );
    void Activity.create({
      actor,
      area: areas[area],
      operation: Object.hasOwn(actions, key)
        ? actions[key]
        : req.method === "PATCH"
          ? "Update"
          : "Submit",
      record,
      status: res.statusCode,
    }).catch(() => console.error("Could not record portal activity"));
  });
  next();
};
export const activity: RequestHandler = async (_, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  res.json(await Activity.find().sort({ at: -1, _id: -1 }).limit(100).lean());
};
