import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { readRepoFile, repoRoot } from "./source-files";

/**
 * Prose rots when code moves. Every repo path a root doc names must exist, and
 * AGENTS.md stays small: a rule that a check can enforce belongs in a test.
 */

const MARKDOWN = /\.md$/u;
const REPO_PATH =
  /`(?<p>(?:app|components|hooks|i18n|lib|messages|public|scripts|tests|types|docs)\/[^`\s*]*)`/gu;
const AGENTS_MD_MAX_BYTES = 1024;

const rootDocs = readdirSync(repoRoot).filter(
  (f) => MARKDOWN.test(f) && statSync(path.join(repoRoot, f)).isFile()
);

describe("root docs", () => {
  it("only name repo paths that exist", () => {
    const missing: string[] = [];
    for (const doc of rootDocs) {
      for (const match of readRepoFile(doc).matchAll(REPO_PATH)) {
        const p = match.groups?.p ?? "";
        if (!existsSync(path.join(repoRoot, p))) {
          missing.push(`${doc}: ${p}`);
        }
      }
    }
    // Fix the doc (or delete the sentence) in the same change that moved the code.
    expect(missing).toEqual([]);
  });

  it(`keep AGENTS.md under ${AGENTS_MD_MAX_BYTES} bytes`, () => {
    // Need more room? Turn the rule into a test in tests/unit/repo-rules/ instead.
    expect(Buffer.byteLength(readRepoFile("AGENTS.md"))).toBeLessThanOrEqual(
      AGENTS_MD_MAX_BYTES
    );
  });
});
