# Security

## Reporting a vulnerability

Email security@vibedev.id. Do not open a public issue.

## Secrets

Secrets live in `.env.local` (local) and Worker secrets (`bunx wrangler secret put <NAME>` or `bun run scripts/sync-wrangler-secrets.ts`). `.env.example` lists the variables local development needs. The Worker reaches Postgres through the `HYPERDRIVE` binding, so neither `DATABASE_URL` nor `DATABASE_URL_UNPOOLED` belongs in Worker secrets. `tests/unit/repo-rules/config.spec.ts` keeps `.env.example` to placeholders and `wrangler.jsonc` free of secret-like `vars` and database URLs.

## If a key leaks

1. Revoke and rotate it at the provider:
   - Postgres password on the VPS, then update the Hyperdrive config.
   - `BETTER_AUTH_SECRET`: generate a new one (signs sessions; everyone is signed out).
   - `UPLOADTHING_TOKEN`: regenerate in the UploadThing dashboard.
   - `RESEND_API_KEY`: revoke in Resend (a leaked key can send mail as `EMAIL_FROM`).
   - `OPENROUTER_API_KEY`: revoke in OpenRouter (a leaked key spends credits).
   - `GITHUB_TOKEN` (GitHub import): revoke in GitHub settings.
   - `NEW_ACCOUNT_ALLOWED_EMAILS`: personal addresses, not a credential. Replace the Worker secret if the list should change, and tell the people listed that their address was exposed.
2. Update every environment: local `.env.local`, Worker secrets, other deployments.
3. Check for misuse: Postgres logs on the VPS, and usage pages at UploadThing, Resend, OpenRouter and GitHub.
