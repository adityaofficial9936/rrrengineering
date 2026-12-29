const indiaDay = (offset = 0) =>
  new Date(Date.now() + offset * 86400000).toLocaleDateString("sv-SE", {
    timeZone: "Asia/Kolkata",
  });
function screen(title, body) {
  root.innerHTML = `${portalHeader(title)}<main>${body}</main>`;
}
function action(label, click, cls = "") {
  const button = document.createElement("button");
  button.textContent = label;
  button.className = cls;
  button.type = "button";
  button.onclick = async () => {
    button.disabled = true;
    try {
      await click();
    } catch (err) {
      notice(err.message);
    } finally {
      button.disabled = false;
    }
  };
  return button;
}
function editorForm(title, body, save, submit = "Save") {
  open(
    title,
    `<form id="ops"><div class="grid">${body}</div><button class="primary">${submit}</button></form>`,
  );
  $("#ops").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    form.inert = true;
    try {
      await save(Object.fromEntries(new FormData(form)));
    } catch (err) {
      notice(err.message);
    } finally {
      form.inert = false;
    }
  };
}
async function staffDesk() {
  const members = await api("team");
  screen(
    "Staff",
    '<div class="row"><h1>Staff access</h1></div><p>Salespeople manage assigned leads. Engineers see only their assigned equipment. Reassign active work before disabling access.</p><section class="box" id="people"></section>',
  );
  $("main .row").append(
    action(
      "+ Add staff",
      () =>
        editorForm(
          "New staff account",
          field("Username", "name", "", "required minlength=2 maxlength=40") +
            select("Access", "role", ["sales", "engineer"]) +
            field("Reminder email", "email", "", "type=email") +
            field(
              "Password · 16+ characters",
              "password",
              "",
              "type=password required minlength=16 maxlength=128 autocomplete=new-password",
            ),
          async (values) => {
            await api("team", values);
            modal.close();
            await staffDesk();
          },
        ),
      "primary push",
    ),
  );
  for (const user of members) {
    const el = document.createElement("div");
    el.className = "entry";
    el.innerHTML = `<strong>${esc(user.name)}</strong><span>${esc(user.email || "—")}</span><span>${user.role}</span><span class="tag">${user.enabled ? "Active" : "Disabled"}</span>`;
    if (user.managed)
      el.append(
        action(user.enabled ? "Disable" : "Enable", async () => {
          if (!confirm("Change access for " + user.name + "?")) return;
          await api(
            "team",
            { name: user.name, enabled: !user.enabled },
            "PATCH",
          );
          await staffDesk();
        }),
      );
    else el.insertAdjacentHTML("beforeend", "<small>Server account</small>");
    $("#people").append(el);
  }
}
const renewal = (a) => a.expiry && a.expiry <= indiaDay(30);
const pendingJobs = (a) => a.jobs.filter((j) => j.status !== "Completed");
const dueJobs = (a) => pendingJobs(a).filter((j) => j.scheduled <= indiaDay());
async function serviceDesk(filter = "Equipment") {
  const { assets, engineers } = await api("service");
  if (data.owner) data = await api("desk");
  const orders = (data.quotes || []).filter((q) =>
    ["Delivered", "Completed"].includes(q.purchase?.stage),
  );
  const filters = {
    Equipment: () => true,
    "Visits due": (a) => dueJobs(a).length,
    "Installation pending": (a) => !a.installed,
    "AMC due or expired": renewal,
  };
  screen(
    "Service & AMC",
    `<div class="row" id="equipmentTitle"><h1>${data.owner ? "Service & AMC" : "My service visits"}</h1>${btn("Refresh", "service")}</div><p>Visits due include today and overdue work. Renewals include expired contracts and the next 30 days. Dates use India time.</p><div class="stats" id="serviceStats"></div><section class="box"><input type="search" id="assetSearch" placeholder="Search customer, serial number, engineer or order" aria-label="Find equipment"><div id="assetRows"></div></section>`,
  );
  if (data.owner)
    $("#equipmentTitle").append(
      action(
        "+ Schedule installation",
        () => {
          if (!engineers.length)
            return notice("Add an engineer under Staff first.");
          if (!orders.length)
            return notice(
              "Mark an order Delivered before scheduling installation.",
            );
          const options = orders.map(
            (q) => q.purchase.number + " · " + lead(q.lead).name,
          );
          editorForm(
            "Schedule installation",
            select("Delivered order", "order", options) +
              select("Assigned engineer", "engineer", engineers) +
              field(
                "Equipment / model",
                "equipment",
                "",
                "required minlength=2",
              ) +
              field("Serial number", "serial", "", "required minlength=2") +
              field("Site address", "site", "", "required minlength=2") +
              field(
                "Installation date",
                "scheduled",
                indiaDay(),
                "type=date required",
              ),
            async (body) => {
              await api("service", {
                ...body,
                order: orders[options.indexOf(body.order)].purchase.number,
              });
              modal.close();
              await serviceDesk();
            },
          );
        },
        "primary push",
      ),
    );
  function list() {
    const text = $("#assetSearch").value.toLowerCase();
    $("#assetRows").replaceChildren();
    for (const a of assets
      .filter(filters[filter])
      .filter((a) =>
        [a.customer, a.serial, a.engineer, a.order, a.equipment]
          .join(" ")
          .toLowerCase()
          .includes(text),
      )) {
      const row = document.createElement("div");
      row.className = "entry";
      const next = pendingJobs(a)
        .map((j) => j.scheduled)
        .sort()[0];
      row.innerHTML = `<div><strong>${esc(a.customer)}</strong><small>${a.order}</small></div><div>${esc(a.equipment)}<small>${esc(a.serial)} · ${esc(a.engineer)}</small></div><div class="${dueJobs(a).length ? "late" : ""}">${next || "No open visit"}<small>Next visit</small></div><div class="${renewal(a) ? "late" : ""}">${a.expiry || "No contract"}<small>AMC expiry</small></div>`;
      row.append(action("Open", () => assetDetails(a, engineers)));
      $("#assetRows").append(row);
    }
    if (!$("#assetRows").children.length)
      $("#assetRows").innerHTML =
        '<p class="hint">No equipment matches this view.</p>';
  }
  for (const [name, test] of Object.entries(filters)) {
    const b = action(
      name,
      () => {
        filter = name;
        $("#serviceStats .active")?.classList.remove("active");
        b.classList.add("active");
        list();
      },
      filter === name ? "active" : "",
    );
    b.insertAdjacentHTML(
      "beforeend",
      "<b>" + assets.filter(test).length + "</b>",
    );
    $("#serviceStats").append(b);
  }
  $("#assetSearch").oninput = list;
  list();
}
function assetDetails(a, engineers) {
  const save = async (values) => {
    const record = await api(
      "service/" + a._id,
      { ...values, version: a.__v },
      "PATCH",
    );
    await serviceDesk();
    assetDetails(record, engineers);
  };
  open(
    a.customer,
    `<p>${esc(a.equipment)} · ${esc(a.serial)} · ${a.order}</p><p>${esc(a.site)} · ${esc(a.engineer)}</p><a href="tel:+91${esc(a.phone)}">Call ${esc(a.phone)}</a>
 <p class="hint">Installed · ${a.installed || "Pending"}<br>Warranty until · ${a.warranty || "—"}<br>AMC · ${a.start || "—"} to ${a.expiry || "—"}</p>
 <div class="actions" id="assetActions"></div><hr><h3>Open visits</h3><div id="visits"></div><hr><h3>Service history</h3>${[
   ...a.history,
 ]
   .reverse()
   .map(
     (h) =>
       `<p>${esc(h.note)}<small>${esc(h.user)} · ${date(h.at)}</small></p>`,
   )
   .join("")}`,
  );
  if (data.owner)
    $("#assetActions").append(
      action("Engineer & contract", () =>
        editorForm(
          "Engineer & contract",
          select("Engineer", "engineer", engineers, a.engineer) +
            field("Warranty expiry", "warranty", a.warranty, "type=date") +
            field("AMC start", "start", a.start, "type=date") +
            field("AMC expiry", "expiry", a.expiry, "type=date"),
          (values) => save({ ...values, action: "contract" }),
        ),
      ),
    );
  $("#assetActions").append(
    action(
      "+ Service request",
      () =>
        editorForm(
          "Schedule service",
          select("Visit type", "kind", [
            "Maintenance",
            "Inspection",
            "Repair",
          ]) +
            field("Visit date", "scheduled", indiaDay(), "type=date required") +
            field(
              "Work requested",
              "details",
              "",
              "required minlength=2 maxlength=240",
            ),
          (values) => save({ ...values, action: "schedule" }),
        ),
      "primary",
    ),
  );
  for (const j of pendingJobs(a)) {
    const block = document.createElement("div");
    block.innerHTML = `<strong>${j.kind} · ${j.scheduled}</strong><p>${esc(j.details)} · ${j.status}</p>`;
    const step = j.status === "Scheduled" ? "start" : "finish";
    for (const op of [step, "reschedule"]) {
      const label = {
        start: "Start visit",
        finish: "Complete visit",
        reschedule: "Reschedule",
      }[op];
      block.append(
        action(label, () =>
          editorForm(
            label,
            (op === "reschedule"
              ? field(
                  "New date",
                  "scheduled",
                  j.scheduled,
                  "type=date required",
                )
              : "") +
              field(
                "Visit notes",
                "details",
                "",
                "required minlength=2 maxlength=240",
              ),
            (values) => save({ ...values, job: j._id, action: op }),
          ),
        ),
      );
    }
    $("#visits").append(block);
  }
  if (!pendingJobs(a).length) $("#visits").textContent = "No open visits.";
}
async function reports() {
  data = await api("desk");
  const { assets } = await api("service");
  const orders = data.quotes.filter(
    (q) => q.purchase && q.purchase.stage !== "Cancelled",
  );
  const value = (rows) =>
    rows.reduce(
      (s, q) => s + Math.round(Number(q.total.replaceAll(",", "")) * 100),
      0,
    ) / 100;
  const money = (v) =>
    "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const stats = {
    Enquiries: data.leads.length,
    Orders: orders.length,
    "Order value": money(value(orders)),
    Received: rupees(orders.reduce((s, q) => s + (q.paid || 0), 0)),
    Outstanding: rupees(orders.reduce((s, q) => s + balance(q), 0)),
    "Due now": rupees(
      orders.filter(duePayment).reduce((s, q) => s + balance(q), 0),
    ),
    "AMC due or expired": assets.filter(renewal).length,
  };
  screen(
    "Reports",
    `<div class="row" id="reportTitle"><h1>Owner report</h1></div><p>All time · Order value includes tax and excludes cancellations. It measures booked orders, not payments received.</p><div class="stats">${Object.entries(
      stats,
    )
      .map(([k, v]) => `<div class="box">${k}<b>${v}</b></div>`)
      .join(
        "",
      )}</div>${monthlyPerformance(orders)}<section class="box"><h2>Sales pipeline</h2><div class="stats" id="pipeline"></div></section><section class="box"><h2>Sales by current lead owner</h2><div id="salesRows"></div></section><section class="box"><h2>Field service</h2><div id="fieldRows"></div></section>`,
  );
  const csv = [
    [
      "Staff",
      "Leads",
      "Overdue",
      "Orders",
      "Order value INR",
      "Won leads",
      "Win rate (%)",
      "Rated leads",
      "Average rating",
    ],
  ];
  for (const name of new Set([
    ...data.staff,
    ...data.leads.map((l) => l.assigned || "Unassigned"),
  ])) {
    const leads = data.leads.filter(
      (l) => (l.assigned || "Unassigned") === name,
    );
    const won = orders.filter((q) => leads.some((l) => l._id === q.lead));
    const overdue = leads.filter(filters.Overdue).length;
    const closed = leads.filter((l) => ["Won", "Lost"].includes(l.stage));
    const wins = closed.filter((l) => l.stage === "Won").length;
    const rate = closed.length
      ? Math.round((wins * 100) / closed.length)
      : null;
    const ratings = leads
      .map((l) => l.feedback?.at(-1)?.rating)
      .filter(Boolean);
    const average = ratings.length
      ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
      : null;
    $("#salesRows").insertAdjacentHTML(
      "beforeend",
      `<div class="entry"><div><b>${esc(name)}</b><small>${rate === null ? "No closed leads" : rate + "% won of " + closed.length + " closed"}</small><small>${average ? average + "/5 from " + ratings.length + " rated leads" : "No ratings"}</small></div><span>${leads.length} leads</span><span>${overdue} overdue</span><span>${won.length} orders</span><strong>${money(value(won))}</strong></div>`,
    );
    csv.push([
      name,
      leads.length,
      overdue,
      won.length,
      value(won),
      wins,
      rate ?? "",
      ratings.length,
      average ?? "",
    ]);
  }
  csv.push([], ["Order", "Received INR", "Outstanding INR", "Due date"]);
  for (const q of orders)
    csv.push([
      q.purchase.number,
      (q.paid || 0) / 100,
      balance(q) / 100,
      q.dueDate || "",
    ]);
  csv.push([], ["Lead stage", "Count"]);
  for (const stage of stages) {
    const count = data.leads.filter((lead) => lead.stage === stage).length;
    $("#pipeline").insertAdjacentHTML(
      "beforeend",
      `<div class="box">${esc(stage)}<b>${count}</b></div>`,
    );
    csv.push([stage, count]);
  }
  csv.push(
    [],
    [
      "Engineer",
      "Equipment",
      "Visits due",
      "Completed visits",
      "AMC due or expired",
    ],
  );
  for (const name of new Set(assets.map((a) => a.engineer))) {
    const rows = assets.filter((a) => a.engineer === name),
      due = rows.flatMap(dueJobs).length,
      done = rows
        .flatMap((a) => a.jobs)
        .filter((j) => j.status === "Completed").length,
      count = rows.filter(renewal).length;
    $("#fieldRows").insertAdjacentHTML(
      "beforeend",
      `<div class="entry"><b>${esc(name)}</b><span>${rows.length} units</span><span>${due} due</span><span>${done} completed</span><span>${count} renewals</span></div>`,
    );
    csv.push([name, rows.length, due, done, count]);
  }
  if (!assets.length)
    $("#fieldRows").textContent = "No installations recorded yet.";
  $("#reportTitle").append(
    action("Expenses & profit", financeDesk, "green"),
    action(
      "Export CSV",
      () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob(
            [
              csv
                .map((row) =>
                  row.map((v) => String(v).replace(/^[-+=@]/, "'$&")).join(","),
                )
                .join("\r\n"),
            ],
            { type: "text/csv" },
          ),
        );
        a.download = "RRR-report-" + indiaDay() + ".csv";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      },
      "primary push",
    ),
  );
}

async function ownerDashboard() {
  const [desk, service, items] = await Promise.all([
    api("desk"),
    api("service"),
    api("stock"),
  ]);
  if (!desk.owner || !data?.owner) return;
  data = desk;
  const orders = data.quotes.filter(payable);
  const alerts = [];
  const add = (title, context, label, fn) =>
    alerts.push({ title, context, label, fn });
  for (const l of data.leads) {
    if (filters.Overdue(l))
      add("Follow-up overdue", l.name + " · " + date(l.next), "Open lead", () =>
        detail(l._id),
      );
    if (!l.assigned && active(l))
      add("Unassigned enquiry", l.name + " · " + l.interest, "Assign", () =>
        detail(l._id),
      );
    if (filters["Low rating"](l))
      add(
        "Low rating",
        l.name + " · " + l.feedback.at(-1).rating + "/5",
        "Review",
        () => detail(l._id),
      );
  }
  for (const q of data.quotes) {
    if (!q.review || q.review === "Pending")
      add(
        "Quotation awaiting review",
        q.number + " · " + lead(q.lead).name,
        "Preview",
        () => preview(q.number),
      );
    if (duePayment(q))
      add(
        "Payment due",
        q.purchase.number + " · " + rupees(balance(q)) + " · " + q.dueDate,
        "Payments",
        payments,
      );
  }
  for (const a of service.assets) {
    if (dueJobs(a).length)
      add(
        "Service visit due",
        a.serial + " · " + a.engineer,
        "Open visit",
        () => assetDetails(a, service.engineers),
      );
    if (renewal(a))
      add("AMC renewal", a.serial + " · " + a.expiry, "Review", () =>
        assetDetails(a, service.engineers),
      );
  }
  for (const r of items)
    if (r.quantity <= r.minimum)
      add(
        "Low stock",
        r.sku + " · " + r.quantity + " remaining",
        "Inventory",
        stockDesk,
      );
  screen(
    "Owner dashboard",
    `<div class="row"><h1>Business overview</h1>${btn("Refresh", "dashboard", "", "push")}${btn("Activity log", "activity")}${btn("Reports", "reports", "", "green")}</div>
 <div class="stats">${[
   ["Open leads", data.leads.filter(active).length],
   [
     "Active orders",
     orders.filter((q) => q.purchase.stage !== "Completed").length,
   ],
   ["Visits due", service.assets.reduce((n, a) => n + dueJobs(a).length, 0)],
   ["Alerts", alerts.length],
 ]
   .map(([label, n]) => `<div class="box">${label}<b>${n}</b></div>`)
   .join("")}</div>
 <section class="box"><h2>Notification centre</h2><p>Updated ${date(new Date())} · Refresh to check for changes.</p><div id="alerts"></div></section>${monthlyPerformance(orders)}`,
  );
  if (!alerts.length) $("#alerts").textContent = "Nothing needs attention.";
  for (const alert of alerts) {
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<div><strong>${esc(alert.title)}</strong><small>${esc(alert.context)}</small></div>`;
    row.append(action(alert.label, alert.fn, "push"));
    $("#alerts").append(row, document.createElement("hr"));
  }
}
async function activityLog() {
  const events = await api("activity");
  open(
    "Activity log",
    '<p>Latest 100 signed-in actions · Search by staff name, area or reference.</p><input id="activitySearch" type="search" placeholder="Search activity" aria-label="Search activity"><div id="activityList"></div>',
  );
  const draw = () => {
    const term = $("#activitySearch").value.trim().toLowerCase();
    $("#activityList").innerHTML =
      events
        .filter((e) =>
          [e.actor, e.area, e.operation, e.record]
            .join(" ")
            .toLowerCase()
            .includes(term),
        )
        .map(
          (e) =>
            `<div class="row"><div><strong>${esc(e.actor)} · ${esc(e.area)}</strong><small>${date(e.at)} · ${esc(e.operation)} ${esc(e.record)}</small></div><span class="push ${e.status >= 400 ? "late" : "tag"}">${e.status >= 400 ? "Failed " + e.status : "Success"}</span></div><hr>`,
        )
        .join("") || "<p>No matching activity.</p>";
  };
  $("#activitySearch").oninput = draw;
  draw();
}
