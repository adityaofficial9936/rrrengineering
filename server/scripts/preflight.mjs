import { existsSync } from "node:fs";
import { z } from "zod";
const env = process.env;
const issues = [];
function check(ok, message) {
  if (!ok) issues.push(message);
}
for (const path of [
  "dist/server/src/server.js",
  "portal/index.html",
  "portal/desk.css",
  "portal/desk.js",
  "portal/operations.js",
  "portal/commerce.js",
  "portal/products.js",
  "portal/logo.png",
]) {
  check(existsSync(path), "Missing " + path);
}
check(env.NODE_ENV === "production", "Set NODE_ENV to production");
check(
  /^mongodb(\+srv)?:\/\/[^/]+\/[\w-]+(\?|$)/.test(env.MONGODB_URI || ""),
  "Set MONGODB_URI including a database name",
);
check(
  (env.CLIENT_URL || "").split(",").every((value) => {
    try {
      const u = new URL(value);
      return (
        u.protocol === "https:" &&
        u.origin === value &&
        !["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)
      );
    } catch {
      return false;
    }
  }),
  "Set CLIENT_URL to comma-separated HTTPS origins",
);
let users;
try {
  users = z
    .array(
      z.object({
        name: z.string().regex(/^[\w.-]{2,40}$/),
        role: z.enum(["owner", "sales", "engineer"]),
        password: z
          .string()
          .min(16)
          .max(128)
          .refine((s) => !s.startsWith("DemoOnly!")),
        email: z.email().optional(),
      }),
    )
    .parse(JSON.parse(env.PORTAL_USERS || "[]"));
  check(
    users.some((u) => u.role === "owner"),
    "Configure an owner",
  );
  check(
    new Set(users.map((u) => u.name.toLowerCase())).size === users.length,
    "Use unique staff names",
  );
} catch {
  issues.push("Check PORTAL_USERS format, credentials and roles");
}
const on = (k) => env[k] === "true";
if (on("STAFF_REMINDERS") || on("OWNER_DAILY_REPORT")) {
  check(
    on("EMAIL_ENABLED"),
    "Turn on email before scheduling reports or reminders",
  );
  check(
    users?.some((u) => u.role === "owner" && u.email),
    "Supply an owner email address",
  );
}
if (on("STAFF_ADVANCE_REMINDERS"))
  check(on("STAFF_REMINDERS"), "Advance reminders require staff reminders");
if (on("EMAIL_ENABLED"))
  for (const k of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"])
    check(env[k], "Missing " + k);
if (on("WA_ENABLED"))
  for (const k of [
    "WA_ACCESS_TOKEN",
    "WA_PHONE_ID",
    "WA_VERSION",
    "WA_QUOTE_TEMPLATE",
    "WA_LANGUAGE",
  ])
    check(env[k], "Missing " + k);
if (issues.length) {
  console.error(issues.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    "Server files and required settings present. Connections and delivery still require testing.",
  );
