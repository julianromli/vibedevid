# VibeDev ID

**When the Codes Meet the Vibes** 🚀

VibeDev ID adalah komunitas vibrant developer, AI enthusiasts, dan tech innovators Indonesia yang punya visi dan passion yang sama untuk bikin produk digital yang keren. Kami menghubungkan creator yang sepikiran untuk kolaborasi, belajar, dan berkembang bareng.

_Indonesia's premier community for developers, vibe coders, and AI enthusiasts. Showcase projects, collaborate, network, and level up your skills in web, mobile, and AI development._

## Features

- 🔐 **User Authentication** - Passwordless sign-in with Better Auth email OTP (one flow for sign-in and sign-up)
- 👤 **Developer Profiles** - Customizable profiles with bio, skills, and social links
- 📝 **Project Showcase** - Share dan showcase project keren lo
- 💬 **Community Interaction** - Comments, likes, dan diskusi project
- 🤝 **Networking & Collaboration** - Connect sama developer yang sepikiran
- 💬 **Join Community** - Tombol Join Community di homepage (hero dan CTA) membuka `https://wa.vibedeveloper.id`
- 📰 **Blog System** - Rich text editor dengan Novel/TipTap untuk artikel teknis
- 📊 **Views Tracking** - Session-based analytics untuk project insights
- 🗓️ **Community Calendar** - Event list at `/event/list`. `/calendar` redirects there.
- 🎉 **Events System** - Submit dan browse community events dengan approval workflow
- 💬 **Testimonials** - Unlisted `/testimonial` form, admin approve/reject/unpublish, lalu tampil di section review landing page
- 📈 **User Dashboard** - Personal dashboard untuk manage projects dan activity
- 🛠️ **Admin Dashboard** - Full admin panel dengan moderation tools
- ⌨️ **Command Palette** - Quick navigation dan search (cmdk)
- 🎬 **Vibe Videos** - Video content section untuk tutorial dan highlights
- 🌙 **Dark-first Theme** - Dark jadi tema default, light tetap bisa lewat toggle. Aturan desain ada di `tests/unit/repo-rules/design-tokens.spec.ts`.
- 🖥️ **Hero Claude Code Terminal** - Mockup hero diganti sesi Claude Code CLI (`components/brainless/blocks/claude-session.tsx`) yang dirender sebagai komponen React, bukan screenshot.
- 🌊 **Hero Water Background** - Background hero dark mode memakai efek WebGL "digital water" (`components/ui/digital-water.tsx`, renderer di `lib/digital-waves.ts`). Light mode tetap memakai grid biasa.
- 📱 **Responsive Design** - Perfect di semua device. Baseline mobile ada di `app/globals.css` (tanpa tap highlight, `touch-action: manipulation`, label kontrol nggak ke-select saat long press) dan `app/routes/__root.tsx` (`interactive-widget=resizes-content`, `theme-color` ikut tema lewat `lib/theme-script.ts`). Field teks tetap 16px kecuali pointer-nya mouse (`pointer-fine:`), bukan berdasarkan lebar layar, supaya iOS/iPad nggak zoom. Wrapper halaman pakai `min-h-svh`, bukan `min-h-screen`.
- 🏷️ **Project Categories** - Personal Web, SaaS, Landing Page, dan lainnya
- ❤️ **Like System** - Like project yang lo suka
- 🔍 **Discovery** - Filter dan cari project berdasarkan kategori
- 🖼️ **Progressive Image Loading** - Blur placeholders dengan lazy loading
- 🌍 **Internationalization** - Full support English dan Indonesia (react-i18next). Locale comes from the `vibedev_locale` cookie, not `navigator.language` (the pre-rename `NEXT_LOCALE` cookie is still read as a fallback; the request middleware rewrites it to `vibedev_locale` and expires it on the next page response). The resolved locale is also written into SSR HTML (`window.__VIBEDEV_LOCALE__`) so the client bundle matches the first paint without waiting for a client `beforeLoad`. The navbar language switcher writes the cookie and reloads. Client navigations never call the server for the locale; it is resolved once during SSR. The request middleware only sets the locale cookie when its value changes. Without a cookie (or `/en` prefix) every page defaults to `id`; `Accept-Language` is ignored so the cookie always matches the language the first page rendered.
- 📱 **In-app browsers** - Public pages load without the blank TanStack "Something went wrong!" screen. Route errors show a recovery page (reload / back to home). The leftover Next.js service worker is unregistered on purpose; `/sw.js` is an uninstall shim so already-installed clients drop it.
- 🛡️ **Spam Protection** - Email domain whitelist dan bot protection
- 📊 **Analytics Dashboard** - Charts dan data visualization (recharts)
- ❓ **FAQ System** - Frequently asked questions management
- 🚨 **Content Moderation** - Report dan moderation system
- 🔎 **SEO** - SSR meta/Open Graph, JSON-LD, dynamic sitemap, robots.txt, canonical, dan `noindex` di halaman privat

## Tech Stack

- **Framework**: TanStack Start (Vite + Nitro) with `@tanstack/react-router` file-based routing
- **Build/Dev**: Vite 8 + Nitro server output
- **Language**: TypeScript 5.x
- **Database**: Self-hosted Postgres 17 in Jakarta via Cloudflare Hyperdrive (Drizzle ORM). See [Database (Postgres)](#database-postgres).
- **Authentication**: Better Auth (`/api/auth/*`) with email OTP only. New accounts claim a username at `/user/onboarding`
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI + shadcn/ui (50+ components)
- **Animations**: CSS only, no animation library. `components/ui/motion-wrapper.tsx` (`ScrollReveal`, `StaggerContainer`/`StaggerItem`, `ScaleIn`) renders plain elements with `tw-animate-css` entrance classes, so server HTML is never hidden while waiting for JS. Below-the-fold reveals use scroll-driven animations (`animation-timeline: view()`) where the browser supports them and stay visible elsewhere. The FAQ is a native exclusive `<details name="faq">` accordion. shadcn primitives (dialog, sheet, dropdown, select, tooltip) animate via `data-[state]` + `tw-animate-css` classes. Everything respects `prefers-reduced-motion` through `motion-reduce:`/`motion-safe:` variants
- **Rich Text**: Novel + TipTap
- **Icons**: Lucide React + LobeHub Icons; brand logos lucide no longer ships (GitHub, X, Instagram, Threads, YouTube) live in `components/icons/brand-icons.tsx`
- **Internationalization**: react-i18next
- **Validation**: Zod
- **AI Integration**: AI SDK + OpenRouter Provider
- **File Uploads**: UploadThing
- **Command Palette**: cmdk
- **Charts**: Recharts
- **Dates**: `Intl.DateTimeFormat` in the app locale (`lib/date-format.ts`)
- **Testing**: Vitest (unit)
- **Code Quality**: [Ultracite](https://docs.ultracite.ai) on Biome (lint + format), config in `biome.jsonc`
- **Hosting**: Cloudflare Workers (Nitro `cloudflare_module` preset)
- **Toast**: Sonner

> Note: this app was migrated from Next.js 16 App Router to TanStack Start. Some `app/` subfolders still use Next.js-style names (`page.tsx`, `[slug]`, `(admin)`) but are now plain view/component modules imported by route files in `app/routes/`. A full rename of those folders is high-churn with little runtime benefit, so they stay as live view modules.

### Leftovers we keep on purpose

| Leftover                                               | Why it stays                                                                                |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `NEXT_LOCALE` cookie (read-only fallback)              | Renamed to `vibedev_locale`. Read once and expired so visitors keep their language.         |
| `NEXT_PUBLIC_SITE_URL` (read-only fallback)            | Renamed to `SITE_URL`. Read until the Worker secret is re-synced; then delete the old one.  |
| `next-themes`                                          | Theme library. It is not the Next.js framework.                                             |
| `public/sw.js` + root unregister script                | Uninstall shim for the old Next.js service worker. Already-installed clients still need it. |
| Next-named folders under `app/` (except `app/routes/`) | Live view modules. Routes import them.                                                      |

### Routing and data loading

- **Current user and locale** come from the root route's `beforeLoad` (`app/routes/__root.tsx`) as `context.currentUser` / `context.locale`. On the client, navigations reuse the user already in the root match and do not call the server. After anything that changes auth or the signed-in user's profile, call `await router.invalidate()`: that is the signal to fetch the user again. Child `beforeLoad`/loaders read `context.currentUser` instead of calling `getCurrentUser()` again, and sign-in gates are `beforeLoad` redirects (for example `/project/submit`, the blog editor, `/dashboard/posts`, the admin dashboard). Server actions still run their own guards.
- **`<Navbar>`** reads the user itself (`useCurrentUser()`); pages do not pass user props.
- **Preloading**: links preload on hover/touch (`defaultPreload: "intent"` in `app/router.tsx`).
- **Search params are the state** for filters, sorting, tabs, and pagination, validated with zod in each route's `validateSearch`: `/project/list?sort=`, `/blog?page=` (24 posts per page), `/dashboard/posts?status=all|published|draft|archived&page=`, `/event/list?category=&location=&sort=&view=`, `/dashboard?tab=…&page=…&days=…`.
- **Admin dashboard** boards (including Overview and Analytics) load in the route loader, and analytics aggregate in SQL. Homepage videos are managed at `/dashboard?tab=videos` (admins and moderators); the old `/admin` page and `/api/vibe-videos*` endpoints are gone.
- **Blog posts** are rendered to sanitized HTML once on the server (`lib/blog-utils.ts`, text and attributes escaped); the post page does not ship DOMPurify.
- **Project favicons** are never fetched by the server: a project stores the favicon URL the author typed, or a Google s2 favicon URL for its website.
- **Views** for projects and blog posts are recorded by one helper, `lib/server/views.ts` (one row per session per day, bots skipped).

## Getting Started

This path is for a local clone. You apply the schema to **your own** Postgres database, then load demo rows. Do not point `.env.local` at production.

### Prerequisites

- Node.js 18+ or **Bun** (recommended)
- [Vite+](https://viteplus.dev/) (`vp` CLI) — this project uses the Vite+ unified toolchain
- A Postgres 15+ database of your own (Docker, local install, or a free hosted one). Never the production database.

UploadThing, Resend, and OpenRouter are optional locally. Without Resend, the sign-in code prints in the server log, so you can log in with seed email accounts without any email keys.

### Installation

1. Clone the repository:

```bash
git clone https://github.com/julianromli/vibedevid.git
cd vibedevid
```

2. Install dependencies:

```bash
vp install
```

> Vite+ ships `vite`/`vitest` in `devDependencies` as npm aliases to `@voidzero-dev/vite-plus-core` / `@voidzero-dev/vite-plus-test`, and the `overrides` field in `package.json` pins both to those same alias specs. The `vitest` override **must match the `devDependencies.vitest` spec exactly** (i.e. the `npm:@voidzero-dev/vite-plus-test@latest` alias, not a plain version like `4.1.9`). Bun tolerates a mismatch, but npm/`npx` (used by `npx wrangler deploy` on Cloudflare) rejects it with `EOVERRIDE: Override for vitest conflicts with direct dependency`. If you upgrade `vite-plus` and `vp install` changes the alias, re-sync `overrides.vitest` to match `devDependencies.vitest`. Do **not** route this pin through a `catalog:` reference.

3. Start a Postgres database. With Docker:

```bash
docker run -d --name vibedevid-db -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:17
```

4. Copy env and set the required local values:

```bash
cp .env.example .env.local
```

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres
BETTER_AUTH_SECRET=replace-with-openssl-rand-base64-32
BETTER_AUTH_URL=http://localhost:3000
SITE_URL=http://localhost:3000
```

Keep `SITE_URL` and `BETTER_AUTH_URL` on localhost. The seed script refuses `vibedeveloper.id` and `vibedevid.com`. It also refuses a database that already has a non-seed user. That guard stops demo rows from landing on production again.

5. Apply the schema and load demo data:

```bash
bun run db:setup
```

This runs `migrate:schema` then `db:seed`. You can run the steps apart:

```bash
bun run migrate:schema
bun run db:seed
# bun run db:seed -- --reset   # delete seed-owned rows, then insert again
bun run db:purge-seed         # delete demo rows only; real content stays
```

`db:seed` is idempotent. It upserts seed rows only and does not wipe rows you create after that. If demo seed rows were loaded into a database, `bun run db:purge-seed` against that database deletes only those rows (seed accounts, `seed-*` slugs, the "Community highlight" videos, and the Ayu Pratama / Bimo Santoso testimonials). It is a one-off script (`scripts/seed/purge.ts`); the Worker no longer purges on startup.

6. Start the app:

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) and go to `/user/auth`. Sign-in and sign-up are one flow:

1. Enter an email. A 6-digit code is sent (valid 10 minutes, 5 attempts, 60s resend cooldown).
2. Enter the code. Without Resend, the code prints in the server log on a line that starts with `[auth]`.
3. A new account picks a username at `/user/onboarding` before it can use the site.

New accounts must use an allowed email domain (Gmail, Yahoo, Outlook/Hotmail/Live; see `lib/auth/email-domain.ts`). Existing accounts can sign in with any domain.

### Local seed accounts

Seed accounts have no password. Sign in with the email and the code from the server log.

| Role      | Email                      | Profile            |
| --------- | -------------------------- | ------------------ |
| Admin     | `seed.admin@gmail.com`     | `/seedadmin`       |
| Moderator | `seed.moderator@gmail.com` | `/seedmoderator`   |
| Member    | `seed.sarah@gmail.com`     | `/sarahchen`       |
| Member    | `seed.marcus@gmail.com`    | `/marcusrodriguez` |

Admin dashboard: [http://localhost:3000/dashboard](http://localhost:3000/dashboard).

The seed includes categories, projects, published and draft posts, comments, likes, events (including one pending), FAQs, vibe videos, testimonials, and one comment report. Images use files in `public/optimized/`, so UploadThing is not required to browse.

## Commands

```bash
# Install dependencies
vp install

# Apply schema + demo rows to your local Postgres database
bun run db:setup
bun run db:seed
bun run db:seed -- --reset
bun run db:purge-seed

# Development server (vite dev, port 3000)
bun run dev

# Build for production (vite build — Nitro server output in .output/)
# Pre-generates responsive AVIF/WebP image variants via scripts/optimize-images.mjs first.
# Needs the sharp build-time dep (devDependency). sharp does not run in the Worker.
bun run build

# Regenerate optimized image variants only (public/optimized/). Needs sharp.
bun run optimize:images

# Recompress existing UploadThing project/video images (dry run by default;
# add --apply to write). Needs DATABASE_URL + UPLOADTHING_TOKEN.
bun run backfill:images

# Preview the production build locally (vp preview)
bun run start

# Type checking
bun run typecheck   # tsc --noEmit

# Linting & formatting (Ultracite + Biome)
bun run lint        # ultracite check (full repo, same as CI)
bun run lint:fix    # ultracite fix (safe fixes + formatting); alias: bun run format

# Unit tests (Vitest)
bun run test
bun run test:watch

```

## Environment Variables

| Variable                     | Description                                                                                  | Required for local |
| ---------------------------- | -------------------------------------------------------------------------------------------- | ------------------ |
| `DATABASE_URL`               | Postgres URL for the app (local dev, scripts, tests)                                         | Yes                |
| `DATABASE_URL_UNPOOLED`      | Direct URL for schema tools, if your host has a separate one                                 | Optional           |
| `BETTER_AUTH_SECRET`         | Random secret for Better Auth (min 32 chars)                                                 | Yes                |
| `BETTER_AUTH_URL`            | Public app URL for auth callbacks                                                            | Yes                |
| `SITE_URL`                   | Canonical site URL (server + SEO). Legacy `NEXT_PUBLIC_SITE_URL` is still read as a fallback | Yes                |
| `UPLOADTHING_TOKEN`          | UploadThing API token (uploads only)                                                         | Optional           |
| `OPENROUTER_API_KEY`         | AI blog features                                                                             | Optional           |
| `RESEND_API_KEY`             | Resend API key for sign-in codes (required in production)                                    | Optional           |
| `EMAIL_FROM`                 | Verified Resend sender (required in production)                                              | Optional           |
| `NEW_ACCOUNT_ALLOWED_EMAILS` | Exact emails (comma-separated) allowed to sign up outside the domain list                    | Optional           |

## Deployment (Cloudflare Workers)

The app deploys to Cloudflare Workers using the Nitro `cloudflare_module` preset
(configured in `vite.config.ts`) plus `wrangler.jsonc` at the repo root.
Production site: [https://vibedeveloper.id](https://vibedeveloper.id).
`www.vibedeveloper.id`, `vibedevid.com`, and `www.vibedevid.com` 301 to the
apex. Canonical tags, `robots.txt` (`Host` + `Sitemap`), and `/sitemap.xml`
always use `https://vibedeveloper.id`, even if a Worker secret still holds the
old domain.

Wrangler uploads Nitro's server modules unchanged (`no_bundle: true` in
`wrangler.jsonc`). Do not let Wrangler re-bundle them: esbuild then adds
`__name()` calls to code that is sent to the browser as `fn.toString()` (this
broke the old next-themes inline script with `__name is not defined`).

The theme is set before first paint by a plain-string script at the top of
`<head>` (`lib/theme-script.ts`). It uses the same storage key (`theme`) and
default (`dark`) as next-themes. The next-themes `<body>` script is rendered
inert (`type="text/plain"`), so it does not run twice.

Deploys run in **Cloudflare Workers Builds**, connected to this repo:

| Branch    | Build command   | Deploy command                                   |
| --------- | --------------- | ------------------------------------------------ |
| `main`    | `bun run build` | `npx wrangler deploy` (production)               |
| any other | `bun run build` | `npx wrangler versions upload` (preview version) |

The build needs no environment variables. The browser bundle holds no site URL:
the auth client calls `/api/auth` on the origin the page was loaded from, so
production, preview URLs, and localhost each sign in on their own origin. The
server reads the site URL at runtime from the `SITE_URL` Worker secret (falling back to the legacy `NEXT_PUBLIC_SITE_URL`).

`tests/unit/scripts/deploy-config.spec.ts` fails if `no_bundle` is turned off, or if
`overrides.vite` / `overrides.vitest` stop matching their `devDependencies` specs
(npm in Workers Builds rejects a mismatch with `EOVERRIDE`).

Manual deploy from a local machine, if Workers Builds is unavailable:

```bash
bun run build
bunx wrangler dev                            # optional: Workers runtime preview (.dev.vars)
bun run scripts/sync-wrangler-secrets.ts     # reads .env.local → wrangler secret bulk
bunx wrangler deploy
```

Notes:

- `compatibility_flags: ["nodejs_compat"]` and compatibility date `2024-09-19`
  (required for Workers Static Assets) are set in `wrangler.jsonc`.
- Server-only secrets must be read via `getServerRuntimeSecrets()`
  (`lib/server/runtime-secrets.ts`), not `process.env` directly. On Workers,
  bindings are exposed on `globalThis.__env__` per request.
- Worker secrets (runtime): `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SITE_URL`, `UPLOADTHING_TOKEN`, `OPENROUTER_API_KEY`,
  `RESEND_API_KEY`, and `EMAIL_FROM` (sign-in fails with 503 without the last
  two; the `EMAIL_FROM` domain must be verified in Resend). Optional:
  `NEW_ACCOUNT_ALLOWED_EMAILS`, exact addresses (comma-separated) that may sign up
  outside the email domain list. It is a secret so addresses stay out of the repo.
  The Worker reaches the database through
  the `HYPERDRIVE` binding, so do not put `DATABASE_URL` or `DATABASE_URL_UNPOOLED` on the Worker.
  Keep them in local `.env.local` for scripts and schema tools.
- For `wrangler dev`, create a gitignored `.dev.vars` file with the same keys.
- Email OTP rollout uses two migrations. Apply
  `scripts/migrations/09_email_otp_onboarding.sql` before deploying: it adds
  `users.username_claimed_at` and backfills existing users, and is safe with the old
  app running. Apply `10_email_otp_signup_trigger.sql` right after the deploy (or run
  `bun run migrate:schema`, which applies every file): it gives new accounts a
  temporary `u_…` username, which the old signup form would not expect.
- `scripts/cleanup-legacy-auth-accounts.ts` reports leftover password/OAuth
  `account` rows (dry run by default). See the script header before using `--apply`.
- After deploy, set Worker secrets `SITE_URL` and `BETTER_AUTH_URL`
  to `https://vibedeveloper.id`. Point `vibedevid.com` DNS at this Worker (or a
  registrar 301) so the old host is not a separate Apache site.
- In Cloudflare, allow verified Googlebot to fetch HTML, `/robots.txt`, and
  `/sitemap.xml`. A curl from a non-Google IP can receive a challenge even
  when the user-agent string says Googlebot. Confirm the real crawler in
  Cloudflare security events before you treat that challenge as a block.
- Remove secrets the app no longer reads from the Worker (for example old Supabase, OAuth, or `VITE_*` values).

## Database (Postgres)

Production data is self-hosted Postgres 17 on a VPS in Jakarta
(`db.vibedeveloper.id`, behind Cloudflare Tunnel + Access). All server
reads and writes go through Drizzle `getDb()` plus Better Auth checks
(`requireUser`, `requireAdminUser`, `requireStaffUser` in `lib/server/auth.ts`).

- **App / Workers** connect through the `HYPERDRIVE` binding (`wrangler.jsonc`,
  caching off so reads see writes), with `drizzle-orm/postgres-js`. `getDb()` and `getAuth()`
  build one client per request (Workers cannot reuse sockets across requests). When
  no binding exists (local `bun run dev`, scripts, tests) they use `DATABASE_URL`.
  The Worker runs next to the database (`placement.region` = `gcp:asia-southeast2`).
- **Local development** works with any Postgres 15+ (Docker, a local install, or a
  free hosted database). Do not point `.env.local` at production.
- **Schema tools** use `DATABASE_URL_UNPOOLED` when it is set, else `DATABASE_URL`.
  Set it only if your host gives a separate direct (non-pooled) URL. `drizzle.config.ts`,
  `bun run migrate:schema`, and `bun run db:seed` read it.
- **Migrations** — `bun run migrate:schema` (`scripts/migrate.ts`) applies every
  file in `scripts/migrations/` in name order on each run. Nothing records which
  files ran, so every file must be idempotent. Add `--dry-run` to list the files.
- **Local demo data** — `bun run db:seed` upserts seed-owned rows (users, projects,
  posts, events, and related tables). It refuses `vibedeveloper.id` and
  `vibedevid.com` site URLs, and it refuses a database that already has a
  non-seed user. Use `--reset` to delete seed-owned rows and insert them again.
  `bun run db:purge-seed` deletes demo rows and leaves real content.
- **Harden migration** `scripts/migrations/03_harden_schema.sql` runs after
  `01_schema.sql`. It is idempotent. It adds unique likes and post slugs, parent
  XOR checks, extra indexes, expired session/verification cleanup, and drops
  `supabase_auth_staging`.
- **Migrations 11–12** (apply with `bun run migrate:schema`):
  `11_drop_migration_checkpoints.sql` drops the unused `_migration_checkpoints`
  table; `12_post_view_dedupe.sql` removes duplicate blog post views and adds the
  one-view-per-session-per-day unique index for posts.
- **Rate limits** (`lib/server/rate-limit.ts`) are one atomic
  `INSERT … ON CONFLICT DO UPDATE … RETURNING`, so concurrent requests cannot both
  slip past the limit. Each window starts at the first request (not a clock-aligned
  bucket). OTP, testimonial, and other limits all share this one limiter.
- **Profiles** — the `trg_create_profile_for_auth_user` trigger (migration 10)
  creates the `users` row for every auth user; the app no longer repairs missing
  profiles at request time, so that migration is required.
- **Homepage cache** (`lib/server/short-ttl-cache.ts`) stores active categories
  and home vibe videos for 5 minutes (Cloudflare Cache API on Workers, memory
  locally). Vibe-video mutations (dashboard "Homepage videos" tab, server
  functions in `lib/actions/admin/vibe-videos.ts`) clear the video cache key.
- **Auth cleanup** — `getServerSession` deletes expired `session` and
  `verification` rows at most once per isolate every 10 minutes.
- **History** — the app moved from Supabase to Neon to self-hosted Postgres. The
  one-time Supabase import and its docs were removed (still in git history).

Do not commit connection strings.

## Contributing

Kami welcome kontribusi dari semua developer! 🎉

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Test thoroughly
5. Commit your changes (`git commit -m 'feat: Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Submit a pull request

### Development Guidelines

- Follow TypeScript strict mode
- Use Tailwind CSS for styling
- The pre-commit hook (`vp staged`) runs `ultracite fix` on staged files; the commit fails while lint errors remain
- CI runs `bun run lint`, `bun run typecheck`, and `bun run test` (with a Postgres 17 service, so every migration is applied twice to prove it is idempotent)
- Repo rules are tests in `tests/unit/repo-rules/`, not prose: an auth guard before every write (public writes are a short allowlist, each with a checked abuse guard), the suspended-account check before member writes (exceptions listed in the test), the client/server import boundary, design tokens and button variants (a delete confirm is `<AlertDialogAction variant="destructive">`), i18n for UI copy, a spec that calls every server action (ratchet), migrations, secrets, and root docs that only name paths that exist. The migration test needs a throwaway database: `MIGRATION_TEST_DATABASE_URL=postgres://... bun run test`
- Old violations are grandfathered in `tests/unit/repo-rules/baselines/*.json`. Counts may only shrink: after fixing some, run `UPDATE_RATCHETS=1 bun run test`. CI runs `scripts/check-ratchets.ts` on pull requests and fails when a baseline grows against the base branch
- Write descriptive commit messages (Conventional Commits)
- Test your changes on both desktop and mobile
- Maintain the informal but professional Indonesian tone in UI copy

## License

This project is licensed under the MIT License.

Third-party: `components/brainless/` is copied from [brainless](https://github.com/theswerd/brainless) by Ben Swerdlow (MIT, see `components/brainless/LICENSE`) and is excluded from Biome. `lib/digital-waves.ts` is a TypeScript port of [claude-code-water](https://github.com/traddmccorkle/claude-code-water) by Tradd McCorkle (MIT, notice kept in the file header). The hero water canvas draws with Geist Mono from `@fontsource-variable/geist-mono` (SIL Open Font License 1.1).

---

Built with ❤️ by VibeDev ID Community
