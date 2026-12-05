# Chalark — จับฉลากของขวัญปีใหม่ 🎁

A zero-backend "game show" web app for a Thai family's New Year gift lottery
(จับฉลาก). One shared iPad is the stage: passed around the circle, everyone
taps the big draw button, the app runs a drumroll → spinning number →
two-stage reveal (who drew → whose gift) with confetti, and ends with a
keepsake card shareable to the family LINE group.

- **No accounts, no server, no network at runtime.** All state in localStorage;
  reload resumes mid-party. Self-hosted Thai fonts.
- **The physical box can stay the ritual:** recorder mode records real drawn
  numbers and still runs the reveal + keepsake.
- **Fair by construction:** crypto RNG, each person draws once, no repeats;
  own-gift house rule configurable (keep 😂 / redraw 🔀 with last-person swap).

Design + decisions: Obsidian vault `Projects/Chalark.md` (R family second brain).

## Run

```bash
npm install
npm run dev        # develop (HMR)
npm run check      # gate: tsc + vitest (36 tests) + production build
npm run preview    # serve the production build (party-day artifact)
```

Node ≥ 20.19 (developed on v25.6.1 via nvm).

## Party-day runbook (iPad)

1. Build + host (Vercel Hobby or `npm run preview` on a laptop at the venue;
   iPad opens the LAN URL). **Pre-load the page before guests arrive** — after
   first load it needs no internet.
2. iPad: normal Safari tab (NOT private mode), Auto-Lock = Never, sound check
   via the 🔊 toggle. Optional: Add to Home Screen for fullscreen.
3. Setup: add nicknames + emoji, register gifts with their physical numbers
   and (optionally) secret givers + hints.
4. Keep the physical box + a printed number list as fallback; recorder mode
   in the app records real draws if the digital ritual is skipped.
5. After the party: 📤 share the card to LINE, 💾 export the JSON backup.

## Layout

```
src/engine/      pure TS draw engine + persistence (NO React/DOM — boundary-tested)
src/state/       localStorage adapter + useParty hook
src/screens/     Setup / Draw / Results
src/components/  shared UI bits
src/audio.ts     WebAudio-synthesized festive sounds (no asset files)
src/fx.ts        confetti
src/share.ts     PNG share card + JSON backup
features/        feature map — how each flow is proven (see features/README.md)
```

Verification kit: `verify-chalark` skill (Hermes) + `features/` + `npm run check`.
