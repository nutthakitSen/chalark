import confetti from 'canvas-confetti';

const COLORS = ['#f5c451', '#ffd97a', '#e85d75', '#7fd8be', '#fdf6e3'];

export function burst(): void {
  void confetti({
    particleCount: 130,
    spread: 80,
    startVelocity: 42,
    origin: { y: 0.62 },
    colors: COLORS,
    disableForReducedMotion: true,
  });
}

export function fireworks(): void {
  const end = Date.now() + 1400;
  const frame = (): void => {
    void confetti({
      particleCount: 7,
      angle: 60,
      spread: 60,
      origin: { x: 0, y: 0.7 },
      colors: COLORS,
      disableForReducedMotion: true,
    });
    void confetti({
      particleCount: 7,
      angle: 120,
      spread: 60,
      origin: { x: 1, y: 0.7 },
      colors: COLORS,
      disableForReducedMotion: true,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}
