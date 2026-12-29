import express, { RequestHandler } from "express";
import { Schema, model } from "mongoose";
import { z } from "zod";
import sharp from "sharp";
import { parse } from "csv-parse/sync";
import { catalog } from "../../models";
import {
  generatorBrands,
  generatorCategories,
  ratings,
} from "../../../../client/src/config/business";
import defaults from "../../../../client/src/data/catalog.json";

const files = model(
  "ProductFile",
  new Schema({ mime: String, bytes: Buffer }, { timestamps: true }),
);
const router = express.Router();
const builtins = [...new Set(defaults.products.flatMap((p) => p.images))];
const categories = defaults.categories.map((c) => c.name);
const media = /^\/media\/[a-f0-9]{24}$/;
const text = z.string().trim().min(1).max(140);
const product = z
  .object({
    name: text,
    category: z.enum(categories),
    brand: text,
    capacityKVA: z.number().min(0).max(100000),
    shortDescription: z.string().trim().min(1).max(300),
    description: z.string().trim().min(1).max(3000),
    phase: z.string().max(60).default(""),
    type: z.string().max(60).default(""),
    fuelType: z.string().max(60).default(""),
    specs: z
      .array(z.object({ label: text, value: text }))
      .max(20)
      .default([]),
    features: z.array(text).max(15).default([]),
    applications: z.array(text).max(15).default([]),
    images: z
      .array(z.string().refine((v) => builtins.includes(v) || media.test(v)))
      .min(1)
      .max(6),
    imageAlt: z.string().max(160).default(""),
    brochure: z.union([z.literal(""), z.string().regex(media)]).default(""),
    seo: z
      .object({ title: z.string().max(100), description: z.string().max(240) })
      .default({ title: "", description: "" }),
    isFeatured: z.boolean().default(false),
  })
  .refine(
    (p) =>
      !generatorCategories.includes(p.category) ||
      (generatorBrands.includes(p.brand) &&
        p.capacityKVA >= ratings.min &&
        p.capacityKVA <= ratings.max),
    "Select an approved generator brand and a rating from 15 to 1500 kVA.",
  );
const slug = z
  .string()
  .max(150)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const store = catalog.products;
export function serveFile(owner = false): RequestHandler {
  return async (req, res) => {
    const id = String(req.params.id);
    if (!/^[a-f0-9]{24}$/.test(id)) return res.sendStatus(404);
    const path = "/media/" + id;
    if (
      !owner &&
      !(await store.exists({
        isActive: true,
        $or: [{ images: path }, { brochure: path }],
      }))
    )
      return res.sendStatus(404);
    const f = await files.findById(id);
    if (!f?.bytes || !f.mime) return res.sendStatus(404);
    if (f.mime === "application/pdf") res.attachment("product-brochure.pdf");
    res.type(f.mime).send(f.bytes);
  };
}
router.use((_, res, next) => {
  if (!res.locals.user.owner) return res.sendStatus(403);
  next();
});
router.get("/", async (_, res) => {
  res.json({
    items: await store.find().sort("-updatedAt"),
    builtins,
    categories,
    generatorBrands,
    generatorCategories,
  });
});
router.get("/media/:id", serveFile(true));
router.get("/images/:file", (req, res) => {
  if (!builtins.includes("/images/" + req.params.file))
    return res.sendStatus(404);
  res.sendFile(req.params.file, { root: "../client/public/images" });
});
router.post(
  "/upload",
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    limit: "5mb",
  }),
  async (req, res) => {
    let bytes = req.body;
    if (!Buffer.isBuffer(bytes)) return res.sendStatus(400);
    const pdf = req.is("application/pdf");
    if (pdf) {
      if (
        bytes.subarray(0, 5).toString() !== "%PDF-" ||
        !bytes.subarray(-1024).includes("%%EOF")
      )
        return res.sendStatus(400);
    } else {
      try {
        const image = sharp(bytes, { limitInputPixels: 24000000 });
        const { format } = await image.metadata();
        if (!["jpeg", "webp", "png"].includes(format))
          return res.sendStatus(400);
        bytes = await image
          .rotate()
          .resize({
            width: 1600,
            height: 1600,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 85 })
          .toBuffer();
      } catch {
        return res.sendStatus(400);
      }
    }
    const file = await files.create({
      mime: pdf ? "application/pdf" : "image/webp",
      bytes,
    });
    res.json({ path: "/media/" + file.id });
  },
);
router.post(
  "/import",
  express.text({ type: "text/csv", limit: "256kb" }),
  async (req, res) => {
    let rows: Record<string, string>[];
    try {
      rows = parse(req.body, {
        columns: true,
        bom: true,
        skip_empty_lines: true,
        trim: true,
      });
    } catch {
      return res.status(400).json({ error: "Check CSV headings and commas." });
    }
    if (!rows.length || rows.length > 100)
      return res.status(400).json({ error: "Import 1–100 rows at a time." });
    const results = [];
    for (const [index, row] of rows.entries()) {
      const parsed = product.safeParse({
        ...row,
        capacityKVA: Number(row.capacityKVA || 0),
        images: [row.image || "/images/generator.svg"],
        brochure: "",
      });
      const key = slug.safeParse(slugify(row.name || ""));
      if (
        !parsed.success ||
        !key.success ||
        !builtins.includes(parsed.data.images[0]) ||
        !row.image
      ) {
        results.push(
          "Row " + (index + 2) + " skipped. Check product details and image.",
        );
        continue;
      }
      const result = await store.updateOne(
        { slug: key.data },
        { $setOnInsert: { ...parsed.data, isActive: false } },
        { upsert: true },
      );
      results.push(
        row.name +
          (result.upsertedCount ? " — saved as draft" : " — already exists"),
      );
    }
    res.json(results);
  },
);
router.post("/save", async (req, res) => {
  const { item, action, id, version } = z
    .object({
      item: product,
      action: z.enum(["draft", "publish", "archive"]),
      id: z
        .string()
        .regex(/^[a-f0-9]{24}$/)
        .optional(),
      version: z.iso.datetime().optional(),
    })
    .parse(req.body);
  for (const path of [...item.images, item.brochure].filter((v) =>
    media.test(v),
  )) {
    if (
      !(await files.exists({
        _id: path.slice(7),
        mime: path === item.brochure ? "application/pdf" : "image/webp",
      })) ||
      item.images.includes(item.brochure)
    )
      return res.sendStatus(400);
  }
  if (!id) {
    const key = slug.safeParse(slugify(item.name));
    if (!key.success)
      return res
        .status(400)
        .json({ error: "Use a product name with English letters or numbers." });
    try {
      const doc = await new store({
        ...item,
        slug: key.data,
        isActive: action === "publish",
      }).save();
      return res.json(doc);
    } catch (e) {
      if (e instanceof Error && Reflect.get(e, "code") === 11000)
        return res
          .status(409)
          .json({
            error: "That product URL exists. Choose a unique model name.",
          });
      throw e;
    }
  }
  if (!version) return res.sendStatus(400);
  const existing = await store.findOne({ _id: id, updatedAt: version });
  if (!existing)
    return res
      .status(409)
      .json({ error: "Product changed. Refresh the catalogue." });
  const update =
    action === "archive"
      ? { $set: { isActive: false, archived: true } }
      : action === "draft" && existing.isActive
        ? { $set: { draft: item } }
        : {
            $set: { ...item, isActive: action === "publish", archived: false },
            $unset: { draft: 1 },
          };
  const doc = await store.findOneAndUpdate(
    { _id: id, updatedAt: version },
    update,
    { returnDocument: "after" },
  );
  if (!doc)
    return res
      .status(409)
      .json({ error: "Product changed. Refresh the catalogue." });
  res.json(doc);
});
export default router;
