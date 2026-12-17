import { spawnSync } from "node:child_process";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";

const siteUrl = process.env.DEPLOY_SITE_URL ?? "https://vibedeveloper.id";
const checkOnly =
  process.argv.includes("--check") || process.argv.includes("--dry-run");

const LINE_BREAK = /\r?\n/u;

/** Keys missing from the file read as `undefined`. */
function parseEnvFile(path: string): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const line of readFileSync(path, "utf8").split(LINE_BREAK)) {
    if (!line || line.startsWith("#")) {
      continue;
    }
    const i = line.indexOf("=");
    if (i < 0) {
      continue;
    }
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if (
      (value.startsWith("'") && value.endsWith("'")) ||
      (value.startsWith('"') && value.endsWith('"'))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const env = parseEnvFile(".env.local");

// The database is reached through the HYPERDRIVE binding (wrangler.jsonc),
// so DATABASE_URL is local-only and is never pushed as a Worker secret.
const secrets: Record<string, string> = {
  BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET ?? "",
  BETTER_AUTH_URL: siteUrl,
  NEXT_PUBLIC_SITE_URL: siteUrl,
  UPLOADTHING_TOKEN: env.UPLOADTHING_TOKEN ?? "",
  OPENROUTER_API_KEY: env.OPENROUTER_API_KEY ?? "",
  RESEND_API_KEY: env.RESEND_API_KEY ?? "",
  EMAIL_FROM: env.EMAIL_FROM ?? "",
};

// Optional: exact addresses (comma-separated) allowed to sign up outside the
// email domain list. Kept out of wrangler.jsonc so addresses are not committed.
if (env.NEW_ACCOUNT_ALLOWED_EMAILS) {
  secrets.NEW_ACCOUNT_ALLOWED_EMAILS = env.NEW_ACCOUNT_ALLOWED_EMAILS;
}

const requiredKeys = [
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "NEXT_PUBLIC_SITE_URL",
  "UPLOADTHING_TOKEN",
  "OPENROUTER_API_KEY",
  "RESEND_API_KEY",
  "EMAIL_FROM",
];

for (const key of requiredKeys) {
  if (!secrets[key]) {
    console.error(`Missing required secret value for ${key}`);
    process.exit(1);
  }
}

if (checkOnly) {
  console.log(
    `All ${requiredKeys.length} required Worker secrets are present locally.`
  );
  process.exit(0);
}

const tmpPath = ".wrangler-secrets.tmp.json";
writeFileSync(tmpPath, JSON.stringify(secrets));

const result = spawnSync("bunx", ["wrangler", "secret", "bulk", tmpPath], {
  stdio: "inherit",
  shell: true,
});

unlinkSync(tmpPath);
process.exit(result.status ?? 1);
