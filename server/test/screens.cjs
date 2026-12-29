const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const { PORTAL_TEST_PORT, PORTAL_TEST_PASSWORD, PORTAL_TEST_OWNER } =
    process.env;
  assert(
    PORTAL_TEST_PASSWORD && PORTAL_TEST_OWNER && /^\d+$/.test(PORTAL_TEST_PORT),
    "Supply local test port and owner credentials",
  );
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.goto("http://127.0.0.1:" + PORTAL_TEST_PORT + "/admin/");
    await p.fill("#login [name=name]", PORTAL_TEST_OWNER);
    await p.fill("#login [name=password]", PORTAL_TEST_PASSWORD);
    await click("Sign in");
    await p.waitForSelector("#search");
    async function check(label) {
      const overflow = await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog[open]"),
        ].map((e) => e.scrollWidth - e.clientWidth),
      );
      assert(
        overflow.every((n) => n <= 1),
        label + " overflow " + overflow,
      );
    }
    for (const width of [320, 390, 768, 1280]) {
      await p.setViewportSize({ width, height: 800 });
      await check("desk " + width);
      for (const label of ["+ Add lead", "Inventory", "Orders"]) {
        await click(label);
        await p.waitForSelector("dialog[open]");
        await check(label + " " + width);
        await click("Close");
      }
      if (width <= 1100) {
        await click("Menu");
        await p.keyboard.press("Escape");
        assert.equal(await p.locator("#portalNav").isVisible(), false);
      }
      for (const [action, selector] of Object.entries({
        dashboard: "#alerts",
        catalogue: "#findProduct",
        service: "#assetSearch",
        staff: "#people",
        reports: "#reportTitle",
        refresh: "#search",
      })) {
        if (width <= 1100) await click("Menu");
        await p.click("#portalNav [data-action=" + action + "]");
        await p.waitForSelector(selector);
        await check(action + " " + width);
        assert.equal(
          await p
            .locator("#portalNav [aria-current]")
            .getAttribute("data-action"),
          action,
        );
        if (action === "catalogue") {
          await click("+ Add product");
          await p.waitForSelector("#product");
          await check("product " + width);
          await click("Close");
        }
      }
      console.log("Owner screens passed at", width);
    }
    await click("Sign out");
    await p.waitForSelector("#login");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
