import { memo, useEffect, useState } from 'react';
import { HERO_SPRITE_SHEETS } from '../game/sprites';
import type { HeroId } from '../game/types';

type GuardianPose = 'idle' | 'guard' | 'attack' | 'special';

const IDLE_CYCLE_POSES: readonly GuardianPose[] = ['idle', 'idle', 'idle', 'guard'];

// Um único intervalo de 340ms compartilhado entre todos os palcos montados
let sharedTick = 0;
let sharedIntervalId: number | null = null;
const tickListeners = new Set<(tick: number) => void>();

function subscribeShowcaseTick(listener: (tick: number) => void): () => void {
  tickListeners.add(listener);
  if (sharedIntervalId === null) {
    sharedIntervalId = window.setInterval(() => {
      sharedTick = (sharedTick + 1) % 8;
      tickListeners.forEach((cb) => cb(sharedTick));
    }, 340);
  }
  return () => {
    tickListeners.delete(listener);
    if (tickListeners.size === 0 && sharedIntervalId !== null) {
      window.clearInterval(sharedIntervalId);
      sharedIntervalId = null;
    }
  };
}

function getHeroSheetBackgroundStyle(heroId: HeroId, pose: GuardianPose, tick: number) {
  const col =
    pose === 'special'
      ? 2
      : pose === 'attack'
        ? 3
        : pose === 'guard'
          ? 5
          : tick % 6;
  const row =
    pose === 'special'
      ? 4
      : pose === 'attack'
        ? 2
        : pose === 'guard'
          ? 3
          : 0;
  return {
    backgroundImage: `url(${HERO_SPRITE_SHEETS[heroId].url})`,
    backgroundSize: '600% 500%',
    backgroundPosition: `${col * 20}% ${row * 25}%`,
    backgroundRepeat: 'no-repeat',
    imageRendering: 'pixelated' as const,
  };
}

interface GuardianSpriteStageProps {
  heroId: HeroId;
  pose: GuardianPose;
  cycleGuardIdle?: boolean;
  ariaLabel: string;
  className?: string;
}

/**
 * Palco isolado do sprite do Guardião para que o tick de 340ms não re-renderize
 * MainMenu (nem abas estáticas como Relíquias/Códice).
 */
export const GuardianSpriteStage = memo(function GuardianSpriteStage({
  heroId,
  pose,
  cycleGuardIdle = false,
  ariaLabel,
  className,
}: GuardianSpriteStageProps) {
  const [tick, setTick] = useState(sharedTick);

  useEffect(() => {
    if (pose === 'special') return;
    return subscribeShowcaseTick(setTick);
  }, [pose]);

  const effectivePose: GuardianPose =
    cycleGuardIdle && pose === 'idle' ? IDLE_CYCLE_POSES[tick % 4] : pose;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={className}
      style={getHeroSheetBackgroundStyle(heroId, effectivePose, tick)}
    />
  );
});
