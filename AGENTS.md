# Chalark — agent contract

Family gift-lottery web app (one-night event, iPad stage, Korat). Read this
before editing. Design record: Obsidian vault `Projects/Chalark.md`.

## Commands

- Gate (run before EVERY commit): `npm run check` = tsc --noEmit + vitest + vite build.
- Dev: `npm run dev` · Party artifact: `npm run preview` (serves dist/).
- Node via nvm (≥20.19). npm may warn about esbuild install-scripts — the
  platform binary ships via optionalDependencies; verified working.

## Invariants (hard gates, not suggestions)

1. **Engine purity:** `src/engine/*.ts` (non-test) imports no React and touches
   no `window`/`document`/`localStorage`. Enforced by `boundary.test.ts`.
   Browser storage lives in `src/state/storage.ts`.
2. **TDD for engine logic:** failing test first, watch it fail, implement,
   watch it pass. If logic ever lands before its test, mutation-check the test
   (break the logic, watch the test fail, restore) — passing-on-arrival tests
   prove nothing.
3. **UI proof = real artifact:** drive the built app in a browser per the
   `verify-chalark` skill + `features/<feature>.md`; record observable end
   states. A green build is not proof.
4. **Offline promise:** no runtime network calls. Fonts/assets self-hosted in
   `public/`. Any new dependency that phones home breaks the core design.
5. **Persist every transition:** state changes go through `useParty.update`
   (saves to localStorage on each change). Never hold party state only in
   component memory.

## Conventions

- TypeScript strict, typed, review-friendly (Best reviews in Zed).
- Thai UI copy; keep button labels stable — the harness selects by text
  (changing a label means updating `features/` + verify-chalark).
- Tailwind v4 via `@tailwindcss/vite` plugin; theme tokens in `src/index.css`
  `@theme` (stage/gold/festive/mint/cream). No tailwind.config file.
- Engine changes: extend `src/engine/*.test.ts` first. New feature: add a
  `features/<name>.md` proof file in the same commit.
