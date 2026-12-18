import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { repoRoot } from "./source-files";

/**
 * Ratchet baselines: known violations that existed when a rule was added.
 * Counts may only go down. `scripts/check-ratchets.ts` fails a PR whose
 * baseline grows against main, so raising a number here is not a fix.
 *
 * After fixing violations, regenerate with: UPDATE_RATCHETS=1 bun run test
 */
export const BASELINE_DIR = "tests/unit/repo-rules/baselines";

export type Counts = Record<string, number>;

function file(name: string) {
  return path.join(repoRoot, BASELINE_DIR, `${name}.json`);
}

export function readBaseline(name: string): Counts {
  return JSON.parse(readFileSync(file(name), "utf8")) as Counts;
}

/** Returns the baseline to compare against, rewriting it first if asked. */
export function baselineFor(name: string, actual: Counts): Counts {
  if (process.env.UPDATE_RATCHETS === "1") {
    const sorted = Object.fromEntries(
      Object.entries(actual).sort(([a], [b]) => a.localeCompare(b))
    );
    writeFileSync(file(name), `${JSON.stringify(sorted, null, 2)}\n`);
  }
  return readBaseline(name);
}
