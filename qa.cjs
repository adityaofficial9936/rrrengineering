const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    channel: process.env.CHROME_PATH ? undefined : "chrome",
    executablePath: process.env.CHROME_PATH,
  });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(4000);
    page.on("pageerror", (err) => console.log(err.message.slice(0, 180)));
    const root = process.env.TEST_URL || "http://127.0.0.1:3077";
    const sitemap = await (
      await page.request.get(root + "/sitemap.xml")
    ).text();
    const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
      (m) => new URL(m[1]).pathname,
    );
    console.log("routes", urls.length);
    for (const url of urls) {
      const r = await page.request.get(root + url);
      if (!r.ok()) throw Error(url + " " + r.status());
    }
    for (const url of [
      "/",
      "/products",
      "/products/kirloskar-62-5-kva-diesel-generator",
      "/services",
      "/services/transportation",
      "/about",
      "/work",
      "/industries",
      "/contact",
      "/missing",
    ]) {
      await page.goto(root + url, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(300);
      for (const width of [1440, 1024, 768, 390, 360]) {
        await page.setViewportSize({ width, height: 940 });
        await page.waitForTimeout(110);
        if (
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          )
        )
          throw Error("Overflow " + url + " " + width);
        if (url === "/" && [390, 1440, 1024].includes(width))
          await page.screenshot({ path: "/tmp/pt" + width + ".png" });
      }
      if (url === "/") {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page
          .locator("nav")
          .getByText("Products", { exact: true })
          .hover();
        await page.locator("nav .sub").waitFor();
        await page.setViewportSize({ width: 390, height: 900 });
        await page.getByLabel("Open menu").click();
        await page.locator("dialog summary").first().click();
        await page.keyboard.press("Escape");
      }
      if (url === "/products") {
        await page.fill('input[placeholder="Search products"]', "62.5");
        await page.waitForTimeout(350);
        console.log("hits", await page.locator("article").count());
        await page.getByText("Enquire", { exact: true }).first().click();
        await page.keyboard.press("Escape");
      }
      if (url === "/work") {
        await page.locator("main button.card").first().click();
        await page.locator("dialog").waitFor();
        await page.keyboard.press("Escape");
      }
      if (
        url === "/contact" &&
        process.env.TEST_LOCAL_FORM === "1" &&
        root === "http://127.0.0.1:3077"
      ) {
        for (const [name, v] of Object.entries({
          name: "QA Test",
          phone: "9000000000",
          city: "Noida",
          interest: "Testing only",
        }))
          await page.fill("[name=" + name + "]", v);
        await page.getByText("Review enquiry").click();
        await page.getByText("Submit enquiry").click();
        await page.waitForTimeout(800);
        await page
          .getByText("Your enquiry has been received.", { exact: false })
          .waitFor();
        console.log("Enquiry saved");
      }
    }
    await page.evaluate(() => {
      sessionStorage.clear();
      sessionStorage.entered = String(Date.now() - 60001);
    });
    await page.goto(root);
    await page.getByText("Maybe later").click();
    console.log(
      "popup",
      await page.evaluate(() => [sessionStorage.shown, localStorage.dismissed]),
    );
  } finally {
    await browser.close();
  }
})();
