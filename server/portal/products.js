const cataloguePath = "/admin/api/catalogue";
const photo = (src) => cataloguePath + src;
let inventory;
async function catalogue() {
  inventory = await api("catalogue");
  if (!data?.owner) return;
  root.innerHTML = `${portalHeader("Products")}
 <main><div class="row"><h1>Products</h1><label class="fileButton push">Import CSV<input id="csv" type="file" accept=".csv" hidden></label><button class="primary" data-product="new">+ Add product</button></div>
 <p>Save a draft for review or publish to the website. Changes may take five minutes to appear.</p>
 <section class="box"><nav><input id="findProduct" type="search" placeholder="Search name, category or brand" aria-label="Search products">${select("Show", "visibility", ["All", "Published", "Draft", "Archived"])}<a class="push" href="/admin/products.csv" download>CSV template</a></nav><div id="catalogueRows"></div></section></main>`;
  const display = () => {
    const term = $("#findProduct").value.toLowerCase(),
      state = $("[name=visibility]").value;
    $("#catalogueRows").innerHTML =
      inventory.items
        .map((p, i) => {
          const status = p.archived
              ? "Archived"
              : p.isActive
                ? "Published"
                : "Draft",
            row = p.draft || p;
          if (
            state !== "All" &&
            state !== status &&
            !(p.draft && state === "Draft")
          )
            return "";
          if (
            ![row.name, p.name, row.category, row.brand]
              .join(" ")
              .toLowerCase()
              .includes(term)
          )
            return "";
          return `<div class="entry productRow"><img src="${esc(photo(row.images[0]))}" loading="lazy" alt=""><div><strong>${esc(row.name)}</strong><small>${esc(row.brand)} · ${esc(row.category)}</small></div><span class="tag">${status}${p.draft ? " · edits saved" : ""}</span><button data-product="${i}">Edit</button></div>`;
        })
        .join("") || "<p>No matching products.</p>";
  };
  display();
  $("#findProduct").oninput = display;
  $("[name=visibility]").onchange = display;
  $("#catalogueRows").parentElement.parentElement.onclick = (e) => {
    const index = e.target.dataset.product;
    if (index !== undefined) editor(inventory.items[index]);
  };
  $("#csv").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (
      !confirm(
        "Import " + f.name + " as drafts? Existing URLs will be skipped.",
      )
    )
      return;
    try {
      const results = await upload("import", f, "text/csv");
      await catalogue();
      open(
        "Import results",
        results.map((s) => "<p>" + esc(s) + "</p>").join(""),
      );
    } catch (err) {
      notice(err.message);
    }
  };
}
async function upload(endpoint, file, type) {
  if (file.size > 5 * 1024 * 1024) throw Error("Choose a file under 5 MB.");
  const res = await fetch(cataloguePath + "/" + endpoint, {
    method: "POST",
    headers: { "X-Portal": "1", "Content-Type": type },
    body: file,
  });
  if (res.status === 401) {
    login();
    throw Error("Sign in again.");
  }
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => ({}))).error ||
        "Check the file format and size.",
    );
  return res.json();
}
const area = (label, key, value = "", rules = "") =>
  `<label class="full">${label}<textarea name="${key}" ${rules}>${esc(value)}</textarea></label>`;
function editor(original) {
  const p = original?.draft || original || {},
    images = [...(p.images || [])];
  let brochure = p.brochure || "";
  open(
    original ? "Edit product" : "Add product",
    `<p>${original ? "/products/" + esc(original.slug) : "The product name sets the permanent URL on first save."}</p>
 <form id="product"><div class="grid">
 ${field("Product name", "name", p.name, "required maxlength=140")}
 ${select("Category", "category", inventory.categories, p.category)}
 ${field("Brand", "brand", p.brand, "required list=brands maxlength=140")}
 <datalist id="brands">${inventory.generatorBrands.map((n) => "<option>" + esc(n) + "</option>").join("")}</datalist>
 ${field("Capacity (kVA)", "capacityKVA", p.capacityKVA, "type=number step=any min=0")}
 <small class="full" id="brandHelp"></small>
 ${area("Short summary", "shortDescription", p.shortDescription, "required maxlength=300")}
 ${area("Product description", "description", p.description, "required maxlength=3000")}
 ${field("Phase", "phase", p.phase)}${field("Type", "type", p.type)}${field("Fuel", "fuelType", p.fuelType)}
 <label>Show on homepage<input name="isFeatured" type="checkbox" ${p.isFeatured ? "checked" : ""}></label>
 ${area("Specifications — one per line, e.g. Voltage: 415 V", "specs", p.specs?.map((s) => s.label + ": " + s.value).join("\n"))}
 ${area("Features — one per line", "features", p.features?.join("\n"))}
 ${area("Applications — one per line", "applications", p.applications?.join("\n"))}
 </div><h3>Photos and brochure</h3><small>Up to six photos. The first is the cover. Maximum 5 MB per file.</small>
 <div id="photos" class="row"></div><div class="grid">
 <label>Upload a photo<input type="file" id="picture" accept="image/jpeg,image/png,image/webp"></label>
 <label>Or choose an existing photo<select id="existing"><option value="">Choose a photo</option>${inventory.builtins.map((v) => '<option value="' + esc(v) + '">' + esc(v.slice(8)) + "</option>").join("")}</select></label>
 ${field("Image description", "imageAlt", p.imageAlt, "maxlength=160")}
 <label>PDF brochure<input type="file" id="pdf" accept="application/pdf"></label></div>
 <div id="brochure"></div>
 <details><summary>Google search title and description</summary><div class="grid">${field("Page title", "title", p.seo?.title, "maxlength=100")}${area("Search description", "summary", p.seo?.description, "", "maxlength=240")}</div></details>
 <div class="actions"><button value="draft">Save draft</button><button class="primary" value="preview">Preview before publishing</button>${original?.isActive ? '<button type="button" id="archive">Archive</button>' : ""}</div></form><div id="preview" hidden></div>`,
  );
  const form = $("#product"),
    preview = $("#preview");
  const help = () => {
    $("#brandHelp").textContent = inventory.generatorCategories.includes(
      form.elements.category.value,
    )
      ? "15–1500 kVA · " + inventory.generatorBrands.join(", ")
      : "";
  };
  help();
  form.elements.category.onchange = help;
  function draw() {
    $("#photos").innerHTML = images
      .map(
        (src, i) =>
          `<div><img src="${esc(photo(src))}" alt="Photo ${i + 1}"><button type="button" data-remove="${i}" aria-label="Remove photo ${i + 1}">×</button>${i ? '<button type="button" data-cover="' + i + '">Set cover</button>' : ""}</div>`,
      )
      .join("");
    $("#brochure").innerHTML = brochure
      ? '<a href="' +
        esc(photo(brochure)) +
        '">Download brochure</a> <button type="button" id="removePdf">Remove</button>'
      : "";
    if (brochure)
      $("#removePdf").onclick = () => {
        brochure = "";
        draw();
      };
  }
  draw();
  $("#photos").onclick = (e) => {
    const { remove, cover } = e.target.dataset;
    if (remove !== undefined) images.splice(+remove, 1);
    if (cover !== undefined) images.unshift(...images.splice(+cover, 1));
    draw();
  };
  function add(src) {
    if (images.length >= 6) return notice("Remove a photo first.");
    if (src && !images.includes(src)) images.push(src);
    draw();
  }
  $("#existing").onchange = (e) => {
    add(e.target.value);
    e.target.value = "";
  };
  for (const el of [$("#picture"), $("#pdf")])
    el.onchange = async () => {
      const file = el.files[0];
      if (!file) return;
      try {
        form.inert = true;
        const { path } = await upload("upload", file, file.type);
        if (!form.isConnected) return;
        if (el.id === "picture") add(path);
        else {
          brochure = path;
          draw();
        }
      } catch (err) {
        notice(err.message);
      } finally {
        el.value = "";
        form.inert = false;
      }
    };
  async function save(item, action) {
    try {
      modal.inert = true;
      await api("catalogue/save", {
        id: original?._id,
        version: original?.updatedAt,
        item,
        action,
      });
      modal.close();
      await catalogue();
      notice(
        {
          draft: "Draft saved",
          archive: "Product archived",
          publish: "Product published",
        }[action],
      );
    } catch (err) {
      notice(err.message);
    } finally {
      modal.inert = false;
    }
  }
  if ($("#archive"))
    $("#archive").onclick = () => {
      if (confirm("Remove this product from the public catalogue?"))
        save(
          {
            ...p,
            seo: {
              title: p.seo?.title || "",
              description: p.seo?.description || "",
            },
          },
          "archive",
        );
    };
  form.onsubmit = (e) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(form));
    const { title, summary, specs, features, applications, ...rest } = fields;
    const lines = (s) =>
      s
        .split("\n")
        .map((v) => v.trim())
        .filter(Boolean);
    const item = {
      ...rest,
      capacityKVA: Number(rest.capacityKVA),
      isFeatured: !!rest.isFeatured,
      images,
      brochure,
      seo: { title, description: summary },
      features: lines(features),
      applications: lines(applications),
      specs: lines(specs).map((s) => ({
        label: s.split(":")[0].trim(),
        value: s.split(":").slice(1).join(":").trim(),
      })),
    };
    if (!images.length) return notice("Add a product photo.");
    if (item.specs.some((s) => !s.label || !s.value))
      return notice("Enter specifications as Label: Value.");
    if (
      inventory.generatorCategories.includes(item.category) &&
      (!inventory.generatorBrands.includes(item.brand) ||
        item.capacityKVA < 15 ||
        item.capacityKVA > 1500)
    )
      return notice("Choose a listed generator brand and 15–1500 kVA.");
    if (e.submitter?.value === "draft") return save(item, "draft");
    form.hidden = true;
    preview.hidden = false;
    preview.innerHTML = `<small>Website preview · ${esc(item.category)}</small><h2>${esc(item.name)}</h2><img class="cover" src="${esc(photo(images[0]))}" alt="${esc(item.imageAlt)}"><p>${esc(item.shortDescription)}</p><strong>${esc(item.brand)} ${item.capacityKVA ? item.capacityKVA + " kVA" : ""}</strong><p>${esc(item.description)}</p><p>${esc(specs)}</p><p>${esc(features)}</p><p>${esc(applications)}</p><hr><small>Search preview</small><strong>${esc(title || item.name)}</strong><p>${esc(summary || item.shortDescription)}</p><div class="actions"><button id="edit">Edit details</button><button class="green" id="publish">Publish product</button></div>`;
    modal.scrollTop = 0;
    $("#edit").onclick = () => {
      form.hidden = false;
      preview.hidden = true;
    };
    $("#publish").onclick = () => save(item, "publish");
  };
}
