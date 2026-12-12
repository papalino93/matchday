// Applica le migrazioni SQL in ordine. Usa la connessione diretta (DATABASE_URL_UNPOOLED).
// Uso: node --env-file=.env.local scripts/migrate.mjs
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) {
  console.error("Manca DATABASE_URL_UNPOOLED (esegui: vercel env pull .env.local)");
  process.exit(1);
}
const dir = join(import.meta.dirname, "..", "migrations");
const pool = new Pool({ connectionString: url });
const client = await pool.connect();
try {
  await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    await client.query("begin");
    try {
      await client.query(readFileSync(join(dir, f), "utf8"));
      await client.query("insert into schema_migrations(name) values ($1)", [f]);
      await client.query("commit");
      console.log("✓", f);
    } catch (e) {
      await client.query("rollback");
      throw e;
    }
  }
  console.log("Migrazioni aggiornate.");
} finally {
  client.release();
  await pool.end();
}
