import { formats, sections, specs, hasBank } from "./offer";
import { track, activity } from "./activity";
import { expense, Expense, summary, dailyReport } from "./finance";
import { billing, draft } from "./gst";
import { stock } from "./stock";
import { whatsappReady, sendDocument } from "./whatsapp";
import { notifyDue, dueFilter } from "./reminders";
import products from "./products";
import express from "express";
import rateLimit from "express-rate-limit";
import { authenticate, team, staffRoutes } from "./team";
import service from "./service";
import { randomBytes } from "node:crypto";
import { model, Schema } from "mongoose";
import { z } from "zod";
import { Enquiry, catalog } from "../../models";
import { schema } from "../../../../client/src/lib/schema";
import { send, ready } from "../../mail";
import { order, render } from "./quote";
const router = express.Router();
const api = express.Router();
router.use((_req, res, next) => {
  res.set({
    "X-Robots-Tag": "noindex, nofollow",
    "Cache-Control": "private, no-store",
  });
  next();
});
router.use("/api", api);
router.use(express.static("portal", { cacheControl: false }));
const sessions = new Map<
  string,
  { name: string; owner: boolean; engineer: boolean; expires: number }
>();

const cookie = "rrr_session";
api.use((req, res, next) => {
  const source = req.get("Sec-Fetch-Site");
  if (source && source !== "same-origin" && source !== "none")
    return res.sendStatus(403);
  if (req.method !== "GET" && req.get("X-Portal") !== "1")
    return res.sendStatus(403);
  const token =
    req.headers.cookie?.match(
      /(?:^|; *)rrr_session=([a-f0-9]{64})(?:;|$)/,
    )?.[1] || "";
  res.locals.token = token;
  next();
});
api.use(track);
api.post(
  "/login",
  rateLimit({ windowMs: 900000, limit: 12, skipSuccessfulRequests: true }),
  async (req, res) => {
    const { name, password } = z
      .object({ name: z.string(), password: z.string() })
      .parse(req.body);
    const user = await authenticate(name, password);
    if (!user) return res.sendStatus(401);
    const token = randomBytes(32).toString("hex"),
      maxAge = 8 * 3600000;
    for (const [key, s] of sessions)
      if (s.expires < Date.now()) sessions.delete(key);
    res.locals.user = { name };
    sessions.delete(res.locals.token);
    sessions.set(token, {
      name,
      owner: user.role === "owner",
      engineer: user.role === "engineer",
      expires: Date.now() + maxAge,
    });
    res
      .cookie(cookie, token, {
        httpOnly: true,
        sameSite: "strict",
        secure:
          process.env.NODE_ENV === "production" ||
          req.secure ||
          !["localhost", "127.0.0.1"].includes(req.hostname),
        path: "/admin",
        maxAge,
      })
      .json({});
  },
);
api.use((_req, res, next) => {
  const s = sessions.get(res.locals.token);
  if (!s || s.expires <= Date.now()) return res.sendStatus(401);
  res.locals.user = s;
  res.locals.scope = s.owner ? {} : { assigned: s.name };
  next();
});
api.get("/activity", activity);
api.use("/catalogue", products);
api.post("/logout", (_, res) => {
  sessions.delete(res.locals.token);
  res.clearCookie(cookie, { path: "/admin" }).json({});
});
api.use(
  "/team",
  staffRoutes((name) => {
    for (const [token, s] of sessions)
      if (s.name === name) sessions.delete(token);
  }),
);
api.use("/service", service);
api.use((req, res, next) => {
  if (!res.locals.user.engineer) return next();
  if (req.method === "GET" && req.path === "/desk")
    return res.json({ name: res.locals.user.name, engineer: true });
  res.sendStatus(403);
});
export function scheduleReminders() {
  if (process.env.OWNER_DAILY_REPORT === "true") {
    const run = () =>
      dailyReport().catch(() => console.error("Owner report check failed"));
    void run();
    setInterval(run, 300000).unref();
  }
  if (process.env.STAFF_REMINDERS !== "true") return;
  const tick = () =>
    team()
      .then(notifyDue)
      .catch(() => console.error("Reminder check failed"));
  void tick();
  setInterval(tick, 60000).unref();
}
api.get("/due", async (_, res) => {
  res.json(
    await Enquiry.find(
      { ...res.locals.scope, ...dueFilter() },
      "name next",
    ).sort("next"),
  );
});
api.use("/stock", stock);
const Template = model(
  "QuoteTemplate",
  new Schema({
    name: { type: String, unique: true },
    details: Schema.Types.Mixed,
  }),
);
const Quote = model(
  "Quote",
  new Schema(
    {
      lead: { type: Schema.Types.ObjectId, index: true },
      number: { type: String, unique: true },
      email: String,
      total: String,
      author: String,
      details: Schema.Types.Mixed,
      gstDraft: Schema.Types.Mixed,
      billTo: { name: String, city: String, phone: String },
      pdf: Buffer,
      sent: Date,
      sending: Boolean,
      review: { type: String, default: "Pending" },
      reviewedBy: String,
      reviewedAt: Date,
      reason: String,
      waStatus: String,
      waReceipt: String,
      waActor: String,
      waAt: Date,
      dueDate: String,
      paid: { type: Number, default: 0 },
      receipts: [{ amount: Number, reference: String, user: String, at: Date }],
      purchase: {
        type: new Schema(
          {
            number: String,
            reference: String,
            stage: String,
            events: [{ stage: String, user: String, at: Date, note: String }],
          },
          { _id: false },
        ),
      },
    },
    { timestamps: true },
  ),
);
api.get("/finance", async (_, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  res.json(await summary());
});
api.post("/finance", async (req, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  const row = expense.parse(req.body);
  if (
    row.order &&
    !(await Quote.exists({
      "purchase.number": row.order,
      "purchase.stage": { $ne: "Cancelled" },
    }))
  )
    return res.sendStatus(400);
  try {
    await Expense.create({ ...row, user: res.locals.user.name });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return res.sendStatus(409);
    throw e;
  }
  res.json({});
});
api.get("/desk", async (_, res) => {
  const { name, owner } = res.locals.user;
  const leads = await Enquiry.find(res.locals.scope).sort("-updatedAt");
  const quotes = await Quote.find(
    { lead: { $in: leads.map((l) => l._id) } },
    owner ? "-pdf" : "-pdf -gstDraft",
  ).sort("-createdAt");
  res.json({
    name,
    owner,
    staff: owner
      ? (await team()).filter((u) => u.role !== "engineer").map((u) => u.name)
      : [name],
    leads,
    quotes,
    quotation: { formats, sections, specs, hasBank },
    templates: await Template.find().sort("name"),
    mail: ready(),
    whatsapp: whatsappReady(),
    products: await catalog.products
      .find({ isActive: true }, "name")
      .sort("name"),
  });
});
api.post("/leads", async (req, res) => {
  const lead = schema.parse(req.body);
  res.json(
    await new Enquiry({ ...lead, assigned: res.locals.user.name }).save(),
  );
});
const id = z.string().regex(/^[a-f0-9]{24}$/);
api.post("/leads/:id/feedback", async (req, res) => {
  const reply = z
    .object({
      channel: z.enum(["Phone", "WhatsApp", "Email", "In person"]),
      rating: z.number().int().min(1).max(5).optional(),
      comment: z.string().trim().min(1).max(1000),
    })
    .parse(req.body);
  const result = await Enquiry.updateOne(
    { _id: id.parse(req.params.id), ...res.locals.scope },
    {
      $push: {
        feedback: { ...reply, at: new Date(), user: res.locals.user.name },
      },
    },
  );
  if (!result.matchedCount) return res.sendStatus(404);
  res.json({ saved: true });
});
api.patch("/leads/:id", async (req, res) => {
  const { stage, next, note, assigned, email } = z
    .object({
      stage: z.enum([
        "New",
        "Contacted",
        "Site visit",
        "Quoted",
        "Negotiation",
        "Won",
        "Lost",
      ]),
      next: z.iso.datetime().nullable(),
      note: z.string().trim().max(700),
      assigned: z.string(),
      email: z.union([z.literal(""), z.email()]),
    })
    .parse(req.body);
  if (
    !(await team()).some((u) => u.name === assigned && u.role !== "engineer") ||
    (!res.locals.user.owner && assigned !== res.locals.user.name)
  )
    return res.sendStatus(403);
  const updated = await Enquiry.findOneAndUpdate(
    { _id: id.parse(req.params.id), ...res.locals.scope },
    {
      $set: { stage, next, assigned, email },
      $push: {
        history: {
          at: new Date(),
          user: res.locals.user.name,
          note: [stage, assigned, next, note].filter(Boolean).join(" · "),
        },
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) return res.sendStatus(404);
  res.json(updated);
});
api.post("/leads/:id/quotes", async (req, res) => {
  const lead = await Enquiry.findOne({
    _id: id.parse(req.params.id),
    ...res.locals.scope,
  }).lean();
  if (!lead) return res.sendStatus(404);
  const input = order.parse(req.body);
  if (input.offer?.includeBank && !hasBank) return res.sendStatus(400);
  const number = "RRR-" + randomBytes(6).toString("hex").toUpperCase();
  const customer = schema.parse(lead);
  const { total, pdf } = render(input, customer, number);
  const q = await Quote.create({
    number,
    total,
    details: input,
    billTo: { name: customer.name, city: customer.city, phone: customer.phone },
    pdf: await pdf,
    lead: lead._id,
    email: customer.email,
    author: res.locals.user.name,
  });
  res.json({ number: q.number });
});
api.use("/quotes/:number", async (req, res, next) => {
  const number = z
    .string()
    .regex(/^RRR-[A-F0-9]{12}$/)
    .parse(req.params.number);
  const quote = await Quote.findOne({ number });
  if (
    !quote ||
    !(await Enquiry.exists({ _id: quote.lead, ...res.locals.scope }))
  )
    return res.sendStatus(404);
  res.locals.quote = quote;
  next();
});
api.post("/quotes/:number/template", async (req, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  const name = z.string().trim().min(1).max(60).parse(req.body.name);
  const details = order.parse({ ...res.locals.quote.details, reference: "" });
  if (details.offer)
    Object.assign(details.offer, {
      recipient: "",
      address: "",
      contact: "",
      date: "",
      includeBank: false,
    });
  try {
    await Template.create({ name, details });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return res.sendStatus(409);
    throw e;
  }
  res.json({});
});
api.post("/quotes/:number/payment", async (req, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  const q = res.locals.quote;
  if (!q.purchase || q.purchase.stage === "Cancelled")
    return res.sendStatus(409);
  const input = z
    .union([
      z.object({ dueDate: z.iso.date() }).strict(),
      z
        .object({
          amount: z.number().int().positive(),
          reference: z.string().trim().toUpperCase().min(1).max(80),
        })
        .strict(),
    ])
    .parse(req.body);
  const total = Math.round(Number(q.total.replaceAll(",", "")) * 100);
  if (!Number.isSafeInteger(total)) return res.sendStatus(409);
  const filter = { _id: q._id, "purchase.stage": q.purchase.stage };
  if ("amount" in input) {
    if (input.amount > total) return res.sendStatus(400);
    const r = await Quote.updateOne(
      {
        ...filter,
        "receipts.reference": { $ne: input.reference },
        $or: [
          { paid: { $exists: false } },
          { paid: { $lte: total - input.amount } },
        ],
      },
      {
        $inc: { paid: input.amount },
        $push: {
          receipts: { ...input, user: res.locals.user.name, at: new Date() },
        },
      },
    );
    if (!r.matchedCount) return res.sendStatus(409);
  } else {
    const r = await Quote.updateOne(
      { ...filter, dueDate: q.dueDate ?? null },
      { $set: { dueDate: input.dueDate } },
    );
    if (!r.matchedCount) return res.sendStatus(409);
  }
  res.json({});
});
api.post("/quotes/:number/review", async (req, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  const { review, reason } = z
    .object({
      review: z.enum(["Approved", "Changes requested"]),
      reason: z.string().trim().max(300).default(""),
    })
    .parse(req.body);
  if (review === "Changes requested" && !reason) return res.sendStatus(400);
  const saved = await Quote.findOneAndUpdate(
    { _id: res.locals.quote._id, review: { $in: [null, "Pending"] } },
    {
      $set: {
        review,
        reason,
        reviewedBy: res.locals.user.name,
        reviewedAt: new Date(),
      },
    },
  );
  if (!saved) return res.sendStatus(409);
  res.json({});
});
const transitions: Record<string, string[]> = {
  Confirmed: ["Dispatched", "Cancelled"],
  Dispatched: ["Delivered"],
  Delivered: ["Completed"],
};
api.post("/quotes/:number/order", async (req, res) => {
  const q = res.locals.quote,
    user = res.locals.user.name;
  const { stage, note } = z
    .object({
      stage: z.enum([
        "Confirmed",
        "Dispatched",
        "Delivered",
        "Completed",
        "Cancelled",
      ]),
      note: z.string().trim().min(2).max(240),
    })
    .parse(req.body);
  const event = { stage, note, user, at: new Date() };
  if (q.review !== "Approved" || q.purchase?.stage === "Cancelled")
    return res.sendStatus(403);
  if (stage === "Confirmed") {
    const number = "SO-" + q.number.slice(4);
    const saved = await Quote.findOneAndUpdate(
      { _id: q._id, purchase: null, review: "Approved" },
      {
        $set: { purchase: { number, reference: note, stage, events: [event] } },
      },
    );
    if (!saved) return res.sendStatus(409);
  } else {
    if (stage === "Cancelled" && !res.locals.user.owner)
      return res.sendStatus(403);
    const before = q.purchase?.stage;
    if (!transitions[before]?.includes(stage)) return res.sendStatus(409);
    if (
      !(await Quote.findOneAndUpdate(
        {
          _id: q._id,
          "purchase.stage": before,
          ...(stage === "Cancelled"
            ? { "receipts.0": { $exists: false } }
            : {}),
        },
        {
          $set: { "purchase.stage": stage },
          $push: { "purchase.events": event },
        },
      ))
    )
      return res.sendStatus(409);
  }
  const update: Record<string, unknown> = {
    $push: {
      history: { ...event, note: q.number + " · " + stage + " · " + note },
    },
  };
  if (stage === "Confirmed") update.$set = { stage: "Won", next: null };
  if (
    stage === "Cancelled" &&
    !(await Quote.exists({
      lead: q.lead,
      "purchase.stage": { $exists: true, $ne: "Cancelled" },
    }))
  )
    update.$set = { stage: "Contacted" };
  await Enquiry.updateOne({ _id: q.lead }, update);
  res.json({});
});
api.post(
  "/quotes/:number/whatsapp",
  rateLimit({ windowMs: 60000, limit: 10 }),
  async (req, res) => {
    const q = res.locals.quote;
    if (q.review !== "Approved" || q.purchase?.stage === "Cancelled")
      return res.sendStatus(403);
    const { phone } = z
      .object({
        consent: z.literal(true),
        phone: z.string().regex(/^[6-9]\d{9}$/),
      })
      .parse(req.body);
    if (!whatsappReady()) return res.sendStatus(503);
    if (!(await Enquiry.exists({ _id: q.lead, phone, ...res.locals.scope })))
      return res.sendStatus(412);
    if (
      !(await Quote.findOneAndUpdate(
        { _id: q._id, waStatus: null },
        {
          $set: {
            waStatus: "Sending",
            waActor: res.locals.user.name,
            waAt: new Date(),
          },
        },
      ))
    )
      return res.sendStatus(409);
    try {
      const receipt = await sendDocument(phone, q.number, q.pdf);
      await Quote.updateOne(
        { _id: q._id },
        { waStatus: "Accepted", waReceipt: receipt },
      );
      res.json({});
    } catch {
      await Quote.updateOne({ _id: q._id }, { waStatus: "Check delivery" });
      res.sendStatus(502);
    }
  },
);
api.post("/quotes/:number/gst", async (req, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  const q = res.locals.quote;
  const info = billing.parse(req.body);
  if (
    !q.purchase ||
    q.purchase.stage === "Cancelled" ||
    info.codes.length !== q.details.lines.length
  )
    return res.sendStatus(400);
  await Quote.updateOne({ _id: q._id }, { $set: { gstDraft: info } });
  res.json({});
});
api.get("/quotes/:number/gst", async (_, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  const q = res.locals.quote;
  if (!q.gstDraft || !q.purchase || q.purchase.stage === "Cancelled")
    return res.sendStatus(404);
  res
    .type("application/pdf")
    .set(
      "Content-Disposition",
      'inline; filename="GST-draft-' + q.purchase.number + '.pdf"',
    )
    .send(
      await draft(
        order.parse(q.details),
        billing.parse(q.gstDraft),
        q.purchase.number,
      ),
    );
});
api.get("/quotes/:number/documents/:key", async (req, res) => {
  const q = res.locals.quote;
  const po = q.purchase;
  if (!po || po.stage === "Cancelled") return res.sendStatus(404);
  const customer = q.billTo?.name
    ? q.billTo
    : await Enquiry.findOne(
        { _id: q.lead, ...res.locals.scope },
        "name city phone",
      );
  if (!customer) return res.sendStatus(404);
  const invoice = req.params.key === "invoice";
  const receipt = invoice
    ? undefined
    : q.receipts.find(
        (r: { _id: unknown }) => String(r._id) === req.params.key,
      );
  if (!invoice && !receipt) return res.sendStatus(404);
  const number = invoice
    ? "PI-" + q.number.slice(4)
    : "RC-" + String(receipt._id).toUpperCase();
  const { pdf } = render(order.parse(q.details), customer, number, {
    orderNumber: po.number,
    at: receipt?.at ?? po.events[0].at,
    receipt,
  });
  res
    .type("application/pdf")
    .set("Content-Disposition", 'inline; filename="' + number + '.pdf"')
    .send(await pdf);
});
api.get("/quotes/:number/pdf", (_, res) => {
  const q = res.locals.quote;
  res
    .set("Content-Disposition", "inline; filename=" + q.number + ".pdf")
    .type("application/pdf")
    .send(q.pdf);
});
api.post(
  "/quotes/:number/send",
  rateLimit({ windowMs: 60000, limit: 10 }),
  async (_, res) => {
    const q = res.locals.quote;
    if (q.review !== "Approved" || q.purchase?.stage === "Cancelled")
      return res.sendStatus(403);
    if (!ready() || !q.email) return res.sendStatus(503);
    if (
      !(await Enquiry.exists({
        _id: q.lead,
        email: q.email,
        ...res.locals.scope,
      }))
    )
      return res.sendStatus(412);
    if (
      !(await Quote.findOneAndUpdate(
        { _id: q._id, sending: { $ne: true }, sent: null },
        { sending: true },
      ))
    )
      return res.sendStatus(409);
    try {
      await send(
        q.email,
        "RRR Engineering quotation " + q.number,
        "Thank you for your enquiry. Please find your quotation attached. Reply to this email with any questions.",
        { filename: q.number + ".pdf", content: q.pdf },
      );
    } catch {
      await Quote.updateOne({ _id: q._id }, { sending: false });
      return res.sendStatus(502);
    }
    await Quote.updateOne({ _id: q._id }, { sent: new Date(), sending: false });
    res.json({});
  },
);
export default router;
