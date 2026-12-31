import { getActiveSynergies } from './data';
import type {
  ChapterDef,
  RunDirectorMemory,
  RunHeroStats,
  WaveWindowEntry,
} from './types';

export interface DirectorAssessment {
  pps: number;
  targetPower: number;
  delta: number;
  emaPerformance: number;
  tierLabel: 'Fôlego da Mata' | 'Equilibrada' | 'Mata Enfurecida' | 'Caçada Ancestral';
  hpScale: number;
  atkScale: number;
  speedScale: number;
  extraElites: number;
  goldBonusMult: number;
  bonusDropChance: number;
}

function safeFinite(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function createInitialDirectorMemory(): RunDirectorMemory {
  return {
    recentWaves: [],
    emaPerformance: 1.0,
    lastOfferedIds: [],
    ignoredCounts: {},
    rollsWithoutSignature: 0,
    rollsWithoutHighRarity: 0,
    rollsWithoutSynergyClose: 0,
  };
}

export function recordWavePerformance(
  memory: RunDirectorMemory,
  entry: WaveWindowEntry
): RunDirectorMemory {
  let waveScore = 1.0;

  const hpLostRatio = safeFinite(entry.hpLostRatio, 0);
  const endHpRatio = safeFinite(entry.endHpRatio, 1);
  const waveClearSeconds = safeFinite(entry.waveClearSeconds, 15);

  if (hpLostRatio < 0.15 && endHpRatio > 0.75) {
    waveScore += 0.22;
  } else if (hpLostRatio > 0.5) {
    waveScore -= 0.24;
  }

  if (endHpRatio < 0.3) {
    waveScore -= 0.18;
  }

  if (waveClearSeconds < 11) {
    waveScore += 0.14;
  } else if (waveClearSeconds > 26) {
    waveScore -= 0.14;
  }

  waveScore = clamp(waveScore, 0.6, 1.45);
  const prevEma = safeFinite(memory.emaPerformance, 1.0);
  const emaPerformance =
    memory.recentWaves.length === 0 ? waveScore : 0.45 * waveScore + 0.55 * prevEma;

  const recentWaves = [...memory.recentWaves, entry].slice(-3);

  return {
    ...memory,
    recentWaves,
    emaPerformance: Number(clamp(emaPerformance, 0.6, 1.45).toFixed(3)),
  };
}

export function computePlayerPowerScore(stats: RunHeroStats): number {
  const interval = Math.max(0.15, safeFinite(stats.attackInterval, 1.0));
  const atk = safeFinite(stats.atk, 0);
  const shieldToAtkRatio = safeFinite(stats.shieldToAtkRatio, 0);
  const waveShield = safeFinite(stats.waveShield, 0);
  const critChance = safeFinite(stats.critChance, 0);
  const critMult = safeFinite(stats.critMult, 1.5);
  const multiStrike = Math.max(1, safeFinite(stats.multiStrike, 1));
  const chainLightning = safeFinite(stats.chainLightning, 0);
  const chainCritChance = safeFinite(stats.chainCritChance, 0);
  const splashRadius = safeFinite(stats.splashRadius, 0);
  const fireTrailDps = safeFinite(stats.fireTrailDps, 0);
  const poisonDps = safeFinite(stats.poisonDps, 0);
  const poisonMaxStacks = safeFinite(stats.poisonMaxStacks, 1);
  const executeThreshold = safeFinite(stats.executeThreshold, 0);
  const abyssMarkBonus = safeFinite(stats.abyssMarkBonus, 0);
  const lifesteal = safeFinite(stats.lifesteal, 0);
  const furyLifesteal = safeFinite(stats.furyLifesteal, 0);
  const maxHp = safeFinite(stats.maxHp, 100);
  const armor = safeFinite(stats.armor, 0);
  const thornsRatio = safeFinite(stats.thornsRatio, 0);

  const effectiveAtk = atk + shieldToAtkRatio * waveShield * 0.65;
  const critFactor = 1 + clamp(critChance, 0, 1) * Math.max(0, critMult - 1);
  const hitsPerTurn = Math.max(1, safeFinite(stats.hitsPerTurn, 1));
  const turnHitFactor = 0.15 + hitsPerTurn * 0.85;

  const directDps = (effectiveAtk * multiStrike * turnHitFactor * critFactor) / interval;
  const chainDps =
    chainLightning *
    0.35 *
    effectiveAtk *
    (1 + chainCritChance * Math.max(0, critMult - 1) * 0.5);
  const splashDps = splashRadius * 0.18;
  const hazardDps = fireTrailDps * 0.45 + poisonDps * (1 + Math.max(0, poisonMaxStacks - 1) * 0.25);
  const executeBonus = executeThreshold * 45 + abyssMarkBonus * 45;

  const offensiveScore =
    directDps + poisonDps * 0.1 + chainDps + splashDps + hazardDps + executeBonus;

  const sustainMult = 1 + lifesteal * 0.9 + furyLifesteal * 0.4;
  const survivabilityScore =
    (maxHp * 0.16 + waveShield * 0.22 + armor * 2.4 + thornsRatio * 18) * sustainMult;

  const activeSynergies = getActiveSynergies(stats.acquiredSkills);
  const synergyMultiplier = 1 + activeSynergies.length * 0.1;

  return Number(safeFinite((offensiveScore + survivabilityScore) * synergyMultiplier, 0).toFixed(2));
}

function computeTargetPower(wave: number, chapter: ChapterDef): number {
  const safeWave = Math.max(1, safeFinite(wave, 1));
  const chapterBaseline = 0.65 + safeFinite(chapter.enemyScale, 1) * 0.35;
  return 84 * chapterBaseline * Math.pow(1.19, safeWave - 1);
}

export function evaluateWaveDirector(
  wave: number,
  chapter: ChapterDef,
  stats: RunHeroStats,
  memory?: RunDirectorMemory
): DirectorAssessment {
  const safeWave = Math.max(1, safeFinite(wave, 1));
  const pps = computePlayerPowerScore(stats);
  const targetPower = Math.max(1, safeFinite(computeTargetPower(safeWave, chapter), 84));
  const staticDelta = pps / targetPower;
  const emaPerformance =
    memory && memory.recentWaves.length > 0 ? safeFinite(memory.emaPerformance, 1.0) : 1.0;
  const delta = Number(safeFinite(staticDelta * 0.65 + emaPerformance * 0.35, 1.0).toFixed(3));

  let tierLabel: DirectorAssessment['tierLabel'];
  if (delta < 0.8) {
    tierLabel = 'Fôlego da Mata';
  } else if (delta <= 1.2) {
    tierLabel = 'Equilibrada';
  } else if (delta <= 1.48) {
    tierLabel = 'Mata Enfurecida';
  } else {
    tierLabel = 'Caçada Ancestral';
  }

  const hpScale =
    delta < 1
      ? clamp(0.85 + ((delta - 0.55) / 0.45) * 0.15, 0.85, 1.0)
      : clamp(1.0 + (delta - 1.0) * 0.92, 1.0, 3.6);

  const atkScale =
    delta < 1
      ? clamp(0.85 + ((delta - 0.55) / 0.45) * 0.15, 0.85, 1.0)
      : clamp(1.0 + (delta - 1.0) * 0.55, 1.0, 2.35);

  const speedScale =
    delta < 1
      ? clamp(0.94 + ((delta - 0.55) / 0.45) * 0.06, 0.94, 1.0)
      : clamp(1.0 + (delta - 1.0) * 0.24, 1.0, 1.16);

  const rawExtraElites = safeWave <= 2 ? 0 : delta > 1.48 ? 2 : delta > 1.28 ? 1 : 0;
  const extraElites = Math.max(0, Math.min(2, rawExtraElites));

  const goldBonusMult =
    delta <= 1.0
      ? 1.0
      : clamp(Number((1.0 + (delta - 1.0) * 0.38).toFixed(3)), 1.0, 1.25);

  const bonusDropChance =
    delta >= 0.82
      ? 0
      : clamp(Number((((0.82 - delta) / 0.32) * 0.28).toFixed(3)), 0, 0.28);

  return {
    pps,
    targetPower: Number(targetPower.toFixed(2)),
    delta,
    emaPerformance,
    tierLabel,
    hpScale: Number(hpScale.toFixed(3)),
    atkScale: Number(atkScale.toFixed(3)),
    speedScale: Number(speedScale.toFixed(3)),
    extraElites,
    goldBonusMult,
    bonusDropChance,
  };
}
