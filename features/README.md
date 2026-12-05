# Chalark feature map

One file per user-facing feature: what it is, how to reach it, how to drive it
with the browser harness, what observable end state proves it, and gotchas.
Harness recipe + run commands: the `verify-chalark` skill.

| Feature | File | Status (2026-12-05) |
| --- | --- | --- |
| Party setup (people + numbered gifts + hints + settings) | [setup-party.md](setup-party.md) | proven in browser |
| The draw (animated lottery, own-gift rules, undo, resume) | [draw-lot.md](draw-lot.md) | proven in browser + 56 unit tests |
| Reveal modes (instant / grand) + recorder mode | [reveal-and-modes.md](reveal-and-modes.md) | proven in browser |
| Keepsake (results wall, LINE share image, JSON backup) | [keepsake-share.md](keepsake-share.md) | proven in browser (download fallback) |

Hard gates: `npm run check` (tsc + vitest + vite build). Structural invariant:
`src/engine/boundary.test.ts` — engine stays pure (no React/DOM); mutation-checked.
