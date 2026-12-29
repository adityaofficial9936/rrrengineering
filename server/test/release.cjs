const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
async function check() {
  const api = new URL(process.env.NEXT_PUBLIC_API_URL);
  assert(
    ["localhost", "127.0.0.1"].includes(api.hostname) ||
      api.protocol === "https:",
  );
  const publicURL = new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.rrrengineeringpvtltd.com",
  );
  const xml = readFileSync(
    resolve(__dirname, "../../client/.next/server/app/sitemap.xml.body"),
    "utf8",
  );
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]),
  );
  assert(urls.length > 0);
  assert(
    urls.every(
      (u) => u.origin === publicURL.origin && !u.pathname.startsWith("/admin"),
    ),
  );
  assert.equal(new Set(urls.map((u) => u.pathname)).size, urls.length);
  const health = await fetch(new URL("/readyz", api), {
    signal: AbortSignal.timeout(6000),
  });
  assert(health.ok && (await health.json()).ready);
  for (const key of ["products", "services"]) {
    const paths = [];
    for (let page = 1; page <= 10000; page++) {
      const r = await fetch(
        api.href.replace(/\/$/, "") + "/" + key + "?limit=100&page=" + page,
        { signal: AbortSignal.timeout(8000) },
      );
      assert(r.ok, key + " API failed");
      const { data, meta } = await r.json();
      paths.push(...data.map((row) => "/" + key + "/" + row.slug));
      if (!meta || paths.length >= meta.total) break;
      assert(data.length, "Pagination stopped early");
    }
    assert(paths.length, key + " is empty");
    assert.deepEqual(
      urls
        .map((u) => u.pathname)
        .filter((s) => s.startsWith("/" + key + "/"))
        .sort(),
      paths.sort(),
    );
    console.log(key, paths.length, "URLs match");
  }
}
check().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
