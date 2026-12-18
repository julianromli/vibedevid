# Security

## Reporting a vulnerability

Email security@vibedev.id. Do not open a public issue.

## Secrets

Secrets live in `.env.local` (local) and Worker secrets (`bunx wrangler secret put <NAME>` or `bun run scripts/sync-wrangler-secrets.ts`). `.env.example` lists every variable. The Worker reaches Postgres through the `HYPERDRIVE` binding, so `DATABASE_URL` stays local. Tests in `tests/unit/repo-rules/config.spec.ts` keep real values out of `.env.example` and `wrangler.jsonc`.

## If a key leaks

1. Rotate it: Postgres password on the VPS (then update the Hyperdrive config), a new `BETTER_AUTH_SECRET`, or a new UploadThing token from its dashboard.
2. Update every environment: local `.env.local`, Worker secrets, other deployments.
3. Check for misuse: Postgres logs on the VPS, UploadThing usage.
