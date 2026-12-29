import express from "express";
import { model, Schema } from "mongoose";
import { z } from "zod";
import { team } from "./team";
import { Enquiry } from "../../models";
const Equipment = model(
  "Equipment",
  new Schema(
    {
      order: String,
      customer: String,
      phone: String,
      site: String,
      equipment: String,
      serial: { type: String, unique: true },
      engineer: String,
      installed: String,
      warranty: String,
      start: String,
      expiry: String,
      jobs: [
        {
          kind: String,
          scheduled: String,
          details: String,
          status: String,
          completed: String,
        },
      ],
      history: [{ at: Date, user: String, note: String }],
    },
    { timestamps: true, optimisticConcurrency: true },
  ),
);
const day = z.iso.date();
const optionalDay = z.union([day, z.literal("")]);
const text = z.string().trim().min(2).max(240);
const contract = z
  .object({
    engineer: z.string(),
    warranty: optionalDay,
    start: optionalDay,
    expiry: optionalDay,
  })
  .refine(
    (v) =>
      (!v.start && !v.expiry) || (v.start && v.expiry && v.start <= v.expiry),
  );
const task = z.object({
  kind: z.enum(["Installation", "Repair", "Maintenance", "Inspection"]),
  scheduled: day,
  details: text,
});
const validEngineer = async (name: string) =>
  (await team()).some((u) => u.role === "engineer" && u.name === name);
const router = express.Router();
router.use((_, res, next) =>
  res.locals.user.owner || res.locals.user.engineer
    ? next()
    : res.sendStatus(403),
);
router.get("/", async (_, res) => {
  const u = res.locals.user;
  const assets = await Equipment.find(u.owner ? {} : { engineer: u.name }).sort(
    "-updatedAt",
  );
  const engineers = u.owner
    ? (await team()).filter((v) => v.role === "engineer").map((v) => v.name)
    : [];
  res.json({ assets, engineers });
});
router.post("/", async (req, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  const input = z
    .object({
      order: z.string().regex(/^SO-[A-F0-9]{12}$/),
      site: text,
      equipment: text,
      serial: text.toUpperCase(),
      scheduled: day,
      engineer: z.string(),
    })
    .parse(req.body);
  if (!(await validEngineer(input.engineer))) return res.sendStatus(400);
  const quote = await model("Quote").findOne(
    {
      "purchase.number": input.order,
      "purchase.stage": { $in: ["Delivered", "Completed"] },
    },
    "lead",
  );
  if (!quote) return res.sendStatus(409);
  const lead = await Enquiry.findById(quote.get("lead"));
  if (!lead) return res.sendStatus(404);
  const { scheduled, ...asset } = input;
  try {
    const record = await Equipment.create({
      ...asset,
      customer: lead.get("name"),
      phone: lead.get("phone"),
      jobs: [
        {
          kind: "Installation",
          scheduled,
          status: "Scheduled",
          details: "Install and commission equipment",
        },
      ],
      history: [
        {
          at: new Date(),
          user: res.locals.user.name,
          note:
            "Installation assigned to " + input.engineer + " for " + scheduled,
        },
      ],
    });
    res.json(record);
  } catch (e) {
    if (e instanceof Error && Reflect.get(e, "code") === 11000)
      return res.sendStatus(409);
    throw e;
  }
});
router.patch("/:id", async (req, res) => {
  const u = res.locals.user;
  const record = await Equipment.findOne({
    _id: z
      .string()
      .regex(/^[a-f0-9]{24}$/)
      .parse(req.params.id),
    ...(u.owner ? {} : { engineer: u.name }),
  });
  if (!record) return res.sendStatus(404);
  if (req.body.version !== record.__v) return res.sendStatus(409);
  let note: string;
  if (req.body.action === "contract") {
    if (!u.owner) return res.sendStatus(403);
    const patch = contract.parse(req.body);
    if (!(await validEngineer(patch.engineer))) return res.sendStatus(400);
    Object.assign(record, patch);
    note =
      "Assigned to " +
      patch.engineer +
      " · Warranty " +
      (patch.warranty || "—") +
      " · AMC " +
      (patch.start || "—") +
      " to " +
      (patch.expiry || "—");
  } else if (req.body.action === "schedule") {
    const input = task.parse(req.body);
    if (input.kind === "Installation") return res.sendStatus(400);
    record.jobs.push({ ...input, status: "Scheduled" });
    note = input.kind + " scheduled " + input.scheduled + " · " + input.details;
  } else {
    const { job, action, details, scheduled } = z
      .object({
        job: z.string(),
        action: z.enum(["start", "finish", "reschedule"]),
        details: text,
        scheduled: day.optional(),
      })
      .parse(req.body);
    const j = record.jobs.id(job);
    if (!j || j.status === "Completed") return res.sendStatus(409);
    if (action === "reschedule") {
      if (!scheduled) return res.sendStatus(400);
      j.scheduled = scheduled;
      j.status = "Scheduled";
    } else if (action === "start") {
      if (j.status !== "Scheduled") return res.sendStatus(409);
      j.status = "In progress";
    } else {
      if (j.status !== "In progress") return res.sendStatus(409);
      j.status = "Completed";
      j.completed = new Date().toLocaleDateString("sv-SE", {
        timeZone: "Asia/Kolkata",
      });
      if (j.kind === "Installation") record.installed = j.completed;
    }
    note = j.kind + " · " + j.status + " · " + j.scheduled + " · " + details;
  }
  record.history.push({ at: new Date(), user: u.name, note });
  try {
    await record.save();
  } catch (e) {
    if (e instanceof Error && e.name === "VersionError")
      return res.sendStatus(409);
    throw e;
  }
  res.json(record);
});
export default router;
