import { describe, expect, it } from 'vitest';
import { createBattleState, stepBattleState, buildWaveWindowEntry } from '../src/game/combat';
import { createInitialRunStats } from '../src/game/data';
import {
  createInitialDirectorMemory,
  recordWavePerformance,
} from '../src/game/director';
import { CHAPTERS } from '../src/data/chapters';
import { HEROES } from '../src/data/heroes';
import type { ChapterId, HeroId } from '../src/game/types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DT = 0.05;
const MAX_TURNS = 260;
const MAX_SIM_SECONDS = 1200;

interface RunResult {
  cleared: number;
  stalemates: number;
}

function simulateRun(heroId: HeroId, chapterId: ChapterId, seed: number): RunResult {
  const prevRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    const chapter = CHAPTERS[chapterId];
    let stats = createInitialRunStats(
      heroId,
      { weapon: 0, armor: 0, ring: 0, chalice: 0 },
      chapter
    );
    let memory = createInitialDirectorMemory();
    let cleared = 0;
    let stalemates = 0;
    for (let wave = 1; wave <= 10; wave++) {
      const state = createBattleState(wave, stats, chapter, memory, 0, 'safe_clearing');
      let t = 0;
      while (
        state.outcome === 'ongoing' &&
        t < MAX_SIM_SECONDS &&
        state.turnNumber <= MAX_TURNS
      ) {
        stepBattleState(state, DT, true, { autoTurn: true });
        t += DT;
      }
      if (state.outcome === 'ongoing') stalemates++;
      if (state.outcome !== 'won') break;
      cleared++;
      stats = { ...state.heroStats, atk: state.heroStats.atk + 3 };
      memory = recordWavePerformance(memory, buildWaveWindowEntry(state));
    }
    return { cleared, stalemates };
  } finally {
    Math.random = prevRandom;
  }
}

const HERO_IDS = Object.keys(HEROES) as HeroId[];

describe('balanceamento v10.3 (regressão, piloto automático, +3 ATQ/onda, sem meta)', () => {
  const results = HERO_IDS.map((heroId) => ({
    heroId,
    ...simulateRun(heroId, 1, 11001),
  }));

  it('nenhum impasse (onda sem fim em 260 turnos) no Capítulo 1', () => {
    const total = results.reduce((a, r) => a + r.stalemates, 0);
    expect(total).toBe(0);
  });

  it('média de ondas vencidas no Capítulo 1 >= 5.0', () => {
    const avg = results.reduce((a, r) => a + r.cleared, 0) / results.length;
    expect(avg).toBeGreaterThanOrEqual(5.0);
  });

  it('todo Guardião vence ao menos 3 ondas no Capítulo 1 (paridade)', () => {
    for (const r of results) {
      expect(r.cleared, `${r.heroId} venceu ${r.cleared} ondas`).toBeGreaterThanOrEqual(3);
    }
  });
});
