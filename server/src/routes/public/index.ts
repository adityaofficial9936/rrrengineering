import {
  generatorBrands,
  generatorCategories,
  ratings,
} from "../../../../client/src/config/business";
import { Router, Response, RequestHandler } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import mail from "nodemailer";
import { catalog, Enquiry } from "../../models";
import { schema } from "../../../../client/src/lib/schema";
const router = Router(),
  env = process.env;
const active = { isActive: true },
  projection = "-createdBy -updatedBy -__v";
const availableProducts = {
  ...active,
  $or: [
    { category: { $nin: generatorCategories } },
    {
      brand: { $in: generatorBrands },
      capacityKVA: { $gte: ratings.min, $lte: ratings.max },
    },
  ],
};
const ok = (res: Response, data: unknown, meta?: unknown) =>
  res.json({ success: true, data, message: "OK", meta });
const wrap =
  (fn: RequestHandler): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
router.get("/health", (_, res) => ok(res, { status: "up" }));
const str = z.string().max(120).optional(),
  num = z.coerce.number().nonnegative().optional();
const query = z.object({
  category: str,
  brand: str,
  type: str,
  phase: str,
  q: str,
  minKva: num,
  maxKva: num,
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  sort: z.enum(["newest", "popularity"]).default("popularity"),
});
router.get(
  "/products",
  wrap(async (req, res) => {
    const { q, minKva, maxKva, page, limit, sort, ...fields } = query.parse(
      req.query,
    );
    const filter: Record<string, unknown> = { ...availableProducts, ...fields };
    if (q)
      filter.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (minKva !== undefined || maxKva !== undefined)
      filter.capacityKVA = {
        $gte: minKva ?? 0,
        $lte: maxKva ?? Number.MAX_SAFE_INTEGER,
      };
    const [items, total] = await Promise.all([
      catalog.products
        .find(filter, projection)
        .sort(sort === "newest" ? "-createdAt" : "order")
        .skip((page - 1) * limit)
        .limit(limit),
      catalog.products.countDocuments(filter),
    ]);
    ok(res, items, { page, limit, total });
  }),
);
for (const key of [
  "categories",
  "services",
  "projects",
  "testimonials",
  "settings",
] as const)
  router.get(
    "/" + key,
    wrap(async (_, res) => {
      const rows = await catalog[key]
        .find(
          key === "testimonials" ? { ...active, approved: true } : active,
          projection,
        )
        .sort("order");
      ok(res, key === "settings" ? (rows[0] ?? null) : rows);
    }),
  );
for (const key of ["products", "services"] as const)
  router.get(
    "/" + key + "/:slug",
    wrap(async (req, res, next) => {
      const item = await catalog[key]
        .findOne(
          {
            ...(key === "products" ? availableProducts : active),
            slug: req.params.slug,
          },
          projection,
        )
        .lean();
      if (!item) return next();
      ok(
        res,
        key === "services"
          ? item
          : {
              ...item,
              related: await catalog.products
                .find(
                  {
                    ...availableProducts,
                    category: Reflect.get(item, "category"),
                    _id: { $ne: item._id },
                  },
                  projection,
                )
                .limit(3),
            },
      );
    }),
  );
export const limited = {
  success: false,
  data: null,
  message: "Please try again later",
};
router.post(
  "/enquiries",
  rateLimit({ windowMs: 900000, limit: 6, message: limited }),
  wrap(async (req, res) => {
    const lead = schema.parse(req.body);
    await new Enquiry(lead).save();
    ok(res.status(201), { saved: true });
    if (env.EMAIL_ENABLED === "true")
      mail
        .createTransport({
          host: env.SMTP_HOST,
          port: 587,
          requireTLS: true,
          auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
        })
        .sendMail({
          from: env.SMTP_USER,
          to: env.NOTIFY_EMAIL,
          subject: "New website enquiry",
          text: JSON.stringify(lead, null, 2),
        })
        .catch(() => console.error("Notification failed"));
  }),
);
export default router;
