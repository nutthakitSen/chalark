/**
 * Festive sounds synthesized with WebAudio — zero asset files, works offline.
 * iOS rule: the context must be unlocked from a user gesture (first tap).
 */
let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(m: boolean): void {
  muted = m;
}

export function unlockAudio(): void {
  if (typeof window === 'undefined') return;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

function noise(c: AudioContext, duration: number): AudioBufferSourceNode {
  const len = Math.max(1, Math.floor(c.sampleRate * duration));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  return src;
}

export function playDrumroll(seconds = 1.7): void {
  const c = ctx;
  if (muted || !c) return;
  const t = c.currentTime;
  const src = noise(c, seconds + 0.1);
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1600;
  bp.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.22, t + 0.15);
  g.gain.setValueAtTime(0.22, t + Math.max(0.2, seconds - 0.15));
  g.gain.linearRampToValueAtTime(0.001, t + seconds);
  const lfo = c.createOscillator();
  lfo.frequency.value = 13;
  const lfoGain = c.createGain();
  lfoGain.gain.value = 0.1;
  lfo.connect(lfoGain);
  lfoGain.connect(g.gain);
  src.connect(bp);
  bp.connect(g);
  g.connect(c.destination);
  src.start(t);
  src.stop(t + seconds + 0.05);
  lfo.start(t);
  lfo.stop(t + seconds + 0.05);
}

export function playTada(): void {
  const c = ctx;
  if (muted || !c) return;
  const t = c.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = c.createGain();
    const start = t + i * 0.09;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
    o.connect(g);
    g.connect(c.destination);
    o.start(start);
    o.stop(start + 0.75);
  });
}

export function playFireworks(): void {
  const c = ctx;
  if (muted || !c) return;
  const t = c.currentTime;
  for (let i = 0; i < 3; i++) {
    const src = noise(c, 0.5);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    const start = t + i * 0.32;
    lp.frequency.setValueAtTime(5000, start);
    lp.frequency.exponentialRampToValueAtTime(200, start + 0.45);
    const g = c.createGain();
    g.gain.setValueAtTime(0.3, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
    src.connect(lp);
    lp.connect(g);
    g.connect(c.destination);
    src.start(start);
    src.stop(start + 0.5);
  }
}

export function playPop(): void {
  const c = ctx;
  if (muted || !c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(660, t);
  o.frequency.exponentialRampToValueAtTime(1320, t + 0.07);
  const g = c.createGain();
  g.gain.setValueAtTime(0.2, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + 0.13);
}
