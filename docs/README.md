# VibeDev ID - Documentation

Dokumentasi teknis dan operasional untuk project VibeDev ID.

---

## Quick Links

| Document                      | Description                                      |
| ----------------------------- | ------------------------------------------------ |
| [DESIGN.md](../DESIGN.md)     | Design system: tokens, themes, components        |
| [README.md](../README.md)     | App overview, local setup, and Cloudflare deploy |
| [SECURITY.md](../SECURITY.md) | Security guidelines & practices                  |

---

## Current Docs

These describe the app as it runs today (TanStack Start on Cloudflare Workers, Drizzle, Better Auth).

### Architecture

- [Data Model](./architecture/data-model.md) - Tables and relationships

### Security

- [Authorization](./security/authorization.md) - Application-layer authorization (replaces the old Supabase RLS policies)

### Specs

- [Email OTP Auth](./specs/email-otp-auth.md) - Email OTP sign-in spec
- [Auth OTP UI Spec](./auth-otp-ui-spec.md) - OTP screen UI spec

### Deployment

- [Cloudflare Workers](../README.md#deployment-cloudflare-workers) - Current deploy path (Nitro `cloudflare_module` + Wrangler)

### Plans (future work)

Not built yet. Both were written in the Next.js/Supabase era, so their schema and RLS details need translating to Drizzle and app-layer authorization before implementation.

- [Sharing Leaderboard Design](./plans/2026-01-24-sharing-leaderboard-design.md) and [Implementation](./plans/2026-01-24-sharing-leaderboard-implementation.md)
- [Weekly Challenge MVP Design](./plans/2026-02-04-weekly-challenge-mvp-design.md) and [Implementation](./plans/2026-02-04-weekly-challenge-mvp-implementation.md)

### Legal

- [Terms & Conditions](./legal/terms-and-conditions.md) - Terms of service

---

## Archive

[`archive/`](./archive/) holds finished plans and Supabase/Next.js-era docs. They are kept for history and are not maintained; paths and links inside them may point at files that no longer exist.

| Folder                                                           | Contents                                                                              |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [`plans/`](./archive/plans/)                                     | Implemented plans, including the TanStack Start migration and its audit fixes         |
| [`react-improvement-plans/`](./archive/react-improvement-plans/) | The 17 plans from the 2026-08-29 React audit (all done)                               |
| [`security/`](./archive/security/)                               | Supabase-era security audit summary and auth dashboard settings                       |
| [`database/`](./archive/database/)                               | Supabase-era optimization plan, summary, and index analysis                           |
| [`migrations/`](./archive/migrations/)                           | UUID-to-slug migration guide and verification report                                  |
| [`deployment/`](./archive/deployment/)                           | Slug-migration rollout/rollback notes                                                 |
| [`testing/`](./archive/testing/)                                 | Old production checklist and avatar auto-delete test notes                            |
| [`tasks/`](./archive/tasks/)                                     | Task lists (admin dashboard, Supabase hardening, review fixes, AI coding leaderboard) |
| [`review/`](./archive/review/)                                   | Code review report for project and profile features                                   |
| [`debug-transcripts/`](./archive/debug-transcripts/)             | Agent debug session for the event-approval persistence bug                            |
| [`dead-code-analysis.md`](./archive/dead-code-analysis.md)       | Dead-code analysis report                                                             |
| [`neon-better-auth.md`](./archive/neon-better-auth.md)           | Neon + Better Auth notes                                                              |

---

## AI Agent Documentation

Untuk AI agents (Claude, Cursor, dll), lihat:

- [`AGENTS.md`](../AGENTS.md) - Root level repo guidance

---

## Contributing to Docs

1. Gunakan Markdown format
2. Simpan di folder yang sesuai kategorinya
3. Update index ini jika menambah dokumen baru
4. Follow naming convention: `kebab-case.md`
5. Pindahkan plan yang sudah selesai ke `archive/plans/`
