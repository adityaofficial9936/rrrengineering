import express from "express";
import { model, Schema } from "mongoose";
import { z } from "zod";
const Stock = model(
  "Stock",
  new Schema({
    sku: { type: String, unique: true },
    name: String,
    minimum: Number,
    quantity: { type: Number, default: 0 },
    movements: [{ delta: Number, note: String, user: String, at: Date }],
  }),
);
export const stock = express.Router();
stock.get("/", async (_, res) => {
  res.json(await Stock.find().sort("name"));
});
stock.post("/", async (req, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  const row = z
    .object({
      sku: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9_-]{1,40}$/),
      name: z.string().trim().min(1).max(90),
      minimum: z.number().int().min(0).max(1000000),
    })
    .parse(req.body);
  try {
    await Stock.create(row);
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return res.sendStatus(409);
    throw e;
  }
  res.json({});
});
stock.post("/:id", async (req, res) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  const { delta, note, version } = z
    .object({
      delta: z
        .number()
        .int()
        .min(-1000000)
        .max(1000000)
        .refine((n) => n !== 0),
      note: z.string().trim().min(1).max(120),
      version: z.number().int().nonnegative(),
    })
    .parse(req.body);
  const result = await Stock.updateOne(
    {
      _id: z
        .string()
        .regex(/^[a-f0-9]{24}$/)
        .parse(req.params.id),
      __v: version,
      quantity: { $gte: Math.max(0, -delta) },
    },
    {
      $inc: { quantity: delta, __v: 1 },
      $push: {
        movements: { delta, note, user: res.locals.user.name, at: new Date() },
      },
    },
  );
  if (!result.matchedCount) return res.sendStatus(409);
  res.json({});
});
