import "dotenv/config";
import mongoose from "mongoose";
import { catalog } from "../models";
import data from "../../../client/src/data/catalog.json";
import { site } from "../../../client/src/config/site";
async function seed() {
  await mongoose.connect(process.env.MONGODB_URI!);
  for (const key of Object.keys(catalog) as (keyof typeof catalog)[]) {
    const rows = key === "settings" ? [{ ...site, slug: "public" }] : data[key];
    for (const [order, row] of rows.entries())
      await catalog[key].updateOne(
        { slug: row.slug },
        { $setOnInsert: { order, ...row } },
        { upsert: true },
      );
    console.log(key, rows.length);
  }
}
seed().finally(() => mongoose.disconnect());
