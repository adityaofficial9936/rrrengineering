import "dotenv/config";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, writeFile, rm, open, link, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pipeline } from "node:stream/promises";
const run = promisify(execFile);
const [mode, file] = process.argv.slice(2);
const key = process.env.BACKUP_KEY_HEX;
if (
  !/^[0-9a-f]{64}$/i.test(key || "") ||
  !file ||
  !["backup", "verify"].includes(mode)
)
  throw Error(
    "Provide BACKUP_KEY_HEX (32 random bytes as hex) and a file path.",
  );
process.umask(0o077);
const target = resolve(file);
const tmp = await mkdtemp(join(tmpdir(), "rrr-db-"));
const archive = join(tmp, "data.gz");
const config = join(tmp, "config.yml");
const env = { PATH: process.env.PATH };
const nonce = randomBytes(12);
const partial = target + "." + nonce.toString("hex") + ".partial";
try {
  if (mode === "backup") {
    const uri = process.env.MONGODB_URI || "";
    const db = uri.match(
      /^mongodb(?:\+srv)?:\/\/[^/]+\/([a-zA-Z0-9_-]+)(?:\?|$)/,
    )?.[1];
    if (!db || ["admin", "config", "local"].includes(db))
      throw Error("Specify an application database in MONGODB_URI.");
    await writeFile(config, "uri: " + JSON.stringify(uri) + "\n");
    await run(
      "mongodump",
      ["--config=" + config, "--gzip", "--archive=" + archive, "--quiet"],
      { env },
    );
    const cipher = createCipheriv(
      "aes-256-gcm",
      Buffer.from(key, "hex"),
      nonce,
    );
    const header = Buffer.from("RRR1:" + db.padEnd(64));
    cipher.setAAD(header);
    await writeFile(partial, Buffer.concat([header, nonce]), { flag: "wx" });
    await pipeline(
      createReadStream(archive),
      cipher,
      createWriteStream(partial, { flags: "a" }),
    );
    await writeFile(partial, cipher.getAuthTag(), { flag: "a" });
    await link(partial, target);
    console.log("Encrypted backup created", target);
  } else {
    const handle = await open(target, "r");
    const prefix = Buffer.alloc(81),
      tag = Buffer.alloc(16);
    const { size } = await handle.stat();
    try {
      await handle.read(prefix, 0, 81, 0);
      await handle.read(tag, 0, 16, size - 16);
    } finally {
      await handle.close();
    }
    const header = prefix.subarray(0, 69);
    const decipher = createDecipheriv(
      "aes-256-gcm",
      Buffer.from(key, "hex"),
      prefix.subarray(69),
    );
    decipher.setAAD(header);
    decipher.setAuthTag(tag);
    await pipeline(
      createReadStream(target, { start: 81, end: size - 17 }),
      decipher,
      createWriteStream(archive, { flags: "wx" }),
    );
    const db = header
      .toString()
      .trim()
      .match(/^RRR1:([a-zA-Z0-9_-]+)$/)?.[1];
    const port = Number(process.env.RESTORE_LOCAL_PORT || 27017);
    if (!db || !Number.isInteger(port) || port < 1 || port > 65535)
      throw Error("Invalid database or local port");
    const fresh = "rrr_verify_" + nonce.toString("hex");
    await run(
      "mongorestore",
      [
        "--host=127.0.0.1",
        "--port=" + port,
        "--gzip",
        "--archive=" + archive,
        "--nsInclude=" + db + ".*",
        "--nsFrom=" + db + ".*",
        "--nsTo=" + fresh + ".*",
        "--stopOnError",
        "--quiet",
      ],
      { env },
    );
    console.log("Restored locally for verification", fresh);
  }
} catch (e) {
  console.error(
    "Database operation failed. Check key, file, database tools and connectivity.",
    e.code || "",
  );
  process.exitCode = 1;
} finally {
  await unlink(partial).catch(() => {});
  await rm(tmp, { recursive: true, force: true });
}
