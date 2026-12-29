import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { Schema, model } from "mongoose";
import express from "express";
import { z } from "zod";
const username = z.string().regex(/^[A-Za-z0-9._-]{2,40}$/);
const passwordRule = z
  .string()
  .min(16)
  .max(128)
  .refine(
    (value) =>
      process.env.NODE_ENV !== "production" || !value.startsWith("DemoOnly!"),
  );
function readAccounts() {
  try {
    return JSON.parse(process.env.PORTAL_USERS || "[]");
  } catch {
    throw Error("Invalid PORTAL_USERS JSON");
  }
}
const configured = z
  .array(
    z.object({
      name: username,
      role: z.enum(["owner", "sales", "engineer"]),
      password: passwordRule,
      email: z.email().optional(),
    }),
  )
  .parse(readAccounts());
if (
  new Set(configured.map((u) => u.name.toLowerCase())).size !==
  configured.length
)
  throw Error("Duplicate portal account");
const Staff = model(
  "PortalStaff",
  new Schema(
    {
      name: { type: String, unique: true, required: true },
      role: { type: String, required: true },
      email: String,
      enabled: { type: Boolean, default: true },
      salt: { type: String, select: false },
      hash: { type: String, select: false },
    },
    { timestamps: true },
  ),
);
const derive = promisify(scrypt);
const digest = (s: string) => createHash("sha256").update(s).digest();
export async function authenticate(name: string, password: string) {
  if (!passwordRule.safeParse(password).success) return null;
  const fixed = configured.find((u) => u.name === name);
  if (fixed)
    return timingSafeEqual(digest(password), digest(fixed.password))
      ? fixed
      : null;
  const account = await Staff.findOne({ name, enabled: true }).select(
    "+hash +salt",
  );
  if (!account?.salt || !account.hash) return null;
  const key = (await derive(password, account.salt, 64)) as Buffer;
  return timingSafeEqual(key, Buffer.from(account.hash, "hex"))
    ? account
    : null;
}
export async function team(all = false) {
  const fixed = configured.map(({ name, role, email }) => ({
    name,
    role,
    email,
    enabled: true,
    managed: false,
  }));
  const added = await Staff.find(all ? {} : { enabled: true }).lean();
  return [
    ...fixed,
    ...added
      .filter((a) => !fixed.some((f) => f.name === a.name))
      .map(({ name, role, email, enabled }) => ({
        name,
        role,
        email: email || undefined,
        enabled,
        managed: true,
      })),
  ];
}
export function staffRoutes(revoke: (name: string) => void) {
  const r = express.Router();
  r.use((_, res, next) =>
    res.locals.user.owner ? next() : res.sendStatus(403),
  );
  r.get("/", async (_, res) => res.json(await team(true)));
  r.post("/", async (req, res) => {
    const { name, role, password, email } = z
      .object({
        name: username,
        role: z.enum(["sales", "engineer"]),
        password: passwordRule,
        email: z.union([z.email(), z.literal("")]),
      })
      .parse(req.body);
    if (
      (await team(true)).some(
        (u) => u.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return res.sendStatus(409);
    const salt = randomBytes(16).toString("hex");
    const hash = ((await derive(password, salt, 64)) as Buffer).toString("hex");
    await Staff.create({ name, role, email, salt, hash });
    res.json({});
  });
  r.patch("/", async (req, res) => {
    const { name, enabled } = z
      .object({ name: username, enabled: z.boolean() })
      .parse(req.body);
    if (
      configured.some((u) => u.name === name) ||
      !(await Staff.exists({ name }))
    )
      return res.sendStatus(403);
    await Staff.updateOne({ name }, { enabled });
    revoke(name);
    res.json({});
  });
  return r;
}
