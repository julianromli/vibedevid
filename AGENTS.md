# RULES

- Selalu update `README.md` jika ada perubahan yang relevan setelah mengerjakan task atau membuat perubahan apa pun.

# Toolchain

This project uses Vite+ (`vp`) for dev, build, test, and the pre-commit hook, and Ultracite (Biome) for linting and formatting. `vp check` is not used: Vite+'s own lint/format (Oxlint/Oxfmt) is turned off.

- Docs: Vite+ at `node_modules/vite-plus/docs` or https://viteplus.dev/guide/; Ultracite at https://docs.ultracite.ai.
- Lint and format config: `biome.jsonc` (extends the Ultracite presets). Every rule is an error. Turn a rule off only in `biome.jsonc` with a comment explaining why. Suppress a single site only when the code is intentional, with `// biome-ignore lint/<group>/<rule>: <reason>`.
- The pre-commit hook (`vp staged`) runs `ultracite fix` on staged files. A commit fails while lint errors remain.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `bun run lint` (`ultracite check`), `bun run typecheck` (`tsc --noEmit`), and `bun run test` before opening a PR. CI runs the same three.
- [ ] `bun run lint:fix` (`ultracite fix`) applies safe fixes and formatting.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.
