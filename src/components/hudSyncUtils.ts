import type { RunHeroStats } from '../game/types';

function sameStringArray(a?: readonly string[], b?: readonly string[]): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function sameSkillsRecord(
  a: Readonly<Record<string, number>>,
  b: Readonly<Record<string, number>>
): boolean {
  if (a === b) return true;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (a[k] !== b[k]) return false;
  }
  return true;
}

/**
 * Compara os campos exibidos/consumidos fora do canvas para evitar clone e
 * re-render de App quando a simulação de batalha não produziu delta perceptível.
 */
export function areRunHeroStatsEquivalent(
  a: RunHeroStats,
  b: RunHeroStats
): boolean {
  if (a === b) return true;
  return (
    a.heroId === b.heroId &&
    Math.ceil(a.hp) === Math.ceil(b.hp) &&
    a.maxHp === b.maxHp &&
    Math.ceil(a.shield) === Math.ceil(b.shield) &&
    a.waveShield === b.waveShield &&
    a.armor === b.armor &&
    a.atk === b.atk &&
    a.attackInterval === b.attackInterval &&
    a.critChance === b.critChance &&
    a.critMult === b.critMult &&
    a.multiStrike === b.multiStrike &&
    a.moveTiles === b.moveTiles &&
    a.attackRangeTiles === b.attackRangeTiles &&
    a.hitsPerTurn === b.hitsPerTurn &&
    a.lifesteal === b.lifesteal &&
    a.chainLightning === b.chainLightning &&
    a.poisonDps === b.poisonDps &&
    a.splashRadius === b.splashRadius &&
    a.bonusBallsPerKill === b.bonusBallsPerKill &&
    a.bonusUltPerKill === b.bonusUltPerKill &&
    a.gateBonusValue === b.gateBonusValue &&
    a.goldBonusMult === b.goldBonusMult &&
    Math.floor(a.ultimateCharge) === Math.floor(b.ultimateCharge) &&
    a.dodgeCooldown === b.dodgeCooldown &&
    a.thornsRatio === b.thornsRatio &&
    a.shieldToAtkRatio === b.shieldToAtkRatio &&
    a.critPierce === b.critPierce &&
    a.fireTrailDps === b.fireTrailDps &&
    a.autoEvadeCooldown === b.autoEvadeCooldown &&
    a.poisonSlow === b.poisonSlow &&
    a.poisonMaxStacks === b.poisonMaxStacks &&
    a.chainCritChance === b.chainCritChance &&
    a.furyLifesteal === b.furyLifesteal &&
    a.executeThreshold === b.executeThreshold &&
    a.executeHealPct === b.executeHealPct &&
    a.abyssMarkBonus === b.abyssMarkBonus &&
    a.mode === b.mode &&
    a.nextWaveBonusUlt === b.nextWaveBonusUlt &&
    a.dissonantCount === b.dissonantCount &&
    a.corruptedMutationActive === b.corruptedMutationActive &&
    a.audacityBonusActive === b.audacityBonusActive &&
    a.ascensionLevel === b.ascensionLevel &&
    sameStringArray(a.oaths, b.oaths) &&
    sameStringArray(a.runRelics, b.runRelics) &&
    sameStringArray(a.dailyMutators, b.dailyMutators) &&
    sameStringArray(a.activeFusions, b.activeFusions) &&
    sameSkillsRecord(a.acquiredSkills, b.acquiredSkills)
  );
}

/**
 * Snapshot mutável seguro para comparação contra `state.heroStats` no loop do canvas.
 * Copia rasamente arrays/records para detectar mutações in-place feitas pelo motor.
 */
export function cloneHeroStatsSnapshot(stats: RunHeroStats): RunHeroStats {
  return {
    ...stats,
    acquiredSkills: { ...stats.acquiredSkills },
    oaths: [...stats.oaths],
    runRelics: [...stats.runRelics],
    dailyMutators: [...stats.dailyMutators],
    activeFusions: stats.activeFusions ? [...stats.activeFusions] : undefined,
  };
}
