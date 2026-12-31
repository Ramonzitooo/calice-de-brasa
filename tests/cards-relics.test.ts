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

  it('Coração de Sumaúma aumenta HP máximo e cura', () => {
    const card = UPGRADE_CARDS.find((c) => c.id === 'coracao_sumauma')!;
    const before = base();
    const { nextStats } = applyUpgradeCardToStats(before, card);
    expect(nextStats.maxHp).toBeGreaterThan(before.maxHp);
    expect(nextStats.hp).toBeGreaterThan(before.hp);
  });

  it('Olho de Gavião-Real aumenta chance crítica (teto 95%)', () => {
    const card = UPGRADE_CARDS.find((c) => c.id === 'olho_gaviao')!;
    const before = base();
    const { nextStats } = applyUpgradeCardToStats(before, card);
    expect(nextStats.critChance).toBeGreaterThan(before.critChance);
    expect(nextStats.critChance).toBeLessThanOrEqual(0.95);
  });

  it('Pena de Guará concede +10 de carga Suprema por abate', () => {
    const before = base();
    const next = applyRunRelicImmediate(before, 'pena_guara');
    expect(next.bonusUltPerKill).toBe(before.bonusUltPerKill + 10);
    expect(next.runRelics).toContain('pena_guara');
  });

  it('Garra da Onça-Preta aumenta ATK e dano crítico', () => {
    const card = UPGRADE_CARDS.find((c) => c.id === 'garra_onca')!;
    const before = base();
    const { nextStats } = applyUpgradeCardToStats(before, card);
    expect(nextStats.atk).toBeGreaterThan(before.atk);
    expect(nextStats.critMult).toBeGreaterThan(before.critMult);
  });

  it('Casca de Tatu-Canastra aumenta armadura e escudo por onda', () => {
    const card = UPGRADE_CARDS.find((c) => c.id === 'casca_tatu')!;
    const before = base();
    const { nextStats } = applyUpgradeCardToStats(before, card);
    expect(nextStats.armor).toBeGreaterThan(before.armor);
    expect(nextStats.waveShield).toBeGreaterThan(before.waveShield);
  });

  it('Olho de Tucano concede +6% crítico (teto 95%)', () => {
    const before = base();
    const next = applyRunRelicImmediate(before, 'olho_tucano');
    expect(next.critChance).toBeCloseTo(Math.min(0.95, before.critChance + 0.06), 5);
  });
});
