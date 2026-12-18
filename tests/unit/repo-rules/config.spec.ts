import ts from "typescript";
import { describe, expect, it } from "vite-plus/test";
import { listFiles, readRepoFile, TS_FILE } from "./source-files";

/** Rules that used to be prose in AGENTS.md and SECURITY.md. */

const RULE_OFF = /:\s*"off"/u;
// dotenv: optional `export`, spaces around `=`, optional matching quotes.
const ENV_ASSIGNMENT =
  /^\s*(?:export\s+)?(?<key>[A-Za-z_][A-Za-z0-9_]*)\s*=\s*(?<q>["']?)(?<value>.*?)\k<q>\s*(?:#.*)?$/u;
/** Exact template shapes allowed as values in .env.example. */
const PLACEHOLDER_VALUE =
  /^(?:|https?:\/\/localhost(?::\d+)?\/?|postgres(?:ql)?:\/\/postgres:postgres@localhost:\d+\/\w+|your_[a-z0-9_]+|<[^<>]+>)$/u;
const SECRET_LIKE_KEY =
  /SECRET|TOKEN|PASSWORD|API_KEY|DATABASE_URL|ALLOWED_EMAILS/u;
const POSTGRES_URL = /postgres(?:ql)?:\/\//u;
const JSONC_COMMENT_OR_STRING =
  /(?<str>"(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//gu;
const TRAILING_COMMA = /,(?<closer>\s*[}\]])/gu;

function parseJsonc(text: string): unknown {
  return JSON.parse(
    text
      .replace(
        JSONC_COMMENT_OR_STRING,
        (_, str: string | undefined) => str ?? ""
      )
      .replace(TRAILING_COMMA, "$<closer>")
  );
}

function isProcessEnv(node: ts.Node): boolean {
  return (
    ts.isPropertyAccessExpression(node) &&
    node.name.text === "env" &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "process"
  );
}

/** `process.env` uses other than reading `process.env.NODE_ENV`. */
function processEnvReads(file: string): string[] {
  const sf = ts.createSourceFile(
    file,
    readRepoFile(file),
    ts.ScriptTarget.Latest,
    true
  );
  const hits: string[] = [];
  const visit = (node: ts.Node) => {
    if (isProcessEnv(node)) {
      const { parent } = node;
      const readsNodeEnv =
        ts.isPropertyAccessExpression(parent) &&
        parent.expression === node &&
        parent.name.text === "NODE_ENV";
      if (!readsNodeEnv) {
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        hits.push(`${file}:${line + 1}: ${parent.getText(sf).slice(0, 60)}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return hits;
}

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
    // reads the Worker env first. NODE_ENV is replaced at build time.
    const allowed = new Set([
      "lib/server/runtime-secrets.ts",
      // Same Worker-env-first lookup, for SITE_URL.
      "lib/seo/site-url.ts",
    ]);
    const files = listFiles(
      ["app", "components", "hooks", "lib", "i18n"],
      TS_FILE
    ).filter((f) => !allowed.has(f));
    expect(files.flatMap(processEnvReads)).toEqual([]);
  });

  it("keeps only placeholders in .env.example", () => {
    const real = readRepoFile(".env.example")
      .split("\n")
      .map((line) => line.match(ENV_ASSIGNMENT)?.groups)
      .filter((g) => g !== undefined)
      .filter((g) => !PLACEHOLDER_VALUE.test(g.value ?? ""))
      .map((g) => g.key);
    // Use an empty value, a localhost URL, your_<name>, or <description>.
    expect(real).toEqual([]);
  });

  it("puts no secret-like keys or database URLs in wrangler.jsonc", () => {
    const text = readRepoFile("wrangler.jsonc");
    const config = parseJsonc(text) as { vars?: Record<string, unknown> };
    // Secrets go through `wrangler secret put`; the DB goes through HYPERDRIVE.
    expect(
      Object.keys(config.vars ?? {}).filter((k) => SECRET_LIKE_KEY.test(k))
    ).toEqual([]);
    expect(text).not.toMatch(POSTGRES_URL);
  });
});
