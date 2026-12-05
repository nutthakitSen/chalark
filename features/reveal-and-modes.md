# F3 — Reveal modes + recorder mode

**What:**
- Instant (default): two-stage reveal — number + hint, then giver with
  confetti + ta-da.
- Grand (`ตอนจบ 🤫`): givers hidden during the whole draw; the results wall
  is the big group reveal.
- Recorder (`📦 จดจากกล่องจริง`): the physical box stays the ritual — host
  taps the chip of the number actually drawn; app records reality as-is
  (own gifts stand) and still runs reveal + keepsake.

**Reach it:** Reveal mode = setup bottom bar segmented control. Recorder =
segmented control at the bottom of the draw screen (idle step).

**Drive it (harness):**
- Grand: in setup click `ตอนจบ 🤫` before start; during draw assert body does
  NOT contain `ของขวัญจาก`; next button reads `คนต่อไป 🤫`; results rows show givers.
- Recorder: at idle click `จดจากกล่องจริง` → click button whose exact trimmed
  text is the drawn number (chips = remaining pool) → reveal appears without spin.

**Proof:** grand results contain `จาก <giver>` for every row; recorder results
match the chips tapped (e.g. tap 2 then 1 → เอ ได้เลข 2 จาก บี).

**Gotchas:**
- Recorder chips are plain number buttons — match EXACT trimmed text, not `includes`
  (progress dots/other numbers could collide with substring matches).
- Recorder mode records reality: no redraw/swap logic applies (engine `recordDraw`).
- Mode toggle only visible at idle step.
