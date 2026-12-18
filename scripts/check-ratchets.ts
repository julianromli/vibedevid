/**
 * Fail when a repo-rule baseline grows against the base branch.
 *
 * Usage: bun run scripts/check-ratchets.ts [base-ref]   (default origin/main)
 *
 * Baselines in tests/unit/repo-rules/baselines/ list grandfathered violations.
 * They may only shrink; raising a count to make a test pass hides a new
 * violation instead of fixing it.
 */

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "tests/unit/repo-rules/baselines";
const base = process.argv[2] ?? "origin/main";

function atBase(file: string): Record<string, number> | null {
  try {
    const text = execFileSync("git", ["show", `${base}:${DIR}/${file}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return JSON.parse(text) as Record<string, number>;
  } catch {
    return null; // New baseline file: nothing to compare yet.
  }
}

const grown: string[] = [];
for (const file of readdirSync(DIR).filter((f) => f.endsWith(".json"))) {
  const before = atBase(file);
  if (!before) {
    continue;
  }
  const now = JSON.parse(readFileSync(join(DIR, file), "utf8")) as Record<
    string,
    number
  >;
  for (const [key, count] of Object.entries(now)) {
    if (count > (before[key] ?? 0)) {
      grown.push(`${file}: ${key} ${before[key] ?? 0} -> ${count}`);
    }
  }
}

if (grown.length > 0) {
  console.error(
    `Baselines grew against ${base}. Fix the new violations instead:\n  ${grown.join("\n  ")}`
  );
  process.exit(1);
}
console.log(`Ratchets OK against ${base}.`);
