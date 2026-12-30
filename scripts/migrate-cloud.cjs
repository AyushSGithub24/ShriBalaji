const { createHash } = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { isDeepStrictEqual } = require("node:util");
const { neon } = require("@neondatabase/serverless");
const {
  S3Client,
  HeadObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} = require("@aws-sdk/client-s3");

async function main() {
  try {
    process.loadEnvFile(".env.local");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const folder = process.env.PRINCORR_STORAGE || path.resolve(".princorr");
  const names = await fs.readdir(folder);
  const read = (name) => fs.readFile(path.join(folder, name));
  const inventory = names.includes("store.json")
    ? JSON.parse(await read("store.json"))
    : {
        version: 0,
        uploads: [],
        rates: [1199, 999, 199, 465],
        coupons: [{ code: "PRINCORR10", percent: 10 }],
        tiers: [
          { min: 3, percent: 10 },
          { min: 5, percent: 15 },
          { min: 10, percent: 20 },
        ],
      };
  const assets = new Map();
  const builtIns = (await fs.readdir("public/princorr")).filter((name) =>
    /^(?:small)?\d+\.webp$/.test(name),
  );
  for (const name of builtIns)
    assets.set("public/princorr/" + name, "art/builtin/" + name);
  const artworkIds = new Set(
    names.filter((n) => /^\d+\.original$/.test(n)).map((n) => n.split(".")[0]),
  );
  if (artworkIds.size !== inventory.uploads.length)
    throw Error("Artwork files and catalogue do not match.");
  for (const id of artworkIds) {
    for (const name of [id + ".original", id + ".webp", "small" + id + ".webp"])
      assets.set(name, "art/" + name);
  }
  for (const item of inventory.goods ?? []) {
    const match = /^\/api\/catalog-photo\/([a-f0-9-]{36}\.webp)$/.exec(
      item.image,
    );
    if (match) assets.set(match[1], "catalogue/" + match[1]);
  }
  const orders = [];
  for (const name of names.filter((n) =>
    /^order-[a-f0-9-]{36}\.json$/.test(n),
  )) {
    const order = JSON.parse(await read(name));
    if (name !== "order-" + order.id + ".json")
      throw Error("An order ID does not match its file.");
    order.items.forEach((item, line) =>
      item.files.forEach((_, index) => {
        const source = "order-" + order.id + "-" + line + "-" + index;
        assets.set(source, "orders/" + source);
      }),
    );
    orders.push(order);
  }
  for (const name of assets.keys())
    if (!name.startsWith("public/princorr/") && !names.includes(name))
      throw Error("A referenced upload is missing. Migration stopped.");
  const events = [];
  for (const name of names.filter((n) =>
    /^traffic-\d{4}-\d{2}-\d{2}\.jsonl$/.test(n),
  )) {
    const text = (await read(name)).toString("utf8");
    text.split("\n").forEach((line, index) => {
      if (line.trim())
        events.push({
          day: name.slice(8, 18),
          key: name + ":" + index,
          event: JSON.parse(line),
        });
    });
  }
  let accounts = [];
  if (names.includes("accounts.sqlite")) {
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(path.join(folder, "accounts.sqlite"), {
      readOnly: true,
    });
    try {
      accounts = db.prepare("SELECT * FROM customers").all();
    } finally {
      db.close();
    }
  }
  console.log("Source checked", {
    orders: orders.length,
    artwork: inventory.uploads.length,
    bundledArtworkImages: builtIns.length,
    customProducts: (inventory.goods ?? []).length,
    objects: assets.size,
    analyticsEvents: events.length,
    accounts: accounts.length,
  });
  const schemaOnly = process.argv.includes("--schema-only");
  const r2Only = process.argv.includes("--r2-only");
  if (schemaOnly && r2Only) throw Error("Choose one migration mode.");
  if (!process.argv.includes("--apply") && !schemaOnly && !r2Only) return;

  const {
    DATABASE_URL,
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_PRIVATE_BUCKET,
  } = process.env;
  if (
    (!r2Only && !DATABASE_URL) ||
    (!schemaOnly &&
      (!/^[a-f0-9]{32}$/i.test(R2_ACCOUNT_ID || "") ||
        !R2_ACCESS_KEY_ID ||
        !R2_SECRET_ACCESS_KEY ||
        !R2_PRIVATE_BUCKET))
  )
    throw Error("Set the Neon and R2 values in .env.local.");
  const sql = r2Only ? null : neon(DATABASE_URL);
  const q = (statement, args) => sql.query(statement, args ?? []);
  if (sql) {
    const schema = await fs.readFile(
      path.join(__dirname, "../lib/commerce-schema.sql"),
      "utf8",
    );
    await sql.transaction(
      schema
        .trim()
        .split(/\n(?=CREATE |DO |ALTER )/)
        .map((statement) => q(statement)),
    );
  }
  if (schemaOnly) {
    await q(
      "SELECT id, email, name, password_hash, phone_number FROM users LIMIT 0",
    );
    console.log("Verified the Neon schema and customer account columns.");
    return;
  }

  const client = new S3Client({
    region: "auto",
    forcePathStyle: true,
    endpoint: "https://" + R2_ACCOUNT_ID + ".r2.cloudflarestorage.com",
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
  });
  const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
  for (const [name, key] of assets) {
    const bytes = name.startsWith("public/princorr/")
      ? await fs.readFile(name)
      : await read(name);
    const input = { Bucket: R2_PRIVATE_BUCKET, Key: key };
    let exists = true;
    try {
      await client.send(new HeadObjectCommand(input));
    } catch (error) {
      if (error.$metadata?.httpStatusCode !== 404) throw error;
      exists = false;
    }
    if (!exists)
      await client.send(
        new PutObjectCommand({
          ...input,
          IfNoneMatch: "*",
          Body: bytes,
          ContentType: key.endsWith(".webp")
            ? "image/webp"
            : "application/octet-stream",
        }),
      );
    const response = await client.send(new GetObjectCommand(input));
    if (hash(bytes) !== hash(await response.Body.transformToByteArray()))
      throw Error("R2 copy did not match the source. Migration stopped.");
  }
  if (r2Only) {
    console.log(
      "Verified " +
        assets.size +
        " R2 objects against the local files. Neon and the active storage backend are unchanged.",
    );
    return;
  }
  const equal = isDeepStrictEqual;
  const inventoryQuery = "SELECT body FROM princorr_inventory WHERE id = 1";
  const orderQuery = "SELECT body FROM princorr_orders WHERE id = $1::uuid";
  const accountQuery = "SELECT id, password_hash FROM users WHERE email = $1";
  const [existingInventory] = await q(inventoryQuery);
  if (existingInventory && !equal(existingInventory.body, inventory))
    throw Error(
      "Neon already has different catalogue data. Source left unchanged.",
    );
  for (const order of orders) {
    const [existing] = await q(orderQuery, [order.id]);
    if (existing && !equal(existing.body, order))
      throw Error(
        "Neon has a different version of an order. Source left unchanged.",
      );
  }
  for (const user of accounts) {
    const [existing] = await q(accountQuery, [user.email]);
    if (
      existing &&
      (existing.id !== user.id || existing.password_hash !== user.password_hash)
    )
      throw Error("A local email account conflicts with Neon.");
  }
  await sql.transaction([
    q(
      "INSERT INTO princorr_inventory(id, version, body) VALUES (1, $1, $2::jsonb) ON CONFLICT (id) DO NOTHING",
      [inventory.version, JSON.stringify(inventory)],
    ),
    ...orders.map((order) =>
      q(
        "INSERT INTO princorr_orders(id, body) VALUES ($1::uuid, $2::jsonb) ON CONFLICT (id) DO NOTHING",
        [order.id, JSON.stringify(order)],
      ),
    ),
    ...accounts.map((user) =>
      q(
        "INSERT INTO users (id,email,name,password_hash,phone_number) VALUES ($1::uuid,$2,$3,$4,$5) ON CONFLICT (email) DO NOTHING",
        [user.id, user.email, user.name, user.password_hash, user.phone_number],
      ),
    ),
  ]);
  for (let i = 0; i < events.length; i += 100) {
    await sql.transaction(
      events
        .slice(i, i + 100)
        .map((row) =>
          q(
            "INSERT INTO princorr_traffic(observed_on, legacy_key, body) VALUES ($1::date, $2, $3::jsonb) ON CONFLICT (legacy_key) DO NOTHING",
            [row.day, row.key, JSON.stringify(row.event)],
          ),
        ),
    );
  }
  const [stored] = await q(inventoryQuery);
  if (!equal(stored.body, inventory))
    throw Error("Catalogue verification failed.");
  for (const order of orders) {
    const [result] = await q(orderQuery, [order.id]);
    if (!equal(result?.body, order)) throw Error("Order verification failed.");
  }
  for (const user of accounts) {
    const [result] = await q(accountQuery, [user.email]);
    if (
      !result ||
      result.id !== user.id ||
      result.password_hash !== user.password_hash
    )
      throw Error("Account verification failed.");
  }
  if (events.length) {
    const [result] = await q(
      "SELECT count(*)::int AS count FROM princorr_traffic WHERE legacy_key = ANY($1::text[])",
      [events.map((row) => row.key)],
    );
    if (result.count !== events.length)
      throw Error("Analytics verification failed.");
  }
  console.log(
    "Verified Neon records and R2 objects. Local files are unchanged. Set PRINCORR_STORAGE_BACKEND=cloud only after this succeeds.",
  );
}
main().catch((error) => {
  console.error(
    error.$metadata || error.code || error.sourceError
      ? "Migration stopped. Check provider credentials, database permissions, and bucket access."
      : error.message,
  );
  process.exitCode = 1;
});
