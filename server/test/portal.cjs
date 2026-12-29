// Run from server/ after building. Requires a disposable loopback MongoDB.
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const mail = require("nodemailer");
const sent = [];
mail.createTransport = () => ({
  sendMail: async (m) => {
    sent.push(m);
    return { accepted: [m.to.address] };
  },
});
const password = randomBytes(24).toString("hex");
const base = "http://127.0.0.1:5139";
Object.assign(process.env, {
  NODE_ENV: "test",
  WA_ENABLED: "true",
  WA_VERSION: "v23.0",
  WA_PHONE_ID: "123",
  WA_QUOTE_TEMPLATE: "test_quote",
  WA_LANGUAGE: "en",
  WA_ACCESS_TOKEN: "mock",
  STAFF_REMINDERS: "false",
  PORT: "5139",
  HOST: "127.0.0.1",
  MONGODB_URI: "mongodb://127.0.0.1:27189/portal_test_" + Date.now(),
  EMAIL_ENABLED: "true",
  SMTP_USER: "team@example.invalid",
  SMTP_PASS: "test",
  SMTP_HOST: "example.invalid",
  NOTIFY_EMAIL: "owner@example.invalid",
  PORTAL_USERS: JSON.stringify(
    ["owner", "sales", "other"].map((name) => ({
      name,
      role: name === "owner" ? "owner" : "sales",
      email: name === "owner" ? "owner@example.invalid" : undefined,
      password,
    })),
  ),
});
const realFetch = global.fetch;
const requests = [];
global.fetch = async (url, options) => {
  if (String(url).startsWith(base + "/")) return realFetch(url, options);
  if (!String(url).startsWith("https://graph.facebook.com/v23.0/123/"))
    throw Error("Unexpected request");
  requests.push(options.body);
  return Response.json(
    String(url).endsWith("/media")
      ? { id: "sample" }
      : { messages: [{ id: "test" }] },
  );
};
require("../dist/server/src/server.js");
async function run() {
  const api = (route, cookie = "", body, method = body ? "POST" : "GET") =>
    fetch(base + "/admin/api/" + route, {
      method,
      headers: { cookie, "X-Portal": "1", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(base + "/api/v1/health");
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  const login = async (name) => {
    const response = await api("login", "", { name, password });
    const cookie = response.headers.get("set-cookie");
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Strict/i);
    assert.match(cookie, /Path=\/admin/i);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.match(response.headers.get("x-robots-tag"), /noindex/);
    return cookie.split(";")[0];
  };
  const owner = await login("owner"),
    sales = await login("sales"),
    other = await login("other");
  assert.equal((await api("desk")).status, 401);
  for (const source of ["same-site", "cross-site"]) {
    assert.equal(
      (
        await fetch(base + "/admin/api/desk", {
          headers: { cookie: owner, "Sec-Fetch-Site": source },
        })
      ).status,
      403,
    );
  }
  assert.equal(
    (
      await fetch(base + "/admin/api/logout", {
        method: "POST",
        headers: { cookie: owner },
      })
    ).status,
    403,
  );
  const lead = {
    name: "Demo Buyer",
    city: "Noida",
    interest: "Generator",
    email: "buyer@example.invalid",
    phone: "9000000000",
    website: "",
  };
  assert.equal(
    (
      await fetch(base + "/api/v1/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead),
      })
    ).status,
    201,
  );
  const desk = async (c) => (await api("desk", c)).json();
  const id = (await desk(owner)).leads[0]._id;
  assert.equal(sent.length, 2);
  assert.equal(sent[1].to.address, lead.email);
  const changes = {
    stage: "Contacted",
    assigned: "sales",
    email: lead.email,
    note: "Survey",
    next: new Date().toISOString(),
  };
  assert.equal((await api("leads/" + id, sales, changes, "PATCH")).status, 404);
  assert.equal((await api("leads/" + id, owner, changes, "PATCH")).status, 200);
  assert.equal((await desk(sales)).leads[0].history.length, 1);
  const q = await api("leads/" + id + "/quotes", sales, {
    reference: "123",
    tax: 18,
    terms: "Valid seven days",
    lines: [{ name: "Generator", qty: 2, price: 100.25 }],
  });
  assert.equal(q.status, 200);
  const route = "quotes/" + (await q.json()).number;
  assert.equal((await api(route + "/pdf", other)).status, 404);
  const pdf = Buffer.from(
    await (await api(route + "/pdf", owner)).arrayBuffer(),
  );
  assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
  assert.equal((await desk(owner)).quotes[0].total, "236.59");
  const approve = (c) => api(route + "/review", c, { review: "Approved" });
  assert.equal((await api(route + "/send", sales, {})).status, 403);
  assert.equal((await approve(sales)).status, 403);
  assert.equal((await approve(owner)).status, 200);
  assert.equal((await approve(owner)).status, 409);
  const whatsapp = (consent) =>
    api(route + "/whatsapp", sales, { phone: lead.phone, consent });
  assert.equal((await whatsapp(false)).status, 400);
  assert.equal((await whatsapp(true)).status, 200);
  assert.equal((await whatsapp(true)).status, 409);
  assert.equal(requests.length, 2);
  assert(pdf.equals(Buffer.from(await requests[0].get("file").arrayBuffer())));
  assert.equal(JSON.parse(requests[1]).to, "91" + lead.phone);
  await api(
    "leads/" + id,
    owner,
    { ...changes, email: "new@example.invalid" },
    "PATCH",
  );
  assert.equal((await api(route + "/send", sales, {})).status, 412);
  await api("leads/" + id, owner, changes, "PATCH");
  assert.equal((await api(route + "/send", sales, {})).status, 200);
  assert.equal((await api(route + "/send", sales, {})).status, 409);
  assert.equal(sent.length, 3);
  assert(pdf.equals(sent[2].attachments[0].content));
  assert.equal((await (await api("due", sales)).json()).length, 1);
  const { notifyDue } = require("../dist/server/src/routes/admin/reminders.js");
  process.env.STAFF_REMINDERS = "true";
  const notify = () =>
    notifyDue([{ name: "sales", role: "sales", email: "rep@example.invalid" }]);
  await Promise.all([notify(), notify()]);
  assert.equal(sent.length, 4);
  assert.equal(sent[3].to.address, "rep@example.invalid");
  const feedback = "leads/" + id + "/feedback";
  const reply = { channel: "Phone", comment: "Demo feedback", rating: 2 };
  assert.equal((await api(feedback, other, reply)).status, 404);
  assert.ok(
    (await api(feedback, sales, { ...reply, rating: 6 })).status >= 400,
  );
  assert.equal((await api(feedback, sales, reply)).status, 200);
  assert.equal((await desk(owner)).leads[0].feedback[0].rating, 2);
  process.env.STAFF_ADVANCE_REMINDERS = "true";
  await api(
    "leads/" + id,
    sales,
    { ...changes, next: new Date(Date.now() + 1800000).toISOString() },
    "PATCH",
  );
  await Promise.all([notify(), notify()]);
  assert.equal(sent.length, 5);
  assert.match(sent[4].subject, /within an hour/);
  const change = (stage, c = sales) =>
    api(route + "/order", c, { stage, note: "test order" });
  assert.equal((await change("Confirmed", other)).status, 404);
  assert.equal((await change("Confirmed")).status, 200);
  await notify();
  assert.equal(sent.length, 5);
  assert.equal((await change("Confirmed")).status, 409);
  assert.equal((await change("Cancelled")).status, 403);
  assert.equal((await change("Completed")).status, 409);
  for (const step of ["Dispatched", "Delivered", "Completed"])
    assert.equal((await change(step)).status, 200);
  assert.equal((await desk(owner)).quotes[0].purchase.events.length, 4);
  const template = { name: "Generator supply" };
  assert.equal((await api(route + "/template", sales, template)).status, 403);
  assert.equal((await api(route + "/template", owner, template)).status, 200);
  assert.equal((await api(route + "/template", owner, template)).status, 409);
  const preset = (await desk(sales)).templates[0].details;
  assert.equal(preset.reference, "");
  assert.equal(preset.lines[0].price, 100.25);
  const pay = (v, c = owner) => api(route + "/payment", c, v);
  assert.equal((await pay({ dueDate: "2026-12-01" }, sales)).status, 403);
  assert.equal((await pay({ dueDate: "2026-12-01" })).status, 200);
  const receipt = { amount: 15000, reference: "DEMO1" };
  assert.equal((await pay(receipt)).status, 200);
  assert.equal((await pay({ ...receipt, amount: 1 })).status, 409);
  assert.equal((await pay({ ...receipt, reference: "DEMO2" })).status, 409);
  const outcomes = await Promise.all(
    ["A", "B"].map((reference) => pay({ reference, amount: 8659 })),
  );
  assert.deepEqual(outcomes.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await desk(owner)).quotes[0].paid, 23659);
  const docs = route + "/documents/";
  const receiptId = (await desk(owner)).quotes[0].receipts[0]._id;
  for (const key of ["invoice", receiptId]) {
    assert.equal((await api(docs + key, other)).status, 404);
    const result = await api(docs + key, sales);
    assert.equal(result.status, 200);
    assert.equal(
      Buffer.from(await result.arrayBuffer())
        .subarray(0, 4)
        .toString(),
      "%PDF",
    );
  }
  assert.equal((await api(docs + "missing", owner)).status, 404);
  const gst = {
    buyer: "Demo buyer",
    gstin: "",
    state: "09 Uttar Pradesh",
    address: "Noida billing",
    delivery: "Noida delivery",
    codes: [{ code: "8502", unit: "NOS" }],
  };
  assert.equal((await api(route + "/gst", sales, gst)).status, 403);
  assert.equal(
    (await api(route + "/gst", owner, { ...gst, codes: [] })).status,
    400,
  );
  for (const state of ["09 Uttar Pradesh", "07 Delhi"]) {
    assert.equal(
      (await api(route + "/gst", owner, { ...gst, state })).status,
      200,
    );
    const pdf = await api(route + "/gst", owner);
    assert.equal(
      Buffer.from(await pdf.arrayBuffer())
        .subarray(0, 4)
        .toString(),
      "%PDF",
    );
  }
  assert.equal((await api(route + "/gst", sales)).status, 403);
  assert.equal((await desk(sales)).quotes[0].gstDraft, undefined);
  const cost = {
    reference: "demo",
    date: "2024-01-01",
    category: "Transport",
    note: "Delivery",
    order: (await desk(owner)).quotes[0].purchase.number,
    amount: 5000,
  };
  assert.equal((await api("finance", sales, cost)).status, 403);
  assert.equal((await api("finance", sales)).status, 403);
  assert.equal((await api("finance", owner, cost)).status, 200);
  assert.equal((await api("finance", owner, cost)).status, 409);
  const totals = await (await api("finance", owner)).json();
  assert.equal(totals.profit, 15050);
  const { dailyReport } = require("../dist/server/src/routes/admin/finance.js");
  const before = sent.length;
  process.env.OWNER_DAILY_REPORT = "true";
  await dailyReport(new Date("2026-12-01T10:00:00Z"));
  assert.equal(sent.length, before);
  for (let i = 0; i < 2; i++)
    await dailyReport(new Date("2026-12-01T13:00:00Z"));
  assert.equal(sent.length, before + 1);
  process.env.OWNER_DAILY_REPORT = "false";
  const sku = { sku: "DG-15", name: "Generator", minimum: 2 };
  assert.equal((await api("stock", sales, sku)).status, 403);
  assert.equal((await api("stock", owner, sku)).status, 200);
  const stockId = "stock/" + (await (await api("stock", sales)).json())[0]._id;
  const move = (delta, version) =>
    api(stockId, owner, { delta, version, note: "Demo" });
  assert.equal((await move(3, 0)).status, 200);
  assert.equal((await move(-4, 1)).status, 409);
  assert.equal((await move(-1, 0)).status, 409);
  assert.equal((await move(-2, 1)).status, 200);
  assert.equal((await (await api("stock", owner)).json())[0].quantity, 1);
  const member = { name: "field1", role: "engineer", email: "", password };
  assert.equal((await api("team", sales, member)).status, 403);
  assert.equal((await api("team", owner, member)).status, 200);
  assert.equal(
    (await api("team", owner, { ...member, name: "field2" })).status,
    200,
  );
  const engineer = await login("field1"),
    second = await login("field2");
  assert.equal((await desk(engineer)).leads, undefined);
  assert.equal((await api(route + "/pdf", engineer)).status, 403);
  assert.equal((await api("service", sales)).status, 403);
  const equipment = {
    order: (await desk(owner)).quotes[0].purchase.number,
    site: "Sector 45",
    equipment: "125 kVA",
    serial: "DG-001",
    scheduled: "2026-12-30",
    engineer: "field1",
  };
  const created = await api("service", owner, equipment);
  assert.equal(created.status, 200);
  let asset = await created.json();
  assert.equal((await api("service", owner, equipment)).status, 409);
  assert.equal((await (await api("service", second)).json()).assets.length, 0);
  const update = (who, fields) =>
    api(
      "service/" + asset._id,
      who,
      { version: asset.__v, ...fields },
      "PATCH",
    );
  const contract = {
    action: "contract",
    engineer: "field1",
    start: "2026-12-30",
    expiry: "2027-12-30",
    warranty: "2027-01-30",
  };
  assert.equal((await update(engineer, contract)).status, 403);
  assert.equal(
    (await update(owner, { ...contract, expiry: "2026-01-01" })).status,
    400,
  );
  asset = await (await update(owner, contract)).json();
  const visit = { job: asset.jobs[0]._id, details: "Visit notes" };
  assert.equal(
    (await update(second, { ...visit, action: "start" })).status,
    404,
  );
  assert.equal(
    (await update(engineer, { ...visit, action: "finish" })).status,
    409,
  );
  for (const fields of [
    { ...visit, action: "start" },
    { ...visit, action: "finish" },
    {
      action: "schedule",
      kind: "Maintenance",
      scheduled: "2027-01-30",
      details: "Check equipment",
    },
  ]) {
    const response = await update(engineer, fields);
    assert.equal(response.status, 200);
    asset = await response.json();
  }
  assert.ok(asset.installed);
  assert.equal(asset.jobs.length, 2);
  assert.equal(
    (await update(owner, { ...contract, engineer: "field2" })).status,
    200,
  );
  assert.equal(
    (await (await api("service", engineer)).json()).assets.length,
    0,
  );
  assert.equal(
    (await api("team", owner, { name: "field1", enabled: false }, "PATCH"))
      .status,
    200,
  );
  assert.equal((await api("service", engineer)).status, 401);
  assert.equal((await (await api("due", sales)).json()).length, 0);
  assert.equal((await api("catalogue", sales)).status, 403);
  const upload = (name, type, body) =>
    fetch(base + "/admin/api/catalogue/" + name, {
      method: "POST",
      headers: { cookie: owner, "X-Portal": "1", "Content-Type": type },
      body,
    });
  const brochure = (
    await (await upload("upload", "application/pdf", pdf)).json()
  ).path;
  const media = () => fetch(base + "/api/v1" + brochure);
  assert.equal((await media()).status, 404);
  const csv = require("node:fs").readFileSync("portal/products.csv");
  assert.equal((await upload("import", "text/csv", csv)).status, 200);
  assert.match((await upload("import", "text/csv", csv)).statusText, /OK/);
  const items = (await (await api("catalogue", owner)).json()).items;
  assert.equal(items.length, 1);
  const p = items[0];
  const live = () => fetch(base + "/api/v1/products/" + p.slug);
  assert.equal((await live()).status, 404);
  const save = (action, doc, item) =>
    api("catalogue/save", owner, {
      action,
      id: p._id,
      version: doc.updatedAt,
      item,
    });
  assert.equal(
    (await save("publish", p, { ...p, brand: "Other" })).status,
    400,
  );
  const published = await (await save("publish", p, { ...p, brochure })).json();
  assert.equal((await live()).status, 200);
  assert.equal((await media()).status, 200);
  const edited = await (
    await save("draft", published, { ...published, name: "Pending review" })
  ).json();
  const visible = (await (await live()).json()).data;
  assert.equal(visible.name, p.name);
  assert.equal(visible.draft, undefined);
  assert.equal((await save("archive", published, p)).status, 409);
  assert.equal((await save("archive", edited, p)).status, 200);
  assert.equal((await live()).status, 404);
  assert.equal((await media()).status, 404);
  assert.equal((await fetch(base + "/readyz")).status, 200);
  assert.equal((await api("activity", sales)).status, 403);
  const log = await (await api("activity", owner)).json();
  assert.ok(
    log.some(
      (row) =>
        row.operation === "Order status" &&
        row.actor === "sales" &&
        row.status === 200,
    ),
  );
  assert.ok(!JSON.stringify(log).includes(password));
  assert.ok(!JSON.stringify(log).includes(lead.phone));
  await api("logout", sales, {});
  assert.equal((await api("desk", sales)).status, 401);
  console.log("Portal workflow passed with mock mail");
}
run().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
