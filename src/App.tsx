import { useEffect, useState } from 'react';
import { useParty } from './state/useParty';
import { SetupScreen } from './screens/SetupScreen';
import { DrawScreen } from './screens/DrawScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { setMuted, unlockAudio } from './audio';
import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  const { state, update, reset } = useParty();
  const [showResults, setShowResults] = useState(
    () => state.phase === 'finished',
  );

  useEffect(() => {
    setMuted(!state.settings.sound);
  }, [state.settings.sound]);

  // iOS: audio must be unlocked from the first user gesture.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Keep the iPad awake during the draw where the API exists.
  useEffect(() => {
    if (state.phase !== 'drawing' || !('wakeLock' in navigator)) return;
    let cancelled = false;
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock
      .request('screen')
      .then((l) => {
        if (cancelled) void l.release();
        else lock = l;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (lock) void lock.release().catch(() => {});
    };
  }, [state.phase]);

  const controller = { state, update, reset };

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 px-5 pt-4">
        <span className="text-2xl">🎁</span>
        <h1 className="font-display text-xl text-gold">Chalark</h1>
        <span className="text-cream/50">จับฉลากของขวัญปีใหม่</span>
        <button
          type="button"
          onClick={() =>
            update((s) => ({
              ...s,
              settings: { ...s.settings, sound: !s.settings.sound },
            }))
          }
          className="ml-auto cursor-pointer rounded-xl bg-white/5 px-4 py-2 text-xl"
          aria-label="สลับเสียง"
        >
          {state.settings.sound ? '🔊' : '🔇'}
        </button>
      </header>

      <ErrorBoundary>
        {state.phase === 'setup' && <SetupScreen {...controller} />}
        {state.phase !== 'setup' && !showResults && (
          <DrawScreen {...controller} onFinish={() => setShowResults(true)} />
        )}
        {showResults && state.phase === 'finished' && (
          <ResultsScreen
            state={state}
            reset={() => {
              reset();
              setShowResults(false);
            }}
          />
        )}
      </ErrorBoundary>
    </div>
  );
}
