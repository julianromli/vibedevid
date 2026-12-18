import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** TypeScript source files. */
export const TS_FILE = /\.tsx?$/u;

export const repoRoot = path.resolve(import.meta.dirname, "../../..");

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".output",
  ".tanstack",
  ".wrangler",
  // Vendored third-party block library, excluded from lint too.
  "brainless",
]);

/** Repo-relative POSIX paths of files under `dirs` whose names match `pattern`. */
export function listFiles(dirs: string[], pattern: RegExp): string[] {
  // A /g regex keeps lastIndex between .test() calls and skips files.
  const re = new RegExp(pattern.source, pattern.flags.replace("g", ""));
  const out: string[] = [];
  const walk = (rel: string) => {
    for (const entry of readdirSync(path.join(repoRoot, rel), {
      withFileTypes: true,
    })) {
      const child = `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) {
          walk(child);
        }
      } else if (re.test(entry.name)) {
        out.push(child);
      }
    }
  };
  for (const dir of dirs) {
    walk(dir);
  }
  return out.sort();
}

export function readRepoFile(rel: string): string {
  return readFileSync(path.join(repoRoot, rel), "utf8");
}

/** Every regex match in every file, as `file: match` strings. */
export function findMatches(files: string[], pattern: RegExp): string[] {
  // matchAll needs /g; add it rather than throw.
  const flags = pattern.flags.includes("g")
    ? pattern.flags
    : `${pattern.flags}g`;
  const re = new RegExp(pattern.source, flags);
  const hits: string[] = [];
  for (const file of files) {
    for (const match of readRepoFile(file).matchAll(re)) {
      hits.push(`${file}: ${match[0]}`);
    }
  }
  return hits;
}
