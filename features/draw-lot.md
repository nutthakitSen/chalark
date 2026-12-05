# F2 — The draw

**What:** Each person in setup order taps the big 🎲 จับฉลาก! button on the
passed iPad → 1.7 s drumroll + spinning number → lands on their lot → reveal.
Own gift under `keep` = comedy banner 😂; under `redraw` = rerolled, and the
last-person edge force-swaps with a random earlier draw (both flagged 🔀).
Host can undo the last draw. Every transition persists to localStorage;
reload resumes mid-party.

**Reach it:** Setup → เริ่มจับฉลาก.

**Drive it (harness):**
- Click button containing `🎲 จับฉลาก!` → **wait 2.2 s** (spin is 1700 ms).
- Assert body contains `จับได้` and `เลข <n>`.
- Instant mode: click `เปิดของขวัญ` → wait 0.9 s → assert `ของขวัญจาก` or
  `ไม่ระบุคนให้` → click `คนต่อไป` (last person: `ดูสรุปผล`).
- Undo: only visible at idle step — click `เลิกทำรายการล่าสุด`.
- Resume: `goto_url` same URL mid-party → last reveal re-shown at `number`
  step (button is `เปิดของขวัญ`, NOT `คนต่อไป`).

**Proof:** remaining-lot counter (`เหลือ N ฉลาก`) decrements; progress dots
fill; after undo the counter increments and the same person is on turn;
full party yields a bijection (results numbers = 1..N, each person once).

**Gotchas:**
- After reload the reveal is at the NUMBER step — open it before looking for `คนต่อไป`.
- Undo is hidden during reveal steps; finish the reveal first.
- Own-gift redraw slightly biases distribution — accepted house rule, documented in engine.
- Engine logic is unit-tested (36 tests incl. forced-swap + undo-restores-earlier-draw); UI proof is this harness.
