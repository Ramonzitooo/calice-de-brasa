import { describe, expect, it } from 'vitest';
import {
  createInitialRunStats,
  applyUpgradeCardToStats,
  applyRunRelicImmediate,
  UPGRADE_CARDS,
} from '../src/game/data';
import { CHAPTERS } from '../src/data/chapters';

const base = () =>
  createInitialRunStats('cuca', { weapon: 0, armor: 0, ring: 0, chalice: 0 }, CHAPTERS[1]);

describe('cartas de Altar e relíquias de run', () => {
  it('Veneno da Jibóia aumenta veneno/s e carga máxima', () => {
    const card = UPGRADE_CARDS.find((c) => c.id === 'jiboia_venom')!;
    expect(card).toBeTruthy();
    const before = base();
    const { nextStats } = applyUpgradeCardToStats(before, card);
    expect(nextStats.poisonDps).toBeGreaterThan(before.poisonDps);
    expect(nextStats.poisonMaxStacks).toBeGreaterThan(before.poisonMaxStacks ?? 1);
  });

  it('Tacape de Ipê-Roxo aumenta ATK', () => {
    const card = UPGRADE_CARDS.find((c) => c.id === 'forged_edge')!;
    const before = base();
    const { nextStats } = applyUpgradeCardToStats(before, card);
    expect(nextStats.atk).toBeGreaterThan(before.atk);
  });

  it('Presas do Morcego concede +8% roubo de vida e entra em runRelics', () => {
    const before = base();
    const next = applyRunRelicImmediate(before, 'presa_morcego');
    expect(next.lifesteal).toBeCloseTo(before.lifesteal + 0.08, 5);
    expect(next.runRelics).toContain('presa_morcego');
  });

  it('relíquia duplicada não reaplica efeito', () => {
    const once = applyRunRelicImmediate(base(), 'presa_morcego');
    const twice = applyRunRelicImmediate(once, 'presa_morcego');
    expect(twice.lifesteal).toBeCloseTo(once.lifesteal, 5);
  });
});
