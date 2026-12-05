import { useEffect, useRef, useState } from 'react';
import type { PartyState } from '../engine/types';
import { BigButton } from '../components/bits';
import { downloadJson, shareOrDownloadImage } from '../share';
import { fireworks } from '../fx';
import { playFireworks } from '../audio';

export function ResultsScreen({
  state,
  reset,
}: {
  state: PartyState | null;
  reset: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const fired = useRef(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    fireworks();
    playFireworks();
  }, []);

  // Defence in depth: a rejected backup (deserialize → null) must never
  // white-screen the wall. The app gates this screen on a finished party, so
  // this only fires for corrupt input.
  if (!state) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="font-display text-3xl text-festive">
          ไม่พบข้อมูลงาน — เริ่มงานใหม่ได้
        </p>
      </div>
    );
  }

  // Engine invariant: every draw references an existing person and gift.
  const rows = state.draws.map((d) => ({
    d,
    person: state.people.find((p) => p.id === d.personId)!,
    gift: state.gifts.find((g) => g.number === d.giftNumber)!,
  }));

  const giverName = (id: string | null) =>
    id === null
      ? 'ไม่ระบุ'
      : (state.people.find((p) => p.id === id)?.name ?? 'ไม่ระบุ');

  const onShare = async () => {
    if (!cardRef.current || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await shareOrDownloadImage(
        cardRef.current,
        'chalark-newyear-2027.png',
      );
      setMsg(
        r === 'shared'
          ? 'แชร์เรียบร้อย 🎉'
          : 'บันทึกรูปแล้ว — ส่งใน LINE ได้เลย',
      );
    } catch {
      setMsg('สร้างรูปไม่สำเร็จ — ลองใหม่อีกครั้ง');
    }
    setBusy(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto p-5">
      <h2 className="font-display text-3xl text-gold">
        🎉 สรุปผลจับฉลาก — สุขสันต์ปีใหม่!
      </h2>

      <div
        ref={cardRef}
        className="w-full max-w-2xl rounded-3xl border border-gold/30 bg-gradient-to-b from-stage-2 to-stage p-8"
      >
        <h3 className="font-display text-center text-3xl text-gold">
          🎁 จับฉลากของขวัญปีใหม่ 2027 🎁
        </h3>
        <p className="mb-5 text-center text-cream/50">
          ครอบครัว •{' '}
          {new Date().toLocaleDateString('th-TH-u-ca-gregory', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
        <ul className="space-y-2">
          {rows.map(({ d, person, gift }) => (
            <li
              key={d.personId}
              className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 text-lg"
            >
              <span className="text-2xl">{person.emoji}</span>
              <span className="font-display min-w-0 flex-1 truncate">
                {person.name}
              </span>
              <span className="text-cream/60">ได้เลข</span>
              <span className="font-display text-2xl text-gold">
                {d.giftNumber}
              </span>
              <span className="text-cream/60">จาก</span>
              <span className="font-display text-festive">
                {giverName(gift.giverId)}
              </span>
              {d.ownGift && <span>😂</span>}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-center text-sm text-cream/40">
          Chalark • ด้วยรักจากครอบครัว 🥳
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pb-4">
        <BigButton onClick={() => void onShare()} disabled={busy}>
          {busy ? 'กำลังสร้างรูป…' : '📤 แชร์รูปไป LINE'}
        </BigButton>
        <BigButton tone="ghost" onClick={() => downloadJson(state)}>
          💾 สำรอง JSON
        </BigButton>
        {confirmReset ? (
          <span className="flex items-center gap-3 text-base">
            <span className="text-festive">เริ่มงานใหม่ทั้งหมด?</span>
            <button
              type="button"
              onClick={() => {
                reset();
                setConfirmReset(false);
              }}
              className="cursor-pointer font-bold text-festive"
            >
              ยืนยัน
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="cursor-pointer text-cream/60"
            >
              ยกเลิก
            </button>
          </span>
        ) : (
          <BigButton tone="ghost" onClick={() => setConfirmReset(true)}>
            🔄 เริ่มงานใหม่
          </BigButton>
        )}
      </div>
      {msg && <p className="pb-4 text-mint">{msg}</p>}
    </div>
  );
}
