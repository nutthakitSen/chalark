# F1 — Party setup

**What:** Host adds family members (nickname + emoji avatar) and registers
gifts as they arrive (auto-numbered 1..N, optional secret giver + cryptic
hint). Settings: own-gift rule (keep/redraw), reveal mode (instant/grand),
sound. Start is gated: ≥2 people and gift count = people count.

**Reach it:** Open the app with no saved party (or reset) → setup screen.

**Drive it (harness):**
- Emoji: click button whose exact text is the emoji.
- Person: `fill_input('input[placeholder*="ชื่อเล่น"]', name)` → click first
  button with exact text `เพิ่ม`.
- Gift: set `select` to option index (0 = anonymous) via native value setter +
  `change` event → optional `fill_input('input[placeholder*="คำใบ้"]', hint)` →
  click SECOND `เพิ่ม` button.
- Start: click button containing `เริ่มจับฉลาก`.

**Proof:** people/gift `<ul>` row counts match input; start button `disabled`
flips to false only when counts are equal and ≥2; after start, body shows
`ตาของ <first person>!`.

**Gotchas:**
- Two `เพิ่ม` buttons exist (people panel first, gifts panel second) — pick by index.
- Removing a gift renumbers the rest (physical labels must be rewritten) — UI warns via the "next number" hint line.
- Removing a person anonymizes their gifts (engine rule, unit-tested).
- Setup edits throw once phase = drawing (engine invariant).
