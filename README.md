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
- 🌙 **Dark-first Theme** - Dark jadi tema default, light tetap bisa lewat toggle. Design system (token, tema, varian komponen) ada di [DESIGN.md](DESIGN.md).
- 🖥️ **Hero Claude Code Terminal** - Mockup hero diganti sesi Claude Code CLI (`components/brainless/blocks/claude-session.tsx`) yang dirender sebagai komponen React, bukan screenshot.
- 🌊 **Hero Water Background** - Background hero dark mode memakai efek WebGL "digital water" (`components/ui/digital-water.tsx`, renderer di `lib/digital-waves.ts`). Light mode tetap memakai grid biasa.
- 📱 **Responsive Design** - Perfect di semua device
- 🏷️ **Project Categories** - Personal Web, SaaS, Landing Page, dan lainnya
- ❤️ **Like System** - Like project yang lo suka
- 🔍 **Discovery** - Filter dan cari project berdasarkan kategori
- 🖼️ **Progressive Image Loading** - Blur placeholders dengan lazy loading
- 🌍 **Internationalization** - Full support English dan Indonesia (react-i18next). Locale comes from the `vibedev_locale` cookie, not `navigator.language` (the pre-rename `NEXT_LOCALE` cookie is still read as a fallback; the request middleware rewrites it to `vibedev_locale` and expires it on the next page response). The resolved locale is also written into SSR HTML (`window.__VIBEDEV_LOCALE__`) so the client bundle matches the first paint without waiting for a client `beforeLoad`. The navbar language switcher writes the cookie and reloads. Without a cookie (or `/en` prefix) every page defaults to `id`; `Accept-Language` is ignored so the cookie always matches the language the first page rendered.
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
- **Animations**: Motion (Framer Motion) — shared scroll-reveal primitives in `components/ui/motion-wrapper.tsx` (`ScrollReveal`, `StaggerContainer`/`StaggerItem`, `ScaleIn`) applied across the landing page and the `/project/list`, `/blog`, `/event/list`, and `/[username]` profile pages (header/stats entrance reveal, staggered project/blog card grids, scaled tab-content reveals); Radix dropdown menus (e.g. avatar menu) and the FAQ accordion animate open/close via Framer Motion, all with `prefers-reduced-motion` support. shadcn primitives (dialog, sheet, dropdown, select, tooltip) use `tw-animate-css` (`@import` in `app/globals.css`) for their `animate-in`/`animate-out` enter/exit classes
- **Rich Text**: Novel + TipTap
- **Icons**: Lucide React + Tabler Icons + LobeHub Icons
- **Internationalization**: react-i18next
- **Validation**: Zod
- **AI Integration**: AI SDK + OpenRouter Provider
- **File Uploads**: UploadThing
- **Command Palette**: cmdk
- **Charts**: Recharts
- **Dates**: date-fns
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
(`requireUser`, `requireAdminOrModeratorUser`).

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
  `bun run db:purge-seed` deletes demo rows and leaves real content. The
  production Worker also runs that delete once per isolate when the request
  host is `vibedeveloper.id`.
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
  slip past the limit.
- **Homepage cache** (`lib/server/short-ttl-cache.ts`) stores active categories
  and home vibe videos for 5 minutes (Cloudflare Cache API on Workers, memory
  locally). Admin vibe-video mutations clear the video cache key.
- **Auth cleanup** — `getServerSession` deletes expired `session` and
  `verification` rows at most once per isolate every 10 minutes.
- **History** — the app moved from Supabase to Neon to self-hosted Postgres. The
  one-time Supabase import is archived in [docs/archive/neon-better-auth.md](docs/archive/neon-better-auth.md);
  its scripts were removed (still in git history).

Do not commit connection strings.

## Database Schema

### Core Tables

**users** - Extended auth profiles with role system (0=admin, 1=moderator, 2=user), social links, bio, and location

**projects** - Project showcase with slug-based URLs for SEO, tags, and category

**project_upload_files** - Ledger of project screenshots (`key`, `user_id`, `url`, `project_id`). A signed-in user can save or delete an UploadThing key only when this row says they uploaded it. Public project reads do not include keys. Apply `scripts/migrations/05_project_upload_files.sql` with `bun run migrate:schema` before deploying the upload-authorization change. Existing project rows keep their current images; only new uploads need a ledger row.

**rate_limit_buckets** - Fixed-window counters for guest comments (5 per 10 minutes per IP) and GitHub import (20 per hour per signed-in user). Apply `scripts/migrations/07_rate_limit_buckets.sql` with `bun run migrate:schema`. If the table is missing, those routes use an in-memory limit inside the current Worker isolate instead of failing. No extra Redis or Upstash env vars.

Home and `/project/list` keep the category and sort in the `filter` and `sort` search params. "Load more" asks for the next page of 18. A failed load shows an error instead of a blank grid. Deleting a project deletes that one row; comments, likes, and views are removed by the foreign-key cascade.

Each card on the home grid and `/project/list` shows the view total from the `views` table. That total is a `count(*)` subquery in the same page query as the project rows. Top and Trending still rank by likes. The lookup uses `idx_views_project_id`. No new migration is required.

Project list indexes: `scripts/migrations/08_project_list_indexes.sql` (`created_at`, and `category` + `created_at`). Apply with `bun run migrate:schema`. A profile that has more than the 10 shown projects links to `/project/list?author=<username>`. Category badges on a profile use the category display name.

**comments** - Unified comments for Blog and Projects. XOR check: exactly one parent.

**likes** - User likes. Unique per `(user_id, project_id)` or `(user_id, post_id)`. XOR check: exactly one parent.

**views** - Session-based views tracking. A project page records one row per browser session per calendar day (`scripts/migrations/06_project_view_dedupe.sql`, apply with `bun run migrate:schema`). Crawler user agents are skipped. XOR check: exactly one parent.

**posts** - Blog posts with rich text content (JSON), featured flag, read time, unique `slug`

**post_tags** - Blog tag categorization

**blog_post_tags** - Many-to-many relationship between posts and tags

**events** - Community events with approval workflow, status (upcoming/past), location details

**categories** - Project categories with icon and color

**faqs** - FAQ content with sort order and active status

**blog_reports** - Comment/report moderation system

**vibe_videos** - Video content for tutorials and highlights. The homepage video section only renders when this table has rows (no placeholder videos)

### Security

- Authorization enforced in application code (Drizzle queries + `requireUser` /
  `requireAdminOrModeratorUser`) — no database row-level security
- Authenticated insert/update untuk data milik user sendiri
- Guest comments diizinkan dengan `author_name` field, hanya di project (blog post wajib login dan harus `published`; dicek di server, bukan hanya UI)
- Admin/moderator role diperlukan untuk moderation
- Akun yang di-suspend tidak bisa membuat/mengubah konten (project, blog post, event, komentar, report, profil, like) — semua lewat `mutationBlockReason`
- `/api/ai/completion` wajib login, cek suspend, rate limit 30/jam per user, prompt maks 8.000 karakter
- `/api/youtube` (metadata video untuk admin video manager) hanya untuk admin/moderator
- `redirectTo` divalidasi `getSafeRedirectPath` (`lib/auth/redirect-path.ts`): hanya path same-origin, menolak `//`, backslash, dan karakter kontrol (tab/newline yang dibuang URL parser)
- Email domain whitelist untuk registration
- Upload (project, blog, avatar) hanya JPEG/PNG/WebP, isi file dicek (magic bytes), dan akun suspend ditolak (`lib/uploadthing.ts`)
- Profil yang belum menyelesaikan onboarding (`username_claimed_at` kosong) atau di-suspend tampil 404 dan tidak masuk `sitemap.xml`
- Input event submission dan admin post update divalidasi zod di server
- Tag blog: satu aturan slug (`lib/tags.ts`, "Next.js" → `next-js`), dedupe, maks 10 tag × 1–40 karakter, disimpan dalam transaksi bersama post

## Project Structure

```
├── app/
│   ├── routes/             # TanStack Router file-based routes (source of truth)
│   │   ├── __root.tsx      # Root layout, head/meta, providers
│   │   ├── index.tsx       # Homepage
│   │   ├── $username.tsx   # Dynamic user profile pages (skips reserved slugs)
│   │   ├── testimonial.tsx # Unlisted public testimonial form
│   │   ├── project.list.tsx / project.$slug.tsx / project.submit.tsx
│   │   ├── blog.tsx (layout) / blog.index.tsx / blog.$slug.tsx / blog.editor*.tsx
│   │   ├── event.list.tsx / event.$slug.tsx
│   │   ├── _admin/         # Protected admin route group (role-gated layout)
│   │   ├── admin.tsx       # Standalone admin page (role-gated via beforeLoad)
│   │   └── api/            # API route handlers (server.handlers blocks)
│   ├── routeTree.gen.ts    # Generated route tree (do not hand-edit)
│   ├── router.tsx          # Router factory
│   ├── start.ts            # TanStack Start instance + request middleware
│   └── <feature>/          # Legacy Next.js-named folders, now view/component
│                           #   modules imported by routes (blog, project,
│                           #   event, [username], (admin), user/auth, ...)
├── components/
│   ├── logo.tsx            # VibeDev V mark (currentColor SVG for small wells)
│   ├── ui/                 # 50+ shadcn/ui components
│   ├── sections/           # Page sections (hero, showcase, faq)
│   ├── blog/               # Blog-specific components
│   ├── project/            # Project-specific components
│   ├── admin-panel/        # Admin dashboard components
│   ├── event/              # Event-specific components
│   └── profile/            # Profile-specific components
├── hooks/                  # Custom React hooks
├── lib/
│   ├── actions/            # Server data/mutations + *.functions.ts (createServerFn)
│   │                       #   rule: foo.functions.ts wraps ONLY foo.ts or its
│   │                       #   read partner in lib/server/
│   │                       #   Dashboard client boards import *.functions.ts only.
│   │                       #   Direct imports of action modules pull
│   │                       #   @tanstack/react-start/server into the browser
│   │                       #   chunk and throw AsyncLocalStorage is not a constructor.
│   ├── db/                 # Drizzle schema + `getDb()` (postgres.js via Hyperdrive)
│   ├── auth/               # Better Auth server/client config
│   ├── server/             # Server-only utilities (auth, runtime secrets,
│   │                       #   short-ttl-cache.ts);
│   │                       #   public read modules: project-public.ts,
│   │                       #   blog-public.ts (list + detail reads)
│   ├── routes/             # Route helpers (server locale/translations)
│   │                       #   locale: lib/locale.ts owns registry + cookie
│   ├── uploadthing.ts      # UploadThing server router
│   ├── uploadthing-client.ts   # Client upload helpers
│   ├── uploadthing-router.ts   # Client-safe router types
│   └── ai/                 # AI integration (OpenRouter)
├── i18n/                   # react-i18next config (index.ts)
├── types/                  # TypeScript type definitions
├── scripts/                # migrate.ts + scripts/migrations/*.sql, seed, deploy helpers
├── tests/                  # Vitest unit tests (tests/unit)
├── messages/               # i18n messages (en.json, id.json)
├── DESIGN.md               # Design system (tokens, themes, components)
├── docs/                   # Documentation (current docs + docs/archive for historical plans/reports)
├── biome.jsonc             # Ultracite (Biome) lint + format config
├── vite.config.ts          # Vite + TanStack Start + Nitro configuration
└── tsconfig.json           # TypeScript configuration
```

## React improvement plans

The 17 plans from the 2026-08-29 React audit (commit `c829824`) are all **DONE** and archived in `docs/archive/react-improvement-plans/` (status in its `README.md`).

## Key Features Deep Dive

### Project Submission Validation

Aturan validasi field Project (batas panjang, jumlah tag/gambar, format URL, kategori aktif)
hidup di satu modul: `lib/project-submission.ts`. Modul ini murni zod + helper tanpa
dependensi server, jadi form submit (`submit-project-form`) dan form edit
(`ProjectEditClient`) bisa menjalankan schema yang sama persis dengan yang
di-enforce server (`lib/actions/projects.ts`) — pesan error klien dan server tidak
bisa drift karena keduanya membaca satu sumber.

- `PROJECT_LIMITS` — satu-satunya tempat konstanta min/max field hidup.
- `PROJECT_FORM_FIELDS` — nama field FormData yang melintasi seam (snake_case wire keys).
- `buildProjectSubmissionSchema(activeCategoryNames?)` — schema lengkap; kategori
  di-check terhadap daftar kategori aktif pada submit maupun edit (bila query
  kategori gagal, edit menurun ke tanpa-check kategori, sama seperti create).
- `readProjectFormData` / `buildProjectFieldErrors` / `formatProjectFieldErrors` —
  baca FormData, flatten zod issues ke wire contract, dan format ke string error.
  Klien memvalidasi per-step saat navigasi plus full-gate saat submit; server
  selalu mengeksekusi schema penuh.
- Signed-out visits to `/project/submit` redirect from the route loader, not from the server function.
- `formatProjectFieldErrors` uses readable labels (`image_urls` shows as "Screenshots").
- Screenshot uploads count only when UploadThing returns `serverData` (`lib/project-upload-result.ts`).
  No `serverData` means `onUploadComplete` failed and no ledger row exists, so the form drops the
  file and shows an error at upload time instead of at Submit.
- `projectImageUploader` accepts only JPG, PNG, and WebP, the same types the server sniffer allows.
- `alignProjectImages` matches a screenshot by exact ledger URL, or by key when the URL is an
  UploadThing `https://<host>/f/<key>` URL (`utfs.io` and `<app>.ufs.sh` serve the same file).
- Submit locks after one click and stays locked after success while the project page loads.
  A second submit would send screenshots already attached to the new project and fail.

### Project Filtering & Sorting

Project list (`/project/list`) dan homepage memakai `fetchProjectsWithSorting`
(`lib/server/project-public.ts`) lewat server function `fetchProjectsWithSortingFn`.

Filter kategori bersifat resilient terhadap dua representasi nilai yang
tersimpan di kolom `projects.category`:

- Project baru menyimpan category `name` (slug, mis. `landing-page`).
- Project lama / seed menyimpan display text (mis. `Landing Page`).

Nilai filter dari UI di-resolve ke kedua bentuk lalu dimatch dengan `in(...)`,
sehingga semua project pada satu kategori tetap muncul.

Sorting tersedia dalam tiga mode:

- `newest` — urut `created_at` desc (limit langsung di SQL). **Default.**
- `top` — all-time best, murni berdasarkan total likes (tiebreak terbaru).
- `trending` — likes diberi bobot recency (`likes / umur-hari`).

Untuk `top`/`trending`, likes dihitung terpisah dan tidak bisa di-`order` di
SQL, jadi query mengambil candidate window yang lebih lebar dulu, lalu sort +
truncate ke `limit` di JS agar project lama dengan banyak likes tidak terpotong.

Filter & sort disimpan di URL (`?filter=` / `?sort=`). Route loader adalah satu-satunya
sumber halaman pertama: mengganti dropdown hanya mengubah search params, lalu loader
fetch ulang. Hanya "Load more" yang fetch di client, dan hasilnya di-reset saat loader
mengembalikan data baru (ganti filter, back/forward).

### Event Submission

Event submission via `submitEventFn` (`lib/actions/events.functions.ts`) →
`submitEvent` (`lib/actions/events.ts`). Server read path canonical:
`lib/server/events-public.ts` (detail + list). Slugs memakai slug dari form
(hanya jika sudah slug valid; selain itu diturunkan dari nama) lalu di-uniquify dengan retry saat `23505`
(maksimal 100 percobaan) — dua event dengan slug sama tidak lagi bentrok.
`isPgUniqueViolation` (`lib/slug.ts`) membaca kode `23505` dari error langsung
maupun dari `.cause` (drizzle membungkus error postgres di `DrizzleQueryError`).
Halaman detail `/event/$slug` hanya menampilkan event yang sudah di-approve.

### Testimonials

The public form lives at `/testimonial`. It is a form route, not a profile URL.
`/$username` skips reserved first-segment slugs (`testimonial`, `calendar`,
`admin`, and the other static app paths in `lib/reserved-profile-slugs.ts`).
Sign-up suffixes a reserved base name (`testimonial_1`); profile edit rejects
a reserved username. Git push does not publish the Worker — after merge, run
`bun run build` then `bunx wrangler deploy`.

The form is not in the navbar, footer, or sitemap. `robots.txt` disallows the
path and the route emits `noindex`. Anyone with the URL can submit (no login).
Fields: full name, role, testimonial text, required photo. The server accepts
`FormData`, checks JPEG/PNG/WebP magic bytes (not the client MIME string),
uploads the photo with UploadThing `UTApi`, and inserts a `pending` row. If
the insert fails, the uploaded file is deleted. Server-side `UTApi` must
receive `UPLOADTHING_TOKEN` from `getServerRuntimeSecrets()` (same source as
`/api/uploadthing`). Cloudflare Workers do not expose that secret on
`process.env`, so `new UTApi()` with no options fails the submit. The value
must be the UploadThing dashboard token (base64 JSON with `apiKey`, `appId`,
and `regions`), not a placeholder and not a raw `sk_live_` API key.

Admin dashboard tab `testimonials` (`/dashboard?tab=testimonials`) lets role-0
admins approve, reject, or unpublish. Reject and unpublish set `status=rejected`
and keep the row. Approve sets `status=approved` and refreshes `approved_at`.

The landing reviews section shows approved rows (newest first). Each marquee
column gets the full list, rotated, so a small set still shows on mobile
(columns 2 and 3 stay hidden below `md` / `lg`). If approved count is 0, it
falls back to the i18n seed in `messages/*/reviews.testimonials`. Schema:
`testimonials` table + `scripts/migrations/04_testimonials.sql`. Apply with
`bun run migrate:schema`.

### Admin Board Loader

`loadDashboardBoardData` (`app/(admin)/dashboard/dashboard-data.ts`) returns a
discriminated union `DashboardBoardData` (`kind: "projects" | "blog" | ...`), so
`DashboardTabPanel` narrows per tab — no `any` payload crosses the seam.
Tambahan board = satu member union + satu case dengan narrowing.

Dashboard board UI modules call mutations through `*.functions.ts`
(`createServerFn`). They must not import `lib/actions/admin/*.ts` or
`lib/actions/events.ts` as values. Those modules import
`@tanstack/react-start/server`, which constructs `AsyncLocalStorage` at
load time and crashes the browser dashboard chunk.

### Comments System

Centralized comments component yang works untuk both Blog dan Project.

```tsx
import { CommentSection } from "@/components/ui/comment-section";

<CommentSection
  entityType="post" // or "project"
  entityId={id}
  initialComments={comments}
  isLoggedIn={!!user}
/>;
```

### Views Tracking

Satu view per browser session per hari kalender, untuk project maupun blog post:

- Session id dari `getCurrentSessionId()` (`lib/client-analytics.ts`, localStorage, timeout 30 menit)
- Unique index: `06_project_view_dedupe.sql` (project) dan `12_post_view_dedupe.sql` (blog post)
- Crawler user agent di-skip
- View count blog dihitung dari tabel `views`; kolom `posts.view_count` tidak dipakai lagi

### Progressive Image Loading

- SVG blur placeholders
- Intersection Observer lazy loading
- AVIF/WebP automatic optimization
- Client-safe processing (no sharp in client bundle)

### Performance Optimization

Homepage performance is tuned for Core Web Vitals (LCP/TBT):

- **Build-time responsive images** - `scripts/optimize-images.mjs` (sharp) pre-generates AVIF + WebP variants of large public images into `public/optimized/` at multiple widths. Runs automatically before `bun run build`. `sharp` is a required **build-time** `devDependency` so Cloudflare `bun install --frozen-lockfile` can resolve it. It is not imported from app or Worker code. Today it only covers the testimonial portraits (used by the reviews section and seed fixtures); the hero is a rendered React mockup, not an image, so there is no hero image to preload.
- **Right-sized remote avatars** - GitHub avatars request `?s=64`; testimonial avatars use the 128px optimized variants instead of full-size source PNGs.
- **Code-split below-the-fold sections** - The homepage lazy-loads non-critical sections (video showcase, community features, AI tools, reviews, CTA) with `React.lazy` + `Suspense`. The FAQ and footer render in the first HTML so the FAQ text and the legal links are available without waiting for a client chunk.
- **No service worker cache** - The app does not register a service worker. The previous worker precached `/` and used cache-first for `.js`, which served stale HTML/chunks in in-app browsers after deploys. Visiting any page unregisters existing workers and clears Cache Storage.
- **Long-lived asset caching** - `routeRules` in `vite.config.ts` emit `cache-control` headers (written to the generated `.output/public/_headers`) for `/optimized/*` and `/fonts/*` (immutable). Only non-overlapping directory rules are used: Cloudflare `_headers` wildcards match across `/` and concatenate every matching rule's value, so broad extension rules like `/*.avif` are avoided (they would corrupt the `/optimized/*` header).
- **Faster server response (TTFB)** - The homepage previously made several redundant per-request DB/auth roundtrips. `getServerSession()` (`lib/server/auth.ts`) is now memoized per request (keyed on the request object via a `WeakMap`), so the session resolves once instead of being re-fetched by the root `beforeLoad`, route loaders, and `getBatchLikeStatus`. The home route loader also reuses the user already resolved in the root `beforeLoad` instead of re-querying it, and verbose per-request `console.log` calls in the hot data path were removed.
- **Short-TTL homepage cache** - Active categories, home vibe videos, and approved testimonials are cached for 5 minutes (`lib/server/short-ttl-cache.ts`) so list pages do not scan those tables on every request.
- **SQL aggregates** - `getBatchLikeStatus` and category project counts use `GROUP BY` / `count()` in Postgres instead of loading full like or project rows into the Worker.
- **Client-side upload compression** - User-uploaded project images go through `lib/image-compression.ts` (`onBeforeUploadBegin` on the UploadThing buttons), which downscales to 1600px and re-encodes to WebP in the browser before upload. UploadThing (`ufs.sh`) has no on-the-fly resizing and `sharp` cannot run on Cloudflare Workers, so compressing client-side is the only no-cost option — it typically turns a 380KB+ upload into ~80-120KB. Falls back to the original file if compression fails or does not reduce size.
- **Backfill for existing images** - `scripts/backfill-image-compression.ts` (run with `bun run backfill:images`, or `--apply` to write) recompresses already-uploaded project/video images: download → WebP via sharp → re-upload to UploadThing → update the DB row → delete the old file. Runs on Node/Bun (needs `DATABASE_URL` + `UPLOADTHING_TOKEN`), defaults to a dry run. Use this once to fix images uploaded before client-side compression was added.

### SEO

Search-engine optimization is handled at the route level:

- **Server-rendered meta** - Each public route sets its own title, description, canonical, Open Graph, and Twitter tags through `publicPageHead()` in `lib/seo/page-meta.ts`. The root layout sets a fallback title (`VibeDev ID`) and a short description for routes that do not set `head`, plus the site name and Twitter account. TanStack Router keeps one meta tag per `name` or `property`, and the deepest route wins.
- **Structured data** - Organization and WebSite JSON-LD are in the root route. The homepage FAQ section and its FAQPage schema both read the `faq` i18n strings, and the answers stay in the HTML when the accordion is closed. Blog posts, events, projects, and profiles keep their own schema. BreadcrumbList is rendered with the visible trail in `components/seo/page-breadcrumbs.tsx`. There is no site search box, so WebSite has no SearchAction. Project schema does not invent a price.
- **Dynamic sitemap** - `app/routes/sitemap[.]xml.ts` queries Postgres (Drizzle) for published posts, approved events, and public profiles, plus static routes. The `projects` table has no draft, hidden, or published column, so every saved project is listed. `/terms` is not listed because it redirects to `/terms-of-service`. Reserved profile slugs are skipped with the same exact names robots blocks (`admin`, not `administrator`). `lastmod` is set only when the row has a real timestamp. A database error returns 503 with `Cache-Control: no-store`.
- **robots.txt** - `app/routes/robots[.]txt.ts` allows `/` for `User-agent: *`. Private paths use an exact rule and a directory rule (`Disallow: /admin$` and `Disallow: /admin/`) so a profile such as `/administrator` stays allowed. The sitemap URL is `https://vibedeveloper.id/sitemap.xml`. `Host` is the canonical apex. If Cloudflare's managed robots.txt is enabled it will shadow this route — keep only one source of truth.
- **Canonical URLs** - Self-referencing canonicals on content and list pages (`https://vibedeveloper.id/...`). The homepage and `/project/list` consolidate `?filter`/`?sort` variants onto their clean URLs. The root layout does not emit a homepage canonical, so child pages do not get two canonical tags. Site origin, host aliases, and WhatsApp links live in `lib/seo/site-url.ts` (`getSiteUrl` / `CANONICAL_SITE_ORIGIN`). `getSiteUrl` uses `typeof process` plus `process.env?.[name]`. A browser bundle without `process`, or an edge runtime that exposes `process` without `env`, can still fall through to Worker bindings, Vite, or the production default. Alias hosts, a trailing slash, `/terms`, and `/calendar` redirect in one response (301 for GET/HEAD, 308 for other methods so POST server functions keep their method and body). A request whose only change is stripping `/en` stays a 302 and sets `vibedev_locale=en`. Any redirect that sets that cookie uses `Cache-Control: private, no-store`. DNS trailing-dot hosts (`vibedevid.com.`) are normalized before alias comparison.
- **noindex** - Admin, dashboard, blog editor, project submit, `/testimonial`, and auth routes emit `robots: noindex, nofollow` via the shared `NOINDEX_META` helper in `lib/seo/site-url.ts`. Unknown profiles use the same tag. The not-found page and the route error page also emit `noindex`.
- **Author byline** - A blog post shows the author name and, when `users.bio` is set, that bio. The Person node in BlogPosting uses the same fields. Empty bios are omitted.
- **Dynamic OG image** - `app/routes/api/og.ts` renders a branded 1200×630 SVG from a `title` query param (dependency-free, Cloudflare Workers-safe).
- **LCP-friendly images** - Below-the-fold images use `loading="lazy"`. Only preload an image that is actually rendered above the fold.

### Email Domain Whitelist

Registration dibatasi ke domain terpercaya:

- gmail.com, googlemail.com, yahoo.com, yahoo.co.id, outlook.com, outlook.co.id, hotmail.com, live.com
- Daftar ada di `lib/auth/email-domain.ts`; alamat tambahan lewat secret `NEW_ACCOUNT_ALLOWED_EMAILS`
- Akun lama bisa sign in dari domain apa pun

### AI Integration

Built-in AI features using OpenRouter:

- AI writing assist di blog editor (`/api/ai/completion`): wajib login, rate limit 30/jam per user

### Events System

Full-featured events management:

- Event submission with approval workflow
- Status tracking (upcoming, past)
- Location types (online, offline, hybrid)
- Organizer profiles
- Cover image support

### Admin Dashboard

Comprehensive admin tools:

- User management (role: admin, moderator, user)
- Content moderation (comments, reports)
- Event approval workflow
- Analytics dashboard
- Moderator bisa membuka `/dashboard`, tapi hanya board Events, Testimonials, dan Comments (plus video manager di `/admin`). Sidebar dan command menu hanya menampilkan board yang boleh dibuka; board lain redirect di server. Sisanya admin-only.
- Pagination board memakai router navigation (tanpa full reload) dengan total asli dari server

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
- CI runs `bun run lint`, `bun run typecheck`, and `bun run test`
- Write descriptive commit messages (Conventional Commits)
- Test your changes on both desktop and mobile
- Maintain the informal but professional Indonesian tone in UI copy

### Code Style

- Ultracite's Biome presets (`core`, `react`, `tanstack`, `drizzle`, `vitest`): 2-space indentation, 80 columns, double quotes, semicolons, ES5 trailing commas
- Imports, JSX attributes, interface members, and Tailwind classes are sorted automatically
- Every rule is an error. A rule is turned off only in `biome.jsonc` with a comment (today: `noJsxPropsBind`). A single site is suppressed only when the code is intentional, with `// biome-ignore lint/<group>/<rule>: <reason>`
- `public/`, `components/brainless/` (vendored), and `.pawbytes/` are excluded
- `@/` prefix untuk absolute imports
- `git config blame.ignoreRevsFile .git-blame-ignore-revs` skips the squash-merged Ultracite PR (#73) in `git blame`. It also hides the few real fixes from that PR; see #73 for them

### Security

For detailed security documentation, see:

- [Authorization](docs/security/authorization.md)
- Historical (Supabase era): [docs/archive/security/](docs/archive/security/)

## License

This project is licensed under the MIT License.

Third-party: `components/brainless/` is copied from [brainless](https://github.com/theswerd/brainless) by Ben Swerdlow (MIT, see `components/brainless/LICENSE`) and is excluded from Biome. `lib/digital-waves.ts` is a TypeScript port of [claude-code-water](https://github.com/traddmccorkle/claude-code-water) by Tradd McCorkle (MIT, notice kept in the file header). `public/fonts/GeistMono-Regular.woff2` is Geist Mono under the SIL Open Font License 1.1 (`public/fonts/GeistMono-OFL.txt`).

---

Built with ❤️ by VibeDev ID Community
