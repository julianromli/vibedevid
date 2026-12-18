# RULES

- Selalu update `README.md` jika ada perubahan yang relevan setelah mengerjakan task atau membuat perubahan apa pun.

# Checks

Before you finish, run `bun run lint:fix`, `bun run typecheck` and `bun run test` (set `MIGRATION_TEST_DATABASE_URL` to a throwaway Postgres, or the migration test is skipped); CI runs `lint`, `typecheck` and `test`. The repo's auth, client/server, design-token and migration rules are tests in `tests/unit/repo-rules/`. When one fails, read that test: the comment next to the failing assertion says how to fix it.
