import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@libsql/client";

/**
 * Applies prisma/migrations/*.sql to a remote libSQL/Turso database.
 * Prisma's own `migrate deploy` cannot talk to Turso, so this script replays the
 * same migration files and records them in _prisma_migrations.
 *
 *   DATABASE_URL=libsql://… TURSO_AUTH_TOKEN=… npx tsx scripts/migrate-remote.ts
 */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

  await client.execute(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" TEXT PRIMARY KEY NOT NULL,
    "checksum" TEXT NOT NULL,
    "finished_at" DATETIME,
    "migration_name" TEXT NOT NULL,
    "logs" TEXT,
    "rolled_back_at" DATETIME,
    "started_at" DATETIME NOT NULL DEFAULT current_timestamp,
    "applied_steps_count" INTEGER UNSIGNED NOT NULL DEFAULT 0
  )`);
  const applied = new Set((await client.execute(`SELECT migration_name FROM "_prisma_migrations"`)).rows.map((r) => String(r.migration_name)));

  const dir = path.resolve("prisma/migrations");
  const names = (await readdir(dir, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const name of names) {
    if (applied.has(name)) {
      console.log(`skip  ${name}`);
      continue;
    }
    const sql = await readFile(path.join(dir, name, "migration.sql"), "utf8");
    await client.executeMultiple(sql);
    await client.execute({
      sql: `INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count) VALUES (?, ?, current_timestamp, ?, 1)`,
      args: [crypto.randomUUID(), "remote", name],
    });
    console.log(`apply ${name}`);
  }
  console.log("done");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
