/**
 * Apply every SQL file in scripts/migrations/ in file-name order.
 *
 * Usage:
 *   bun run scripts/migrate.ts schema            # apply all files
 *   bun run scripts/migrate.ts schema --dry-run  # list files, apply nothing
 *
 * Env: DATABASE_URL_UNPOOLED (preferred) or DATABASE_URL.
 *
 * Every file is idempotent and runs on every call. Nothing records which files
 * already ran, so a new file must be safe to apply to a database that has it.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";

function getConnectionUrl(): string {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    throw new Error("Set DATABASE_URL_UNPOOLED or DATABASE_URL");
  }
  return url;
}

async function applySchema(dryRun: boolean) {
  const migrationDir = join(import.meta.dirname, "migrations");
  const files = readdirSync(migrationDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  if (dryRun) {
    for (const file of files) {
      console.log(`[dry-run] Would apply ${file}`);
    }
    return;
  }

  const db = postgres(getConnectionUrl(), { max: 1 });
  try {
    for (const file of files) {
      console.log(`Applying ${file}...`);
      // biome-ignore lint/performance/noAwaitInLoops: SQL files must be applied one at a time in sorted order; later files depend on earlier ones
      await db.unsafe(readFileSync(join(migrationDir, file), "utf-8"));
    }
  } finally {
    await db.end();
  }
  console.log(`Schema applied (${files.length} files).`);
}

async function main() {
  const [, , command] = process.argv;
  if (command !== "schema") {
    console.log("Usage: bun run scripts/migrate.ts schema [--dry-run]");
    process.exit(1);
  }
  await applySchema(process.argv.includes("--dry-run"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
