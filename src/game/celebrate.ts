import confetti from 'canvas-confetti';

const PALETTE = ['#fbbf24', '#f59e0b', '#c2781a', '#fde047', '#4ade80', '#2dd4bf'];

export function celebrateVictory(): void {
  const base = { colors: PALETTE, disableForReducedMotion: true, zIndex: 90 };
  confetti({ ...base, particleCount: 90, spread: 78, origin: { y: 0.6 } });
  window.setTimeout(
    () => confetti({ ...base, particleCount: 45, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }),
    180
  );
  window.setTimeout(
    () => confetti({ ...base, particleCount: 45, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }),
    320
  );
}

export function celebrateLevelUp(): void {
  confetti({
    colors: PALETTE,
    particleCount: 60,
    spread: 100,
    scalar: 0.9,
    origin: { y: 0.5 },
    disableForReducedMotion: true,
    zIndex: 90,
  });
}
