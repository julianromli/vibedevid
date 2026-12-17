import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vite-plus/test";

const root = path.resolve(import.meta.dirname, "../../..");

const JSONC_COMMENT_OR_STRING_RE =
  /(?<str>"(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//gu;
const TRAILING_COMMA_RE = /,(?<closer>\s*[}\]])/gu;

/** Parse JSONC: drop comments (strings are matched first and kept), then trailing commas. */
function parseJsonc(text: string): unknown {
  const withoutComments = text.replace(
    JSONC_COMMENT_OR_STRING_RE,
    (_, str: string | undefined) => str ?? ""
  );
  return JSON.parse(withoutComments.replace(TRAILING_COMMA_RE, "$<closer>"));
}

describe("deploy config guards", () => {
  it("keeps no_bundle on so Wrangler does not re-bundle Nitro output", () => {
    // Re-bundling with esbuild adds __name() calls to code sent to the browser via
    // fn.toString(), which broke the theme script ("__name is not defined").
    const wrangler = parseJsonc(
      readFileSync(path.join(root, "wrangler.jsonc"), "utf8")
    ) as {
      no_bundle?: boolean;
    };
    expect(wrangler.no_bundle).toBe(true);
  });

  it("keeps package.json overrides identical to the vite/vitest devDependency specs", () => {
    // npm (npx wrangler deploy in Workers Builds) fails with EOVERRIDE when they differ.
    const pkg = JSON.parse(
      readFileSync(path.join(root, "package.json"), "utf8")
    ) as {
      devDependencies: Record<string, string>;
      overrides: Record<string, string>;
    };
    for (const name of ["vite", "vitest"]) {
      expect(pkg.overrides[name], `overrides.${name}`).toBe(
        pkg.devDependencies[name]
      );
    }
  });
});
