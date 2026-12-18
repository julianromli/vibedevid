/**
 * Fail when a repo-rule baseline grows against the base branch.
 *
 * Usage: bun run scripts/check-ratchets.ts [base-ref]   (default origin/main)
 *
 * Baselines in tests/unit/repo-rules/baselines/ list grandfathered violations.
 * They may only shrink; raising a count to make a test pass hides a new
 * violation instead of fixing it. A brand-new baseline file (a new rule) has
 * nothing to compare against: it is reported as a warning so the reviewer
 * checks what it grandfathers.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

type Counts = Record<string, number>;

const DIR = "tests/unit/repo-rules/baselines";
const base = process.argv[2] ?? "origin/main";

const verified = spawnSync(
  "git",
  ["rev-parse", "--verify", "--quiet", `${base}^{commit}`],
  { encoding: "utf8" }
);
if (verified.status !== 0) {
  console.error(`Base ref "${base}" does not resolve to a commit.`);
  process.exit(2);
}

/** Baseline at the base ref, or null when the file does not exist there. */
function atBase(file: string): Counts | null {
  const spec = `${base}:${DIR}/${file}`;
  const exists = spawnSync("git", ["cat-file", "-e", spec]);
  if (exists.status !== 0) {
    return null;
  }
  // Any other git or JSON failure throws and fails the check.
  return JSON.parse(
    execFileSync("git", ["show", spec], { encoding: "utf8" })
  ) as Counts;
}

const grown: string[] = [];
const added: string[] = [];
for (const file of readdirSync(DIR).filter((f) => f.endsWith(".json"))) {
  const now = JSON.parse(readFileSync(join(DIR, file), "utf8")) as Counts;
  const before = atBase(file);
  if (!before) {
    const total = Object.values(now).reduce((a, b) => a + b, 0);
    added.push(`${file} (${total} grandfathered)`);
    continue;
  }
  for (const [key, count] of Object.entries(now)) {
    if (count > (before[key] ?? 0)) {
      grown.push(`${file}: ${key} ${before[key] ?? 0} -> ${count}`);
    }
  }
}

for (const file of added) {
  // GitHub Actions turns this into a visible annotation on the PR.
  console.log(
    `::warning title=New ratchet baseline::${file} is new; review what it grandfathers.`
  );
}
if (grown.length > 0) {
  console.error(
    `Baselines grew against ${base}. Fix the new violations instead:\n  ${grown.join("\n  ")}`
  );
  process.exit(1);
}
console.log(`Ratchets OK against ${base}.`);
