import { describe, expect, it } from 'vitest';
import { createCupBoard } from '../src/game/physics';
import { HEROES } from '../src/data/heroes';
import type { HeroId } from '../src/game/types';

const HERO_IDS = Object.keys(HEROES) as HeroId[];
const ADD_BIAS: HeroId[] = ['iara', 'cuca', 'saci_perere', 'vitoria_regia'];

describe('Cálice Marajoara — geração de tabuleiro', () => {
  it('todo tabuleiro tem Pino de Divisão (1 base + assinatura) e 5 baldes com soma estável', () => {
    const SPLIT_BIAS: HeroId[] = ['tupa_guara', 'boto_cor_de_rosa'];
    for (const heroId of HERO_IDS) {
      for (const wave of [1, 4, 7]) {
        const b = createCupBoard(3, wave, 0, false, 1, 0, heroId);
        const split = b.pegs.filter((p) => p.kind === 'split').length;
        const expected = SPLIT_BIAS.includes(heroId) ? 3 : 1;
        expect(split, `${heroId} wave ${wave}`).toBe(expected);
        expect(b.buckets.length).toBe(5);
        const sum = b.buckets.reduce((a, x) => a + x.multiplier, 0);
        expect(sum, `${heroId} buckets`).toBeGreaterThanOrEqual(9);
        expect(sum).toBeLessThanOrEqual(10);
      }
    }
  });

  it('a posição do Pino de Divisão varia entre ondas', () => {
    const positions = [1, 2, 3].map((w) => {
      const b = createCupBoard(3, w, 0, false, 1, 0, 'mapinguari');
      const p = b.pegs.find((x) => x.kind === 'split')!;
      return `${Math.round(p.x)},${Math.round(p.y)}`;
    });
    expect(new Set(positions).size).toBeGreaterThan(1);
  });

  it('Guardiões de águas/veneno têm portal do meio como soma (add)', () => {
    for (const heroId of ADD_BIAS) {
      const b = createCupBoard(3, 4, 0, false, 1, 0, heroId);
      expect(b.gates[1].type, heroId).toBe('add');
    }
    const b = createCupBoard(3, 4, 0, false, 1, 0, 'mapinguari');
    expect(b.gates[1].type).toBe('multiply');
  });

  it('assinatura de pinos por herói difere (bumper/ember/gold/split)', () => {
    const count = (h: HeroId, kind: string) =>
      createCupBoard(3, 4, 0, false, 1, 0, h).pegs.filter((p) => p.kind === kind).length;
    expect(count('mapinguari', 'bumper')).toBeGreaterThan(count('cuca', 'bumper'));
    expect(count('curupira', 'ember')).toBeGreaterThan(count('mapinguari', 'ember'));
    expect(count('cuca', 'gold')).toBeGreaterThan(count('mapinguari', 'gold'));
    expect(count('tupa_guara', 'split')).toBeGreaterThan(count('mapinguari', 'split'));
  });
});
