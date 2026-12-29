const balance = (q) =>
  Math.round(Number(q.total.replaceAll(",", "")) * 100) - (q.paid || 0);
const rupees = (n) =>
  (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const payable = (q) => q.purchase && q.purchase.stage !== "Cancelled";
const duePayment = (q) =>
  payable(q) && balance(q) > 0 && q.dueDate && q.dueDate <= indiaDay();
function payments() {
  const orders = data.quotes
    .filter(payable)
    .sort((a, b) => (a.dueDate || "z").localeCompare(b.dueDate || "z"));
  open(
    "Payments",
    "<p>Outstanding · " +
      rupees(orders.reduce((sum, q) => sum + balance(q), 0)) +
      '</p><div id="accounts"></div>',
  );
  if (!orders.length) $("#accounts").textContent = "No active orders yet.";
  for (const q of orders) {
    const row = document.createElement("section");
    row.className = "box";
    row.innerHTML = `<strong>${esc(lead(q.lead).name)} · ${q.purchase.number}</strong><p>Received ${rupees(q.paid || 0)} · Balance ${rupees(balance(q))}</p><b class="${duePayment(q) ? "late" : ""}">${balance(q) ? (q.dueDate ? "Due " + esc(q.dueDate) : "No due date") : "Paid in full"}</b>`;
    row.innerHTML += btn("Pro forma invoice", "billing", q.number + "/invoice");
    if (data.owner) row.innerHTML += btn("GST draft", "gst", q.number);
    for (const r of q.receipts || [])
      row.innerHTML += `<small>${date(r.at)} · ${esc(r.reference)} · ${rupees(r.amount)} · ${esc(r.user)}</small>${btn("View receipt", "billing", q.number + "/" + r._id)}`;
    const save = async (body) => {
      await api("quotes/" + q.number + "/payment", body);
      await refresh();
      payments();
    };
    if (balance(q) && data.owner) {
      const controls = document.createElement("div");
      controls.className = "actions";
      controls.append(
        action("Set due date", () =>
          editorForm(
            "Payment due",
            field("Date", "dueDate", q.dueDate, "type=date required"),
            save,
          ),
        ),
        action(
          "Record receipt",
          () =>
            editorForm(
              "Balance " + rupees(balance(q)),
              field(
                "Received (₹)",
                "amount",
                "",
                "required type=number min=0.01 step=0.01 max=" +
                  balance(q) / 100,
              ) +
                field(
                  "Unique receipt reference",
                  "reference",
                  "",
                  "required maxlength=80",
                ),
              async (v) => {
                if (
                  confirm(
                    "Record " +
                      rupees(Math.round(Number(v.amount) * 100)) +
                      " for " +
                      q.purchase.number +
                      "? Receipts cannot be edited.",
                  )
                )
                  await save({
                    ...v,
                    amount: Math.round(Number(v.amount) * 100),
                  });
              },
            ),
          "green",
        ),
      );
      row.append(controls);
    }
    $("#accounts").append(row);
  }
}
async function stockDesk() {
  const rows = await api("stock");
  open(
    "Inventory",
    '<div id="stockHead"></div><p>Record each receipt and issue manually. Orders do not change quantities.</p><div id="stockRows"></div>',
  );
  if (data.owner)
    $("#stockHead").append(
      action(
        "+ Add stock item",
        () =>
          editorForm(
            "New stock item",
            field(
              "SKU",
              "sku",
              "",
              "required maxlength=40 pattern=[A-Za-z0-9_\\-]+",
            ) +
              field("Item name", "name", "", "required maxlength=90") +
              field(
                "Low stock at",
                "minimum",
                0,
                "required type=number min=0 max=1000000",
              ),
            async (v) => {
              await api("stock", { ...v, minimum: Number(v.minimum) });
              await stockDesk();
            },
          ),
        "primary",
      ),
    );
  if (!rows.length) $("#stockRows").textContent = "No stock items yet.";
  for (const r of rows) {
    const el = document.createElement("section");
    el.className = "box";
    el.innerHTML = `<strong>${esc(r.sku)} · ${esc(r.name)}</strong><p class="${r.quantity <= r.minimum ? "late" : ""}">${r.quantity} on hand · ${r.quantity <= r.minimum ? "Low stock" : "In stock"} · Minimum ${r.minimum}</p><details><summary>Movement history</summary>${r.movements
      .slice()
      .reverse()
      .map(
        (m) =>
          `<p>${m.delta > 0 ? "+" : ""}${m.delta} · ${esc(m.note)}<small>${date(m.at)} · ${esc(m.user)}</small></p>`,
      )
      .join("")}</details>`;
    if (data.owner)
      for (const sign of [1, -1]) {
        if (sign < 0 && !r.quantity) continue;
        const label = sign > 0 ? "Receive" : "Issue";
        el.append(
          action(label, () =>
            editorForm(
              label + " · " + r.sku,
              field(
                "Quantity",
                "quantity",
                1,
                "required type=number min=1 max=" +
                  (sign > 0 ? 1000000 : Math.min(r.quantity, 1000000)),
              ) +
                field(
                  "Order number or reason",
                  "note",
                  "",
                  "required maxlength=120",
                ),
              async (v) => {
                await api("stock/" + r._id, {
                  delta: sign * Number(v.quantity),
                  note: v.note,
                  version: r.__v,
                });
                await stockDesk();
              },
            ),
          ),
        );
      }
    $("#stockRows").append(el);
  }
}

function billingPreview(number, key) {
  const url = "/admin/api/quotes/" + number + "/documents/" + key;
  const title = key === "invoice" ? "Pro forma invoice" : "Payment receipt";
  open(
    title,
    `<div class="actions">${btn("Back to payments", "payments")}<a href="${url}" download>Download PDF</a></div><iframe title="${title}" src="${url}"></iframe>`,
  );
}
function customerTimeline(id) {
  const person = lead(id);
  const matches = data.leads.filter((l) => l.phone === person.phone);
  const entries = [];
  for (const l of matches) {
    const add = (at, label, text) =>
      entries.push({ at, label, text, lead: l._id });
    add(l.createdAt, "Enquiry", l.name + " · " + l.interest);
    for (const h of l.history || []) add(h.at, "Follow-up · " + h.user, h.note);
    for (const f of l.feedback || [])
      add(f.at, "Feedback · " + f.channel, f.comment);
    for (const q of data.quotes.filter((q) => q.lead === l._id)) {
      add(q.createdAt, "Quotation", q.number + " · ₹" + q.total);
      for (const event of q.purchase?.events || [])
        add(
          event.at,
          "Order " + q.purchase.number,
          event.stage + " · " + event.note,
        );
      for (const r of q.receipts || [])
        add(
          r.at,
          "Payment · " + q.purchase.number,
          rupees(r.amount) + " · " + r.reference,
        );
    }
  }
  open(
    "Customer history",
    `<p>${matches.length} visible enquiries sharing ${esc(person.phone)}. Check names for shared numbers.</p>${entries
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .map(
        (e) =>
          `<div class="row"><div><small>${date(e.at)} · ${esc(lead(e.lead).name)}</small><strong>${esc(e.label)}</strong><p>${esc(e.text)}</p></div>${btn("Open lead", "lead", e.lead, "push")}</div><hr>`,
      )
      .join("")}`,
  );
}
function monthlyPerformance(orders) {
  const today = indiaDay();
  const months = Array.from({ length: 6 }, (_, i) =>
    new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 6 + i, 1))
      .toISOString()
      .slice(0, 7),
  );
  const period = (at) =>
    new Date(at)
      .toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" })
      .slice(0, 7);
  const totals = months.map((month) => {
    const booked = orders
      .filter((q) => period(q.purchase.events[0].at) === month)
      .reduce((s, q) => s + balance(q) + (q.paid || 0), 0);
    const received = orders
      .flatMap((q) => q.receipts || [])
      .filter((r) => period(r.at) === month)
      .reduce((s, r) => s + r.amount, 0);
    return { month, booked, received };
  });
  const max = Math.max(1, ...totals.flatMap((t) => [t.booked, t.received]));
  return `<section class="box"><h2>Monthly orders and payments</h2><p>Last six months · India time · Current month to date</p>${totals
    .map(
      (t) =>
        `<div class="monthBars"><strong>${new Date(t.month + "-01T00:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}</strong><div>${[
          ["Booked", t.booked],
          ["Received", t.received],
        ]
          .map(
            ([label, n]) =>
              `<label>${label}<meter aria-label="${label} ${t.month}" max="${max}" value="${n}"></meter><span>${rupees(n)}</span></label>`,
          )
          .join("")}</div></div>`,
    )
    .join("")}</section>`;
}

function gstForm(q) {
  const b = q.gstDraft || {};
  editorForm(
    "GST draft · " + q.purchase.number,
    '<p class="full">Domestic supply only · One GST rate · No reverse charge. Verify tax, names and addresses with accounts.</p>' +
      field(
        "Billing name",
        "buyer",
        b.buyer || lead(q.lead).name,
        "required maxlength=90",
      ) +
      field("GSTIN (blank if unregistered)", "gstin", b.gstin, "maxlength=15") +
      field(
        "Billing address",
        "address",
        b.address,
        "required maxlength=180 minlength=5",
      ) +
      field(
        "Delivery address",
        "delivery",
        b.delivery,
        "required maxlength=180 minlength=5",
      ) +
      field(
        "Place of supply · code and state",
        "state",
        b.state,
        'required placeholder="09 Uttar Pradesh"',
      ) +
      "<p>Order GST rate · " +
      q.details.tax +
      "%</p>" +
      q.details.lines
        .map(
          (l, i) =>
            field(
              esc(l.name) + " · HSN/SAC",
              "code" + i,
              b.codes?.[i].code,
              "required pattern=[0-9]{4}([0-9]{2}){0,2}",
            ) +
            field(
              "Unit code",
              "unit" + i,
              b.codes?.[i].unit,
              'required placeholder="NOS" maxlength=3',
            ),
        )
        .join(""),
    async (values) => {
      const path = "quotes/" + q.number + "/gst";
      await api(path, {
        ...values,
        codes: q.details.lines.map((_, i) => ({
          code: values["code" + i],
          unit: values["unit" + i],
        })),
      });
      await refresh();
      const url = "/admin/api/" + path;
      open(
        "GST draft for review",
        `<div class="actions">${btn("Edit draft", "gst", q.number)}<a href="${url}" download>Download draft</a></div><iframe title="GST draft" src="${url}"></iframe>`,
      );
    },
    "Save & preview draft",
  );
}
async function financeDesk() {
  const s = await api("finance");
  open(
    "Expenses & profit",
    `<div class="stats">${[
      ["Pre-tax orders", s.sales],
      ["Expenses", s.costs],
      ["Estimated profit", s.profit],
    ]
      .map(([label, n]) => `<div class="box">${label}<b>${rupees(n)}</b></div>`)
      .join(
        "",
      )}</div><p>All time · Active orders less recorded costs. Include equipment purchases and overheads. Missing expenses inflate profit.</p><div id="addCost"></div>${s.rows.map((r) => `<p><strong>${esc(r.category)} · ${rupees(r.amount)}</strong> · ${esc(r.note)}<small>${esc(r.date)} · ${esc(r.reference)} · ${esc(r.order || "General")} · ${esc(r.user)}</small></p>`).join("") || "<p>No expenses recorded yet.</p>"}`,
  );
  $("#addCost").append(
    action(
      "+ Add expense",
      () =>
        editorForm(
          "Record expense",
          select("Category", "category", [
            "Equipment",
            "Transport",
            "Labour",
            "Overhead",
            "Other",
          ]) +
            select("Order", "order", [
              "General",
              ...data.quotes.filter(payable).map((q) => q.purchase.number),
            ]) +
            field(
              "Date",
              "date",
              indiaDay(),
              "type=date required max=" + indiaDay(),
            ) +
            field(
              "Cost excluding recoverable GST (₹)",
              "amount",
              "",
              "type=number required min=0.01 step=0.01 max=999999999.99",
            ) +
            field(
              "Unique reference",
              "reference",
              "",
              "required maxlength=60",
            ) +
            field("Description", "note", "", "required maxlength=150"),
          async (v) => {
            if (
              !confirm(
                "Save permanent expense of " +
                  rupees(Math.round(v.amount * 100)) +
                  "?",
              )
            )
              return;
            await api("finance", {
              ...v,
              amount: Math.round(v.amount * 100),
              order: v.order === "General" ? "" : v.order,
            });
            await financeDesk();
          },
        ),
      "primary",
    ),
  );
}
