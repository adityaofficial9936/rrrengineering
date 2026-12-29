const $ = (s) => document.querySelector(s),
  root = $("#root"),
  modal = $("dialog");
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;")
    .replaceAll(">", "&gt;");
const date = (v) =>
  v
    ? new Date(v).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "No reminder";
const local = (v) =>
  v
    ? new Date(Date.parse(v) - new Date(v).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)
    : "";
const field = (label, name, value = "", attributes = "") =>
  `<label>${label}<input name="${name}" value="${esc(value)}" ${attributes}></label>`;
const select = (label, name, items, value) =>
  `<label>${label}<select name="${name}">${items.map((x) => `<option ${x === value ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
const btn = (text, action, id = "", cls = "") =>
  `<button type="button" data-action="${action}" data-id="${id}" class="${cls}">${text}</button>`;
let data,
  filter = "All leads",
  timer;
function notice(msg) {
  const n = $("#notice");
  (modal.open ? modal : document.body).append(n);
  n.textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => (n.textContent = ""), 5000);
}
function portalHeader(title) {
  document.title = title + " | RRR Engineering";
  window.scrollTo(0, 0);
  const pages = [
    ["Sales desk", "refresh"],
    ["Dashboard", "dashboard"],
    ["Products", "catalogue"],
    ["Service & AMC", "service"],
    ["Staff", "staff"],
    ["Reports", "reports"],
  ];
  const current = title === "Owner dashboard" ? "Dashboard" : title;
  const links = data.owner
    ? pages
        .map(
          ([label, key]) =>
            `<button type="button" data-action="${key}" ${label === current ? 'aria-current="page"' : ""}>${label}</button>`,
        )
        .join("")
    : "";
  return `<header><img src="/admin/logo.png" alt="RRR Engineering"><strong>${esc(current)}</strong>${data.owner ? '<button id="menuToggle" type="button" data-action="menu" aria-expanded="false" aria-controls="portalNav">Menu</button><nav id="portalNav" aria-label="Workspace">' + links + "</nav>" : ""}<span class="push account">${esc(data.name)}<small>${data.owner ? "Owner" : data.engineer ? "Engineer" : "Sales"}</small></span>${btn("Sign out", "logout")}</header>`;
}
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    $("#menuToggle")?.getAttribute("aria-expanded") === "true"
  ) {
    $("#menuToggle").setAttribute("aria-expanded", "false");
    $("#menuToggle").focus();
  }
});
function open(title, body) {
  document.body.append($("#notice"));
  modal.innerHTML = `<div class="row dialogTitle"><h2 id="dialogHeading">${esc(title)}</h2>${btn("Close", "close", "", "push")}</div>${body}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $(".dialogTitle button").focus({ preventScroll: true });
}
function login() {
  data = null;
  inventory = undefined;
  document.body.append($("#notice"));
  $("#notice").textContent = "";
  modal.replaceChildren();
  filter = "All leads";
  document.title = "Sign in | RRR Engineering";
  modal.close();
  root.innerHTML = `<main><form class="box login" id="login"><img src="/admin/logo.png" alt="RRR"><div><small>RRR ENGINEERING</small><h1>Sales desk</h1>Sign in to manage your enquiries.</div>${field("Username", "name", "", "required autocomplete=username")}${field("Password", "password", "", "required type=password autocomplete=current-password")}<button class="primary">Sign in</button></form></main>`;
}
async function api(path, body, method = body ? "POST" : "GET") {
  const r = await fetch("/admin/api/" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-Portal": "1" },
    body: JSON.stringify(body),
  });
  if (r.status === 401) {
    login();
    throw Error(
      path === "login"
        ? "Check your username and password."
        : "Please sign in.",
    );
  }
  if (!r.ok && path.startsWith("catalogue"))
    throw Error(
      (await r.json()).error || "Check product fields and generator rating.",
    );
  if (!r.ok)
    throw Error(
      {
        400: "Check the form values and try again.",
        409: "Check for duplicate references, names or SKUs, insufficient stock or a changed balance. Refresh before retrying.",
        412: "The recipient changed. Refresh and revise the quote.",
        429: "Please try later.",
        502: "Delivery could not be confirmed. Check the provider before retrying.",
        503: "Check email settings and recipient.",
      }[r.status] || "Could not complete this action.",
    );
  return r.json();
}
const stages = [
  "New",
  "Contacted",
  "Site visit",
  "Quoted",
  "Negotiation",
  "Won",
  "Lost",
];
const active = (l) => !["Won", "Lost"].includes(l.stage);
const filters = {
  "All leads": () => true,
  "Due today": (l) =>
    active(l) &&
    l.next &&
    local(l.next).slice(0, 10) === local(new Date().toISOString()).slice(0, 10),
  Overdue: (l) => active(l) && Date.parse(l.next) < Date.now(),
  "Next hour": (l) =>
    active(l) &&
    Date.parse(l.next) > Date.now() &&
    Date.parse(l.next) <= Date.now() + 3600000,
  "Low rating": (l) => l.feedback?.at(-1)?.rating <= 2,
  Quoted: (l) => active(l) && data.quotes.some((q) => q.lead === l._id),
};
async function refresh() {
  data = await api("desk");
  if (data.engineer) return serviceDesk();
  root.innerHTML = `${portalHeader("Sales desk")}<main><div class="row"><h1>${data.owner ? "Team enquiries" : "My enquiries"}</h1>${btn("+ Add lead", "add", "", "primary push")}</div><div class="stats leadFilters">${Object.entries(
    filters,
  )
    .map(([name, test]) =>
      btn(
        name + "<b>" + data.leads.filter(test).length + "</b>",
        "filter",
        name,
        filter === name ? "active" : "",
      ),
    )
    .join(
      "",
    )}</div><div id="due" role="status"></div><section class="box leadBox"><nav aria-label="Lead tools"><input id="search" type="search" placeholder="Find customer, phone or product" aria-label="Search leads">${btn("Refresh", "refresh")}${btn("Quotations", "quotes", "", "push")}${btn("Pending review (" + data.quotes.filter((q) => !q.review || q.review === "Pending").length + ")", "pending")}${btn("Orders", "orders")}${btn("Inventory", "inventory")}${btn("Payments · " + data.quotes.filter(duePayment).length + " due", "payments")}</nav><div id="rows"></div></section>${!data.mail ? '<p class="hint">Email is off. You can still preview and download quotations.</p>' : ""}</main>`;
  showDue(data.leads.filter(filters.Overdue));
  $("#search").oninput = list;
  list();
}
function list() {
  const term = $("#search").value.trim().toLowerCase();
  $("#rows").innerHTML =
    data.leads
      .filter(filters[filter])
      .filter((l) =>
        [l.name, l.phone, l.city, l.interest, l.assigned, l.stage]
          .join(" ")
          .toLowerCase()
          .includes(term),
      )
      .sort((a, b) => (a.next || "z").localeCompare(b.next || "z"))
      .map(
        (l) =>
          `<div class="entry"><div><strong>${esc(l.name)}</strong><small>${esc(l.phone)} · ${esc(l.city)}</small></div><div>${esc(l.interest)}<small>${esc(l.assigned || "Unassigned")}</small></div><span class="tag">${esc(l.stage || "New")}</span><div class="${filters.Overdue(l) ? "late" : ""}">${date(l.next)}<small>Next follow-up</small></div>${btn("Open →", "lead", l._id)}</div>`,
      )
      .join("") || "<p>No leads here. Add a lead or choose another filter.</p>";
}
const lead = (id) => data.leads.find((l) => l._id === id);
const wa = (l, msg, label) =>
  `<a href="https://wa.me/91${encodeURIComponent(l.phone)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${label}</a>`;
function quotes(id, pending = false) {
  return (
    data.quotes
      .filter(
        (q) =>
          (!id || q.lead === id) &&
          (!pending || !q.review || q.review === "Pending"),
      )
      .map(
        (q) =>
          `<div class="row"><div>${q.number} · ₹${q.total}<small>${esc(lead(q.lead).name)} · ${date(q.createdAt)} · ${q.review || "Pending"} · ${q.sent ? "Emailed" : "Saved"}</small></div>${btn("Preview", "preview", q.number, "push")}</div><hr>`,
      )
      .join("") || "<p>No quotations yet.</p>"
  );
}
function detail(id) {
  const l = lead(id);
  open(
    l.name,
    `<p>${esc(l.city)} · ${esc(l.phone)} · ${esc(l.interest)}</p><p>${esc(l.requirement)} ${esc(l.message)}</p><div class="actions"><a href="tel:+91${encodeURIComponent(l.phone)}">Call</a>${wa(l, "Hello " + l.name + ", this is RRR Engineering following up about " + l.interest + ". Is this a good time to discuss your requirements?", "WhatsApp")}${wa(l, "Hello " + l.name + ", thank you for choosing RRR Engineering. Could you share your feedback on our service?", "Ask for feedback")}${btn("Customer history", "timeline", id)}</div>
 <form id="update" data-id="${id}"><div class="grid">${select("Stage", "stage", stages, l.stage)}${select("Assigned to", "assigned", data.staff, l.assigned || data.name)}${field("Next follow-up (local time)", "next", local(l.next), "type=datetime-local")}${field("Customer email", "email", l.email, "type=email")}<label class="full">Conversation notes<textarea name="note" maxlength="700"></textarea></label></div><button class="green">Save follow-up</button></form><hr><div class="row"><h2>Customer feedback</h2>${btn("Record feedback", "feedback", id, "push")}</div>
 ${
   [...(l.feedback || [])]
     .reverse()
     .map(
       (f) =>
         `<p><strong>${esc(f.channel)} ${f.rating ? f.rating + "/5" : ""}</strong> · ${esc(f.comment)}<small>Recorded by ${esc(f.user)} · ${date(f.at)}</small></p>`,
     )
     .join("") || "<small>No replies recorded yet.</small>"
 }<hr><div class="row"><h2>Quotations</h2>${btn("+ New quote", "quote", id, "primary push")}</div>${quotes(id)}<h3>History</h3>${[
   ...(l.history || []),
 ]
   .reverse()
   .map(
     (h) =>
       `<p>${esc(h.note)}<small>${esc(h.user)} · ${date(h.at)}</small></p>`,
   )
   .join("")}<small>Received ${date(l.createdAt)}</small>`,
  );
}
function item(line = {}) {
  return `<div class="item">${field("Description *", "product", line.name, "list=products required maxlength=90")}${field("Qty *", "qty", line.qty ?? 1, "type=number min=1 max=999 required")}${field("Unit", "unit", line.unit, "list=units maxlength=12")}${field("Rate (₹) *", "price", line.price, "type=number step=.01 min=.01 max=99999999 required")}<button type="button" aria-label="Remove item" data-action="remove">×</button><small class="lineTotal"></small></div>`;
}
function quoteLines(f) {
  return [...f.querySelectorAll(".item")].map((el) => ({
    name: el.querySelector("[name=product]").value,
    qty: +el.querySelector("[name=qty]").value,
    price: +el.querySelector("[name=price]").value,
    unit: el.querySelector("[name=unit]").value,
  }));
}
function updateQuote() {
  const f = $("#quote");
  if (!f) return;
  const lines = quoteLines(f);
  let base = 0;
  f.querySelectorAll(".item").forEach((el, i) => {
    const amount = Math.round(lines[i].price * 100) * lines[i].qty;
    base += amount;
    el.querySelector(".lineTotal").textContent = rupees(amount);
    el.querySelector("button").disabled = lines.length === 1;
  });
  const tax = Math.round((base * Number(f.elements.tax.value)) / 100);
  $("#quoteTotals").textContent =
    "Basic " +
    rupees(base) +
    "  +  GST " +
    rupees(tax) +
    "  =  " +
    rupees(base + tax);
  f.querySelector("[data-action=item]").disabled = lines.length >= 10;
}
function quote(id, d = {}) {
  const l = lead(id),
    config = data.quotation;
  if (!d.lines) {
    open(
      "New quotation",
      '<p>Choose a starting point. You can edit every item before saving.</p><div class="grid" id="choices"></div>',
    );
    const presets = [
      [l.interest],
      ["63", "100", "125", "160", "200"].map(
        (amp) => amp + " A, 4 pole ATS panel with box",
      ),
      ["Heavy duty AVM pad"],
      [
        "GI chemical earthing",
        "Heavy duty AVM pad",
        "Power cable",
        "Earthing cable",
        "Connection charges with material",
        "Unloading by crane",
      ],
      ["Cummins silent diesel generator set"],
      ["Kirloskar silent diesel generator set"],
    ];
    config.formats.forEach((format, i) =>
      $("#choices").append(
        action(format, () =>
          quote(id, {
            offer: {
              format,
              title: [
                l.interest,
                "ATS panel",
                "AVM pad quotation",
                "Genset installation",
                l.interest,
                l.interest,
              ][i],
            },
            lines: presets[i].map((name, j) => ({
              name: name.slice(0, 90),
              unit: i === 3 ? ["Nos", "Nos", "m", "m", "Job", "Job"][j] : "Nos",
            })),
          }),
        ),
      ),
    );
    if (data.templates.length) {
      $("#choices").insertAdjacentHTML(
        "beforeend",
        '<strong class="full">Saved templates</strong>',
      );
      for (const t of data.templates)
        $("#choices").append(action(t.name, () => quote(id, t.details)));
    }
    return;
  }
  const o = d.offer || {},
    format = o.format || config.formats[0],
    generator = format.endsWith("generator");
  const box = (label, key, fallback = "", attrs = "maxlength=120") =>
    field(label, key, o[key] || fallback, attrs);
  const area = (label, key, max = 600, value = o[key], required = false) =>
    `<label class="full">${label}<textarea name="${key}" maxlength="${max}" ${required ? "required" : ""}>${esc(value)}</textarea></label>`;
  open(
    "Quote for " + l.name,
    `<form id="quote" data-id="${id}">
 <p><b>${esc(format)}</b> · * Required. Leave optional fields blank to omit them.</p>
 <input type="hidden" name="format" value="${esc(format)}">
 <h3>1. Customer & offer</h3><div class="grid">
 ${box("Company or customer *", "recipient", l.name, "required maxlength=100")}
 ${box("Contact person", "contact", "", "maxlength=600")}
 ${box("Address *", "address", l.city, "required maxlength=220")}
 ${box("Quotation date *", "date", indiaDay(), "type=date required")}
 ${field("Reference (auto if blank)", "reference", d.reference, "maxlength=80")}
 ${box("Subject *", "title", l.interest, "required maxlength=150")}</div>
 <small>From the lead · ${esc(l.phone)} · ${esc(l.email || "No email saved")} · Edit on the lead before sending.</small>
 <h3>2. Items & prices</h3><datalist id="products">${data.products.map((p) => '<option value="' + esc(p.name) + '"></option>').join("")}</datalist>
 <datalist id="units">${["Nos", "Set", "Job", "m", "Pair", "Lot"].map((v) => "<option>" + v + "</option>").join("")}</datalist>
 <div id="items">${d.lines.map(item).join("")}</div>
 <div class="row">${btn("+ Add item", "item")}${field("GST (%) *", "tax", d.tax ?? 18, "required type=number min=0 max=100 step=.01")}</div>
 <p class="hint" id="quoteTotals" aria-live="polite"></p>
 ${
   generator
     ? `<h3>3. Generator specifications</h3><small>Use the model data sheet. Only enter confirmed specifications.</small><div class="grid">${Object.entries(
         config.specs,
       )
         .map(([k, label]) => box(label, k))
         .join(
           "",
         )}${area("Cover letter introduction", "intro")}${area("Features and additional specifications", "features", 1800)}</div>`
     : ""
 }
 <h3>${generator ? 4 : 3}. Commercial terms</h3>
 <div class="grid">${area("Payment terms *", "terms", 600, d.terms, true)}
 ${box("Freight (separate note only)", "freight", "", "maxlength=600")}${box("Delivery / dispatch", "delivery", "", "maxlength=600")}</div>
 <small>To include freight in the total, add it as an item.</small>
 <details ${generator || o.scope || Object.keys(config.sections).some((k) => o[k]) ? "open" : ""}><summary>Scope, validity, warranty and other terms</summary>
 <div class="grid">${area("Scope of supply", "scope", 1600)}${Object.entries(
   config.sections,
 )
   .filter(([k]) => !["delivery", "freight"].includes(k))
   .map(([k, v]) => area(v, k))
   .join("")}</div></details>
 <div class="grid">${box("Signed by *", "signer", "Mahendra Sharma", "required maxlength=80")}
 ${config.hasBank ? '<label class="includeBank"><input type="checkbox" name="includeBank" ' + (o.includeBank ? "checked" : "") + "> Include company bank details</label>" : "<small>Bank details are not configured.</small>"}</div>
 <button class="primary">Save & preview PDF</button><small>Saving does not send anything to the customer.</small></form>`,
  );
  $("#quote").oninput = updateQuote;
  updateQuote();
}
function showDue(rows) {
  const target = $("#due");
  if (!target) return;
  target.innerHTML = rows.length
    ? `<div class="row hint"><strong>${rows.length} follow-up(s) due</strong>${btn("View overdue", "due", "", "push")}</div>`
    : "";
}
setInterval(async () => {
  if (!data || !$("#due") || document.hidden) return;
  try {
    const due = await api("due");
    showDue(due);
  } catch (err) {
    notice(err.message);
  }
}, 60000);
function orders() {
  const rows = data.quotes.filter((q) => q.purchase);
  open(
    "Sales orders",
    rows
      .map(
        (q) =>
          `<div class="row"><div><strong>${q.purchase.number} · ₹${q.total}</strong><small>${esc(lead(q.lead).name)} · ${esc(q.purchase.reference)}</small></div><span class="tag">${q.purchase.stage}</span>${btn("Open order", "preview", q.number, "push")}</div><hr>`,
      )
      .join("") ||
      "<p>Confirm a customer's acceptance on an approved quotation to create the first order.</p>",
  );
}
function purchasePanel(q) {
  const po = q.purchase;
  if (!po) return btn("Record customer acceptance", "order", q.number);
  const next = {
    Confirmed: "Dispatched",
    Dispatched: "Delivered",
    Delivered: "Completed",
  }[po.stage];
  return `<hr><strong>${po.number} · ${po.stage}</strong><p>Customer reference · ${esc(po.reference)}</p>${po.events.map((e) => `<p>${e.stage} · ${esc(e.note)}<small>${esc(e.user)} · ${date(e.at)}</small></p>`).join("")}<div class="actions">${next ? btn("Mark " + next, "advance", q.number, "green") : ""}${data.owner && !q.paid && po.stage === "Confirmed" ? btn("Cancel order", "cancelOrder", q.number) : ""}</div>`;
}
function preview(number) {
  const q = data.quotes.find((q) => q.number === number),
    l = lead(q.lead),
    url = "/admin/api/quotes/" + number + "/pdf";
  const approved = q.review === "Approved",
    pending = !q.review || q.review === "Pending";
  const review = pending
    ? data.owner
      ? btn("Approve", "approve", number, "green") +
        btn("Request changes", "reject", number)
      : "<p>Waiting for owner approval.</p>"
    : `<small>${esc(q.reviewedBy)} · ${date(q.reviewedAt)} · ${esc(q.reason)}</small>`;
  const email = q.sent
    ? "Emailed " + date(q.sent)
    : q.email !== l.email
      ? "Revise to update recipient"
      : data.mail && q.email
        ? btn("Email PDF", "send", number, "primary")
        : "";
  const direct = q.waStatus
    ? "WhatsApp · " + esc(q.waStatus)
    : data.whatsapp
      ? btn("Send PDF via WhatsApp", "direct", number, "green")
      : "";
  open(
    number,
    `<p>${esc(l.name)} · ₹${q.total} · ${esc(q.email || "No email")} · <strong>${q.review || "Pending review"}</strong></p>
 <div class="actions">${review}${btn("Revise", "revise", number)}${data.owner ? btn("Save as template", "template", number) : ""}</div>
 ${approved ? purchasePanel(q) : ""}
 <iframe title="Quotation preview" src="${url}"></iframe>
 ${approved && q.purchase?.stage !== "Cancelled" ? `<div class="actions"><a href="${url}" download="${number}.pdf">Download PDF</a>${navigator.canShare ? btn("Share PDF", "share", number) : ""}${email}${direct}${wa(l, "Hello " + l.name + ", your RRR Engineering quotation " + number + " totals INR " + q.total + ". Please let us know if you have any questions.", "WhatsApp draft")}</div><p class="hint">WhatsApp draft opens a message. Attach the PDF manually or use Share PDF on supported devices.</p>` : ""}
 ${btn("Back to lead", "lead", l._id)}`,
  );
}
function orderForm(number, stage) {
  const q = data.quotes.find((v) => v.number === number);
  const label =
    stage === "Confirmed"
      ? "Purchase order number or acceptance details"
      : "Update notes";
  open(
    stage === "Confirmed"
      ? "Confirm customer order"
      : "Mark order " + stage.toLowerCase(),
    `<p>${esc(lead(q.lead).name)} · ${q.number} · ₹${q.total}</p>
 <form id="orderUpdate" data-id="${number}" data-stage="${stage}">
 ${field(label, "note", "", "required minlength=2 maxlength=240")}
 <div class="actions"><button class="primary">Save confirmation</button>${btn("Go back", "preview", number)}</div></form>`,
  );
}
document.addEventListener("input", (e) => {
  if (e.target.form?.id === "update") e.target.form.dataset.dirty = "true";
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!e.target.closest("#menuToggle"))
    $("#menuToggle")?.setAttribute("aria-expanded", "false");
  if (!b) return;
  const { action, id } = b.dataset;
  if (
    ["quote", "feedback", "timeline"].includes(action) &&
    $("#update")?.dataset.dirty
  ) {
    notice("Save the follow-up before continuing.");
    return;
  }
  try {
    switch (action) {
      case "menu":
        b.setAttribute(
          "aria-expanded",
          String(b.getAttribute("aria-expanded") !== "true"),
        );
        break;
      case "feedback":
        editorForm(
          "Feedback from " + lead(id).name,
          select("Received by", "channel", [
            "Phone",
            "WhatsApp",
            "Email",
            "In person",
          ]) +
            select("Customer rating", "rating", [
              "Not given",
              "5",
              "4",
              "3",
              "2",
              "1",
            ]) +
            '<label class="full">Customer comments<textarea required name="comment" maxlength="1000"></textarea></label><small>Internal record only. Enter a score only if the customer provided one.</small>',
          async (values) => {
            await api("leads/" + id + "/feedback", {
              ...values,
              rating: Number(values.rating) || undefined,
            });
            modal.close();
            await refresh();
            if (lead(id)) detail(id);
          },
          "Save feedback",
        );
        break;
      case "gst":
        gstForm(data.quotes.find((q) => q.number === id));
        break;
      case "billing":
        billingPreview(...id.split("/"));
        break;
      case "timeline":
        customerTimeline(id);
        break;
      case "inventory":
        await stockDesk();
        break;
      case "payments":
        await refresh();
        payments();
        break;
      case "template":
        editorForm(
          "Reusable quotation",
          field("Template name", "name", "", "required maxlength=60") +
            "<small>Check the subject, descriptions and terms for private details. All sales staff will see them. Customer and order reference are excluded.</small>",
          async (v) => {
            await api("quotes/" + id + "/template", v);
            await refresh();
            preview(id);
            notice("Template saved.");
          },
        );
        break;
      case "service":
        await serviceDesk();
        break;
      case "staff":
        await staffDesk();
        break;
      case "dashboard":
        await ownerDashboard();
        break;
      case "activity":
        await activityLog();
        break;
      case "reports":
        await reports();
        break;
      case "catalogue":
        await catalogue();
        break;
      case "close":
        modal.close();
        break;
      case "logout":
        await api("logout", {});
        login();
        break;
      case "refresh":
        await refresh();
        break;
      case "filter":
        filter = id;
        document
          .querySelectorAll(".stats button")
          .forEach((el) => el.classList.toggle("active", el === b));
        list();
        break;
      case "add":
        open(
          "Add a lead",
          `<form id="add"><div class="grid">${field("Customer name", "name", "", "required minlength=2 maxlength=80")}${field("Mobile number", "phone", "", 'required pattern="[6-9][0-9]{9}" maxlength=10 inputmode=numeric')}${field("City", "city", "", "required minlength=2")}${field("Product or service", "interest", "", "required minlength=2 maxlength=140")}${field("Email (optional)", "email", "", "type=email")}<label class="full">Requirement<textarea name="message"></textarea></label></div><button class="primary">Save lead</button></form>`,
        );
        break;
      case "lead":
        detail(id);
        break;
      case "due":
        await refresh();
        filter = "Overdue";
        document.querySelector('[data-id="Overdue"]').click();
        break;
      case "pending":
        open("Pending review", quotes(undefined, true));
        break;
      case "orders":
        orders();
        break;
      case "order":
        orderForm(id, "Confirmed");
        break;
      case "cancelOrder":
        orderForm(id, "Cancelled");
        break;
      case "advance": {
        const q = data.quotes.find((v) => v.number === id);
        orderForm(
          id,
          {
            Confirmed: "Dispatched",
            Dispatched: "Delivered",
            Delivered: "Completed",
          }[q.purchase.stage],
        );
        break;
      }
      case "approve":
      case "reject": {
        const approve = action === "approve";
        const reason = approve
          ? ""
          : prompt("What should the salesperson change?");
        if (
          approve
            ? !confirm("Approve " + id + " for customer delivery?")
            : !reason?.trim()
        )
          break;
        b.disabled = true;
        await api("quotes/" + id + "/review", {
          review: approve ? "Approved" : "Changes requested",
          reason,
        });
        await refresh();
        preview(id);
        break;
      }
      case "direct": {
        const q = data.quotes.find((v) => v.number === id),
          l = lead(q.lead);
        if (
          !confirm(
            "Confirm that " +
              l.name +
              " agreed to receive this quotation on WhatsApp at +91 " +
              l.phone +
              ". Send PDF now?",
          )
        )
          break;
        b.disabled = true;
        await api("quotes/" + id + "/whatsapp", {
          phone: l.phone,
          consent: true,
        });
        await refresh();
        preview(id);
        notice("WhatsApp accepted the request.");
        break;
      }
      case "quotes":
        open("Quotations", quotes());
        break;
      case "quote":
        quote(id);
        break;
      case "item":
        if ($("#items").children.length < 10)
          $("#items").insertAdjacentHTML("beforeend", item());
        updateQuote();
        break;
      case "remove":
        if ($("#items").children.length > 1) b.closest(".item").remove();
        updateQuote();
        break;
      case "preview":
        preview(id);
        break;
      case "revise": {
        const q = data.quotes.find((q) => q.number === id);
        quote(q.lead, q.details);
        break;
      }
      case "share": {
        const r = await fetch("/admin/api/quotes/" + id + "/pdf");
        if (!r.ok) throw Error("Sign in again to share this PDF.");
        const files = [
          new File([await r.blob()], id + ".pdf", { type: "application/pdf" }),
        ];
        if (!navigator.canShare({ files }))
          throw Error(
            "Download the PDF and attach it manually on this device.",
          );
        await navigator.share({ files, title: id });
        break;
      }
      case "send":
        if (
          confirm(
            "Email this PDF to " +
              data.quotes.find((q) => q.number === id).email +
              "?",
          )
        ) {
          b.disabled = true;
          await api("quotes/" + id + "/send", {});
          await refresh();
          preview(id);
          notice("Email accepted by mail server.");
        }
        break;
    }
  } catch (err) {
    notice(err.message);
  } finally {
    b.disabled = false;
  }
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target,
    body = Object.fromEntries(new FormData(f)),
    id = f.dataset.id;
  if (f.id === "product" || f.id === "ops") return;
  const submit = f.querySelector("button:not([type])");
  submit.disabled = true;
  try {
    if (f.id === "orderUpdate") {
      await api("quotes/" + id + "/order", {
        stage: f.dataset.stage,
        note: body.note,
      });
      await refresh();
      preview(id);
      notice("Order updated");
    }
    if (f.id === "login") {
      await api("login", body);
      filter = "All leads";
      await refresh();
    }
    if (f.id === "add") {
      const l = await api("leads", body);
      await refresh();
      detail(l._id);
    }
    if (f.id === "update") {
      await api(
        "leads/" + id,
        { ...body, next: body.next ? new Date(body.next).toISOString() : null },
        "PATCH",
      );
      await refresh();
      detail(id);
      notice("Changes saved");
    }
    if (f.id === "quote") {
      const q = await api("leads/" + id + "/quotes", {
        lines: quoteLines(f),
        offer: { ...body, includeBank: body.includeBank === "on" },
        tax: +body.tax,
        terms: body.terms,
        reference: body.reference,
      });
      await refresh();
      preview(q.number);
    }
  } catch (err) {
    notice(err.message);
  } finally {
    submit.disabled = false;
  }
});
refresh().catch(() => login());
