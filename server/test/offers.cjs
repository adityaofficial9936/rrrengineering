const assert = require("node:assert/strict");
const { order, render } = require("../dist/server/src/routes/admin/quote");
const { formats } = require("../dist/server/src/routes/admin/offer");
(async () => {
  for (const format of formats) {
    const offer = {
      format,
      title: "Sample offer",
      recipient: "Sample customer",
      address: "Demo site",
      date: "2026-10-01",
      signer: "Sales",
      ...(format.endsWith("generator")
        ? { capacity: "100", phase: "Three phase" }
        : {}),
    };
    const input = order.parse({
      offer,
      reference: "",
      tax: 18,
      terms: "Payment on delivery",
      lines: [
        { name: "Equipment", qty: 2, price: 122.25, unit: "Nos" },
        { name: "Labour", qty: 1, price: 123, unit: "Job" },
      ],
    });
    assert(!order.safeParse({ ...input, terms: "" }).success);
    assert(
      !order.safeParse({ ...input, offer: { ...offer, address: "" } }).success,
    );
    const result = render(
      input,
      { name: "Demo", phone: "Sample", city: "Noida" },
      "TEST-01",
    );
    assert.equal(result.total, "433.65");
    const pdf = await result.pdf;
    assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
    assert.equal(
      pdf.toString("latin1").match(/\/Type \/Page\b/g).length,
      format.endsWith("generator") ? 3 : 1,
    );
  }
  console.log("All quotation layouts passed");
})();
