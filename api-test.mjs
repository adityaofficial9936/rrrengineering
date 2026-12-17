import assert from "node:assert/strict";
const root = "http://127.0.0.1:5051/api/v1/";
async function read(route) {
  const response = await fetch(root + route);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert(body.success);
  return body.data;
}
for (const path of [
  "health",
  "settings",
  "projects",
  "categories",
  "testimonials",
  "services",
  "services/transportation",
])
  assert(await read(path));
const filtered = await read(
  "products?q=Kirloskar&brand=Kirloskar&minKva=60&maxKva=63&limit=1",
);
assert.equal(filtered[0].capacityKVA, 62.5);
assert((await read("products/" + filtered[0].slug)).related.length);
for (const body of [
  { phone: "123" },
  { phone: "9000000000", website: "spam" },
]) {
  const response = await fetch(root + "enquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "QA Test",
      interest: "Testing only",
      city: "Noida",
      ...body,
    }),
  });
  assert.equal(response.status, 400);
}
console.log("API checks passed");
