# RULES

- Selalu update `README.md` jika ada perubahan yang relevan setelah mengerjakan task atau membuat perubahan apa pun.

# Checks

Before you finish, run `bun run lint:fix`, `bun run typecheck` and `bun run test`; CI runs `lint`, `typecheck` and `test`. The repo's auth, client/server, design-token and migration rules are tests in `tests/unit/repo-rules/`. When one fails, its message says what to change.

# Domain

- `CONTEXT.md`: the words the product uses (Project, Event submission, Moderator, ...). Name new code with them.
- `DESIGN.md`: UI judgment calls the tests cannot make (which button variant, which hue).
