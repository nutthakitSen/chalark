import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  currentPerson,
  drawNext,
  recordDraw,
  remainingNumbers,
  undoLast,
} from '../engine/engine';
import type { PartyController } from '../state/useParty';
import { Avatar, BigButton, Segmented } from '../components/bits';
import { burst } from '../fx';
import { playDrumroll, playPop, playTada, unlockAudio } from '../audio';

type Step = 'idle' | 'spinning' | 'number' | 'giver';

export function DrawScreen({
  state,
  update,
  onFinish,
}: PartyController & { onFinish: () => void }) {
  // Mid-party reload: re-show the last reveal so nothing is silently skipped.
  const [step, setStep] = useState<Step>(() =>
    state.draws.length > 0 ? 'number' : 'idle',
  );
  const [spin, setSpin] = useState(1);
  const [manual, setManual] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  const person = currentPerson(state);
  const lastDraw =
    state.draws.length > 0 ? state.draws[state.draws.length - 1] : null;
  const activeDraw = step === 'idle' ? null : lastDraw;
  const activePerson = activeDraw
    ? (state.people.find((p) => p.id === activeDraw.personId) ?? null)
    : person;
  const gift = activeDraw
    ? (state.gifts.find((g) => g.number === activeDraw.giftNumber) ?? null)
    : null;
  const giver = gift?.giverId
    ? (state.people.find((p) => p.id === gift.giverId) ?? null)
    : null;
  const swapOther = activeDraw?.swappedWithPersonId
    ? (state.people.find((p) => p.id === activeDraw.swappedWithPersonId) ??
      null)
    : null;
  const pool = remainingNumbers(state);
  const isLast = state.phase === 'finished';
  const instant = state.settings.revealMode === 'instant';

  const startSpin = () => {
    unlockAudio();
    playDrumroll(1.7);
    update(drawNext);
    setStep('spinning');
    const all = state.gifts.map((g) => g.number);
    const iv = window.setInterval(
      () => setSpin(all[Math.floor(Math.random() * all.length)]),
      75,
    );
    timers.current.push(iv);
    const to = window.setTimeout(() => {
      window.clearInterval(iv);
      setStep('number');
      playPop();
    }, 1700);
    timers.current.push(to);
  };

  const onManual = (n: number) => {
    unlockAudio();
    playPop();
    update((s) => recordDraw(s, n));
    setStep('number');
  };

  const onOpen = () => {
    setStep('giver');
    playTada();
    burst();
  };

  const onNext = () => {
    if (isLast) onFinish();
    else setStep('idle');
  };

  const nextLabel = isLast ? 'ดูสรุปผล 🎉' : 'คนต่อไป →';

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center p-5">
      <div className="mb-2 flex items-center gap-3">
        <div className="flex gap-2">
          {state.people.map((p, i) => (
            <span
              key={p.id}
              className={`h-3 w-3 rounded-full ${
                i < state.draws.length ? 'bg-gold' : 'bg-white/15'
              }`}
            />
          ))}
        </div>
        <span className="text-cream/60">เหลือ {pool.length} ฉลาก</span>
      </div>

      <div className="relative flex w-full max-w-3xl flex-1 flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {step === 'idle' && person && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              className="flex flex-col items-center gap-6"
            >
              <Avatar emoji={person.emoji} className="h-28 w-28 text-6xl" />
              <h2 className="font-display text-4xl">
                ตาของ <span className="text-gold">{person.name}</span>!
              </h2>
              {manual ? (
                <div className="flex max-w-xl flex-wrap justify-center gap-3">
                  {pool.map((n) => (
                    <motion.button
                      key={n}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => onManual(n)}
                      className="font-display h-20 w-20 cursor-pointer rounded-2xl bg-gradient-to-b from-gold-2 to-gold text-4xl font-bold text-stage shadow-lg"
                    >
                      {n}
                    </motion.button>
                  ))}
                </div>
              ) : (
                <BigButton
                  onClick={startSpin}
                  className="!px-14 !py-8 !text-4xl"
                >
                  🎲 จับฉลาก!
                </BigButton>
              )}
            </motion.div>
          )}

          {step === 'spinning' && (
            <motion.div
              key="spin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-2"
            >
              <p className="text-2xl text-cream/70">
                {activePerson?.emoji} {activePerson?.name} กำลังจับ…
              </p>
              <div className="font-display text-[11rem] leading-none text-gold drop-shadow-[0_0_60px_rgba(245,196,81,0.45)]">
                {spin}
              </div>
            </motion.div>
          )}

          {(step === 'number' || step === 'giver') && activeDraw && (
            <motion.div
              key="reveal"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center gap-4 text-center"
            >
              <p className="text-2xl text-cream/80">
                {activePerson?.emoji} {activePerson?.name} จับได้
              </p>
              <div className="font-display text-[8rem] leading-none text-gold drop-shadow-[0_0_60px_rgba(245,196,81,0.45)]">
                เลข {activeDraw.giftNumber}
              </div>
              {gift?.hint && step === 'number' && (
                <p className="text-xl text-mint">คำใบ้: “{gift.hint}”</p>
              )}
              {activeDraw.ownGift && state.settings.ownGiftRule === 'keep' && (
                <p className="font-display text-3xl text-festive">
                  ได้ของขวัญตัวเอง! 🎁😂
                </p>
              )}
              {swapOther && (
                <p className="font-display text-2xl text-mint">
                  ฉลากสุดท้ายสลับกับ {swapOther.emoji} {swapOther.name}! 🔀
                </p>
              )}
              {step === 'giver' && (
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', bounce: 0.5 }}
                  className="font-display text-4xl"
                >
                  {giver ? (
                    <>
                      ของขวัญจาก…{' '}
                      <span className="text-festive">
                        {giver.emoji} {giver.name}
                      </span>
                      !
                    </>
                  ) : (
                    <>ไม่ระบุคนให้ 🤫</>
                  )}
                </motion.div>
              )}
              {step === 'number' && instant ? (
                <BigButton onClick={onOpen} tone="festive">
                  เปิดของขวัญ! 🎁
                </BigButton>
              ) : (
                <BigButton onClick={onNext}>
                  {step === 'number' && !instant && !isLast
                    ? 'คนต่อไป 🤫'
                    : nextLabel}
                </BigButton>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {step === 'idle' && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
          <Segmented
            value={manual ? 'manual' : 'app'}
            onChange={(v) => setManual(v === 'manual')}
            options={[
              { value: 'app', label: '📱 จับในแอป' },
              { value: 'manual', label: '📦 จดจากกล่องจริง' },
            ]}
          />
          {state.draws.length > 0 && (
            <button
              type="button"
              onClick={() => {
                update(undoLast);
                setStep('idle');
              }}
              className="cursor-pointer text-base text-cream/50 hover:text-festive"
            >
              ↩︎ เลิกทำรายการล่าสุด
            </button>
          )}
        </div>
      )}
    </div>
  );
}
