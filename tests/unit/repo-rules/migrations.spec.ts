import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vite-plus/test";
import { repoRoot } from "./source-files";

/**
 * `bun run migrate:schema` applies every file in scripts/migrations/ on every
 * run, with no record of what already ran. So every file must be idempotent.
 *
 * The apply-twice test needs a throwaway Postgres 17 database:
 *   MIGRATION_TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5433/postgres
 * CI provides one (see .github/workflows/lint.yml). It is skipped otherwise.
 */

const MIGRATION_NAME = /^\d{2}_[a-z0-9_]+\.sql$/u;

const dir = path.join(repoRoot, "scripts/migrations");
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

describe("schema migrations", () => {
  it("are named NN_snake_case.sql with unique, gap-free numbers", () => {
    for (const f of files) {
      expect(f).toMatch(MIGRATION_NAME);
    }
    const numbers = files.map((f) => Number(f.slice(0, 2)));
    expect(numbers).toEqual(numbers.map((_, i) => i + 1));
  });

  const url = process.env.MIGRATION_TEST_DATABASE_URL;

  describe.skipIf(!url)("against a throwaway database", () => {
    const sql = postgres(url ?? "", { max: 1, onnotice: () => undefined });
    afterAll(() => sql.end());

    it("apply cleanly twice in a row (idempotent)", async () => {
      await sql.unsafe("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
      for (const pass of [1, 2]) {
        for (const f of files) {
          // biome-ignore lint/performance/noAwaitInLoops: files must apply in order
          await sql
            .unsafe(readFileSync(path.join(dir, f), "utf8"))
            .catch((error: unknown) => {
              throw new Error(`pass ${pass}, ${f}: ${String(error)}`);
            });
        }
      }
      const [{ n }] = await sql<{ n: number }[]>`
        select count(*)::int as n from information_schema.tables
        where table_schema = 'public'`;
      expect(n).toBeGreaterThan(0);
    }, 60_000);
  });
});
