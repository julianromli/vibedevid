import ts from "typescript";
import { describe, expect, it } from "vite-plus/test";
import type { Counts } from "./ratchet";
import { baselineFor } from "./ratchet";
import { listFiles, readRepoFile } from "./source-files";

/**
 * Conventions agents kept missing in the 2026-12 eval, whatever docs they had.
 * Both are ratchets (see ./ratchet.ts): old code is grandfathered, new code is not.
 */

const TSX_FILE = /\.tsx$/u;
const ACTION_FILE = /\.ts$/u;
const SPEC_FILE = /\.spec\.tsx?$/u;
const WORD = /\p{L}{2,}/u;
const EXPORTED_ACTION = /^export async function (?<name>\w+)/gmu;

describe("UI copy goes through i18n", () => {
  it("adds no hardcoded JSX text", () => {
    // Put the string in messages/en/*.json and messages/id/*.json and render
    // it with t("..."). The admin dashboard (app/(admin)/) is English-only.
    const actual: Counts = {};
    for (const file of listFiles(["app", "components"], TSX_FILE)) {
      if (file.startsWith("app/(admin)/")) {
        continue;
      }
      const sf = ts.createSourceFile(
        file,
        readRepoFile(file),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );
      let n = 0;
      const visit = (node: ts.Node) => {
        if (ts.isJsxText(node) && WORD.test(node.text)) {
          n += 1;
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);
      if (n > 0) {
        actual[file] = n;
      }
    }
    expect(actual).toEqual(baselineFor("jsx-text", actual));
  });
});

describe("server actions have tests", () => {
  it("names every exported action in at least one spec", () => {
    // Add a spec under tests/unit/ that calls the new action (see
    // tests/unit/lib/events.spec.ts for the mocked-db pattern).
    const specs = listFiles(["tests/unit"], SPEC_FILE)
      .filter((f) => !f.startsWith("tests/unit/repo-rules/"))
      .map(readRepoFile)
      .join("\n");
    const actual: Counts = {};
    const actionFiles = listFiles(["lib/actions"], ACTION_FILE).filter(
      (f) => !(f.endsWith(".functions.ts") || f.endsWith("schemas.ts"))
    );
    for (const file of actionFiles) {
      for (const match of readRepoFile(file).matchAll(EXPORTED_ACTION)) {
        const name = match.groups?.name ?? "";
        if (!new RegExp(`\\b${name}\\b`, "u").test(specs)) {
          actual[`${file}#${name}`] = 1;
        }
      }
    }
    expect(actual).toEqual(baselineFor("untested-actions", actual));
  });
});
