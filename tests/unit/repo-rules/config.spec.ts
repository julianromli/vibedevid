import { describe, expect, it } from "vite-plus/test";
import { findMatches, listFiles, readRepoFile, TS_FILE } from "./source-files";

/** Rules that used to be prose in AGENTS.md and SECURITY.md. */

const RULE_OFF = /:\s*"off"/u;
// `process.env.X`, `process.env?.X`, `process.env[...]`; NODE_ENV is a build-time constant.
const PROCESS_ENV_READ = /process\.env(?:\?\.|\.)?(?:\[|(?!NODE_ENV\b)\w+)/gu;
const ENV_ASSIGNMENT = /^[A-Z][A-Z0-9_]*=/u;
const PLACEHOLDER_VALUE =
  /^$|localhost|127\.0\.0\.1|your[_-]|example|changeme|<[^>]+>|^x+$/iu;
const WRANGLER_SECRET_KEY =
  /"(?:NEW_ACCOUNT_ALLOWED_EMAILS|DATABASE_URL|DATABASE_URL_UNPOOLED)"\s*:/u;
const POSTGRES_URL = /postgres(?:ql)?:\/\//u;

describe("toolchain rules", () => {
  it("explains every rule turned off in biome.jsonc", () => {
    const lines = readRepoFile("biome.jsonc").split("\n");
    const unexplained = lines
      .map((line, i) => ({ line, i }))
      .filter(({ line }) => RULE_OFF.test(line))
      .filter(({ i }) => !lines[i - 1]?.trim().startsWith("//"))
      .map(({ line }) => line.trim());
    // Put a `// why` comment on the line above the "off".
    expect(unexplained).toEqual([]);
  });
});

describe("secret handling rules", () => {
  it("reads server env through getServerRuntimeSecrets, not process.env", () => {
    // On Workers, process.env is a lazily filled shim; runtime-secrets.ts
    // reads the Worker env first.
    const allowed = new Set([
      "lib/server/runtime-secrets.ts",
      // Same Worker-env-first lookup, for SITE_URL.
      "lib/seo/site-url.ts",
    ]);
    const files = listFiles(
      ["app", "components", "hooks", "lib", "i18n"],
      TS_FILE
    ).filter((f) => !allowed.has(f));
    expect(findMatches(files, PROCESS_ENV_READ)).toEqual([]);
  });

  it("keeps only placeholders in .env.example", () => {
    const real = readRepoFile(".env.example")
      .split("\n")
      .filter((line) => ENV_ASSIGNMENT.test(line))
      .filter(
        (line) => !PLACEHOLDER_VALUE.test(line.slice(line.indexOf("=") + 1))
      );
    expect(real).toEqual([]);
  });

  it("never puts allowlisted personal emails or DB URLs in wrangler.jsonc", () => {
    const wrangler = readRepoFile("wrangler.jsonc");
    expect(wrangler).not.toMatch(WRANGLER_SECRET_KEY);
    expect(wrangler).not.toMatch(POSTGRES_URL);
  });
});
