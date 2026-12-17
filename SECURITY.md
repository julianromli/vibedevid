# Security Guidelines for VibeDev ID

## Environment Variables

### Best Practices

1. **Never commit sensitive keys to version control**
   - Use `.env.local` for local development (already in `.gitignore`)
   - Use `.env.example` for documentation with placeholder values

2. **Use the current prefixes**
   - `SITE_URL` — live server/SEO site URL (the legacy name `NEXT_PUBLIC_SITE_URL` is still read as a fallback)
   - All other variables — server-only. Read them through `getServerRuntimeSecrets()` on Workers.

3. **Sensitive variables (keep secret)**
   - `DATABASE_URL` / `DATABASE_URL_UNPOOLED` — Postgres connection strings (local only)
   - `BETTER_AUTH_SECRET` — Better Auth signing secret
   - `UPLOADTHING_TOKEN` — file upload API access
   - `OPENROUTER_API_KEY` / `RESEND_API_KEY` — optional provider keys
   - `NEW_ACCOUNT_ALLOWED_EMAILS` — personal addresses; a Worker secret, never in `wrangler.jsonc`

4. **Public variables (safe to expose)**
   - `SITE_URL` / `BETTER_AUTH_URL` — website URL

### Setting Up Environment Variables

#### Local Development

1. Copy `.env.example` to `.env.local`
2. Fill in your actual values
3. Never commit `.env.local`

#### Cloudflare Workers Deployment

1. Set runtime secrets with Wrangler (never commit them):
   `bunx wrangler secret put <NAME>` or `bun run scripts/sync-wrangler-secrets.ts`
2. Required runtime keys: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`,
   `SITE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, plus upload and AI keys
   when those features are enabled
3. The Worker reaches the database through the `HYPERDRIVE` binding. Do not
   put `DATABASE_URL` or `DATABASE_URL_UNPOOLED` on the Worker. Keep them in
   local `.env.local` for scripts and schema tools.
4. The browser bundle carries no site or auth URL, so builds need no
   environment variables.

### Security Checklist

- [ ] `.env.local` is in `.gitignore`
- [ ] No real API keys in `.env.example`
- [ ] No `console.log` of sensitive tokens
- [ ] Server-only keys are read via `getServerRuntimeSecrets()`, not `process.env` on Workers
- [ ] Regular key rotation for production environments

### If Keys Are Exposed

1. **Immediately rotate the exposed keys**
   - Postgres: rotate the database password (VPS), then update the Hyperdrive config
   - Better Auth: generate a new `BETTER_AUTH_SECRET`
   - UploadThing: Dashboard → regenerate token

2. **Update all environments**
   - Local `.env.local`
   - Worker secrets
   - Any other deployments

3. **Check for unauthorized usage**
   - Review Postgres logs on the VPS
   - Check UploadThing usage statistics

## Reporting Security Issues

If you discover a security vulnerability, please email security@vibedev.id instead of using public issue trackers.
