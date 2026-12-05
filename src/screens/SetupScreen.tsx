import { useRef, useState } from 'react';
import {
  addPerson,
  canStart,
  registerGift,
  removeGift,
  removePerson,
  startDraw,
} from '../engine/engine';
import { deserialize } from '../engine/persistence';
import type { PartyController } from '../state/useParty';
import { Avatar, BigButton, Panel, Segmented } from '../components/bits';
import { downloadJson } from '../share';
import { playPop, unlockAudio } from '../audio';

const EMOJIS = [
  '🥳', '🎅', '🤶', '🧑‍🎄', '👵', '👴', '👨', '👩', '🧑',
  '👦', '👧', '👶', '🐶', '🐱', '🦌', '⛄', '🎄', '😎',
];

export function SetupScreen({ state, update, reset }: PartyController) {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🥳');
  const [giverId, setGiverId] = useState('');
  const [hint, setHint] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const check = canStart(state);

  const submitPerson = () => {
    if (!name.trim()) return;
    unlockAudio();
    playPop();
    update((s) => addPerson(s, name, emoji));
    setName('');
  };

  const submitGift = () => {
    unlockAudio();
    playPop();
    update((s) => registerGift(s, giverId === '' ? null : giverId, hint));
    setHint('');
  };

  const onImport = async (file: File) => {
    const parsed = deserialize(await file.text());
    if (parsed) {
      update(() => parsed);
      setImportError(false);
    } else {
      setImportError(true);
    }
  };

  const giverName = (id: string | null) =>
    id === null
      ? 'ไม่ระบุ'
      : (state.people.find((p) => p.id === id)?.name ?? 'ไม่ระบุ');

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-5">
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-5">
        <Panel
          title={
            <>
              👨‍👩‍👧‍👦 คนในงาน{' '}
              <span className="text-cream/60">({state.people.length})</span>
            </>
          }
          className="flex min-h-0 flex-col"
        >
          <div className="mb-3 flex gap-1 overflow-x-auto pb-1">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl text-2xl ${
                  emoji === e ? 'bg-gold/30 ring-2 ring-gold' : 'bg-white/5'
                }`}
              >
                {e}
              </button>
            ))}
          </div>
          <div className="mb-3 flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitPerson();
              }}
              placeholder="ชื่อเล่น เช่น เบสท์"
              className="min-w-0 flex-1 rounded-2xl border border-white/15 bg-stage px-4 py-3 text-lg outline-none focus:border-gold"
            />
            <BigButton onClick={submitPerson} className="!px-6 !py-3 !text-xl">
              เพิ่ม
            </BigButton>
          </div>
          <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {state.people.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2"
              >
                <Avatar emoji={p.emoji} className="h-11 w-11 text-2xl" />
                <span className="flex-1 truncate text-lg">{p.name}</span>
                <button
                  type="button"
                  onClick={() => update((s) => removePerson(s, p.id))}
                  className="cursor-pointer rounded-lg px-3 py-1 text-cream/40 hover:text-festive"
                >
                  ✕
                </button>
              </li>
            ))}
            {state.people.length === 0 && (
              <li className="text-cream/40">ยังไม่มีชื่อ — เพิ่มคนแรกเลย!</li>
            )}
          </ul>
        </Panel>

        <Panel
          title={
            <>
              🎁 ของขวัญ{' '}
              <span className="text-cream/60">({state.gifts.length})</span>
            </>
          }
          className="flex min-h-0 flex-col"
        >
          <div className="mb-2 flex gap-2">
            <select
              value={giverId}
              onChange={(e) => setGiverId(e.target.value)}
              className="min-w-0 flex-1 rounded-2xl border border-white/15 bg-stage px-4 py-3 text-lg outline-none focus:border-gold"
            >
              <option value="">ไม่ระบุคนให้ (ลับ)</option>
              {state.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.emoji} {p.name}
                </option>
              ))}
            </select>
            <BigButton onClick={submitGift} className="!px-6 !py-3 !text-xl">
              เพิ่ม
            </BigButton>
          </div>
          <input
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitGift();
            }}
            placeholder="คำใบ้ลับๆ จากคนให้ (ไม่บังคับ) เช่น “อุ่นๆ หวานๆ”"
            className="mb-1 w-full rounded-2xl border border-white/15 bg-stage px-4 py-3 text-lg outline-none focus:border-gold"
          />
          <p className="mb-3 text-sm text-cream/50">
            ชิ้นต่อไปจะได้เลข{' '}
            <span className="font-display text-gold">
              {state.gifts.length + 1}
            </span>{' '}
            — แปะเลขนี้บนของขวัญจริง
          </p>
          <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {state.gifts.map((g) => (
              <li
                key={g.number}
                className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2"
              >
                <span className="font-display grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold text-xl font-bold text-stage">
                  {g.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg">
                    จาก {giverName(g.giverId)}
                  </span>
                  {g.hint && (
                    <span className="block truncate text-sm text-mint">
                      คำใบ้: “{g.hint}”
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => update((s) => removeGift(s, g.number))}
                  className="cursor-pointer rounded-lg px-3 py-1 text-cream/40 hover:text-festive"
                >
                  ✕
                </button>
              </li>
            ))}
            {state.gifts.length === 0 && (
              <li className="text-cream/40">
                ยังไม่มีของขวัญ — เพิ่มชิ้นแรกแล้วแปะเลข 1
              </li>
            )}
          </ul>
        </Panel>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-3xl border border-white/10 bg-white/5 p-4">
        <label className="flex items-center gap-2 text-sm text-cream/60">
          จับได้ของตัวเอง:
          <Segmented
            value={state.settings.ownGiftRule}
            onChange={(v) =>
              update((s) => ({
                ...s,
                settings: { ...s.settings, ownGiftRule: v },
              }))
            }
            options={[
              { value: 'keep', label: 'เก็บไว้ 😂' },
              { value: 'redraw', label: 'จับใหม่ 🔀' },
            ]}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-cream/60">
          เปิดชื่อคนให้:
          <Segmented
            value={state.settings.revealMode}
            onChange={(v) =>
              update((s) => ({
                ...s,
                settings: { ...s.settings, revealMode: v },
              }))
            }
            options={[
              { value: 'instant', label: 'ทันที 🎉' },
              { value: 'grand', label: 'ตอนจบ 🤫' },
            ]}
          />
        </label>
        {!check.ok && (
          <p className="text-base text-festive">
            {check.reason === 'need-more-people'
              ? 'เพิ่มคนอย่างน้อย 2 คนก่อนเริ่ม'
              : `ของขวัญต้องเท่ากับจำนวนคน (ตอนนี้ ${state.people.length} คน / ${state.gifts.length} ชิ้น)`}
          </p>
        )}
        <BigButton
          onClick={() => {
            unlockAudio();
            update(startDraw);
          }}
          disabled={!check.ok}
          tone="festive"
          className="ml-auto"
        >
          เริ่มจับฉลาก! 🎉
        </BigButton>
      </div>

      <div className="flex flex-wrap items-center gap-4 px-1 text-sm">
        <button
          type="button"
          onClick={() => downloadJson(state)}
          className="cursor-pointer text-cream/50 hover:text-gold"
        >
          💾 สำรอง JSON
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="cursor-pointer text-cream/50 hover:text-gold"
        >
          📂 กู้คืนจากไฟล์
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onImport(f);
            e.target.value = '';
          }}
        />
        {importError && (
          <span className="text-festive">ไฟล์ไม่ถูกต้อง — ใช้ไฟล์สำรองจาก Chalark เท่านั้น</span>
        )}
        {confirmReset ? (
          <span className="flex items-center gap-3">
            <span className="text-festive">ล้างข้อมูลทั้งหมด?</span>
            <button
              type="button"
              onClick={() => downloadJson(state)}
              className="cursor-pointer text-gold"
            >
              สำรองก่อน
            </button>
            <button
              type="button"
              onClick={() => {
                reset();
                setConfirmReset(false);
              }}
              className="cursor-pointer font-bold text-festive"
            >
              ยืนยันล้าง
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
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="cursor-pointer text-cream/40 hover:text-festive"
          >
            🔄 เริ่มงานใหม่…
          </button>
        )}
      </div>
    </div>
  );
}
