# F4 — Keepsake: results wall, LINE share, JSON backup

**What:** Finale screen — fireworks + results card (person → lot number →
giver, 😂 on own gifts), export the card as ONE PNG via the OS share sheet
(LINE on iPad) with download fallback, JSON backup export, and reset
(two-tap confirm, backup offered first). JSON restore lives in setup
(📂 กู้คืนจากไฟล์).

**Reach it:** Finish the last draw → `ดูสรุปผล 🎉`.

**Drive it (harness):**
- Rows: `document.querySelectorAll('li')` innerText → parse `ได้เลข (\d+)`.
- Share: click `แชร์รูปไป LINE` → wait ~4 s (html-to-image render) → body shows
  `บันทึกรูปแล้ว` (headless/desktop fallback) or `แชร์เรียบร้อย` (share sheet).
- Reset: click `เริ่มงานใหม่` → `ยืนยัน` → setup shows `ยังไม่มีชื่อ`.

**Proof:** N rows, numbers form bijection 1..N; share produces a success
message (never `สร้างรูปไม่สำเร็จ`); reset returns an empty setup.

**Gotchas:**
- Headless browsers have no file share sheet → the download fallback path is
  what gets exercised; the real iPad share sheet needs a device dry run.
- Card date uses `th-TH-u-ca-gregory` (CE year) to match the "ปีใหม่ 2027" title.
- Confetti canvas overlays the card briefly — decorative, legibility verified by vision.
- Reset from results also flips App.showResults — verify setup actually renders.
