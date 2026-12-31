import type { ChapterDef, ChapterId, ElementId, EnemyArchetype, MetaSave } from '../game/types';

export const CHAPTERS: Record<ChapterId, ChapterDef> = {
  1: {
    id: 1,
    name: 'Orla da Mata Virgem',
    biome: 'meadow',
    subtitle: 'Trilhas fechadas sob sumaúmas colossais e neblina dourada da floresta.',
    bgUrl: './art/stages/cap1_mata_virgem.png',
    bossName: 'Pai-do-Mato (Caipora Ancestral)',
    wavesPerChapter: 10,
    enemyScale: 1.0,
    goldScale: 1.0,
    unlockBestWave: 0,
  },
  2: {
    id: 2,
    name: 'Sertão das Pedras Lavradas',
    biome: 'ruins',
    subtitle: 'Lajedos rachados e itacoatiaras ancestrais gravadas com runas solares.',
    bgUrl: './art/stages/cap2_sertao_lavrado.png',
    bossName: 'Jurupari das Runas',
    wavesPerChapter: 10,
    enemyScale: 1.55,
    goldScale: 1.5,
    unlockBestWave: 5,
  },
  3: {
    id: 3,
    name: 'Mina do Ouro Maldito',
    biome: 'citadel',
    subtitle: 'Galerias subterrâneas de quartzo negro, tochas e veios profanados.',
    bgUrl: './art/stages/cap3_mina_maldita.png',
    bossName: 'Corpo-Seco da Lavra',
    wavesPerChapter: 10,
    enemyScale: 2.25,
    goldScale: 2.2,
    unlockBestWave: 10,
  },
  4: {
    id: 4,
    name: 'Garganta do Boitatá',
    biome: 'sanctum',
    subtitle: 'Abismo vulcânico iluminado pelo fogo-fátuo ancestral da grande serpente.',
    bgUrl: './art/stages/cap4_garganta_boitata.png',
    bossName: 'Boitatá, Soberano da Brasa',
    wavesPerChapter: 10,
    enemyScale: 3.15,
    goldScale: 3.2,
    unlockBestWave: 15,
  },
  5: {
    id: 5,
    name: 'Igapó das Almas',
    biome: 'igapo',
    subtitle: 'Floresta alagada sob neblina bioluminescente e águas escuras dos antigos espíritos.',
    bgUrl: './art/stages/cap5_igapo_almas.png',
    bossName: 'Anhangá, Senhor do Abismo',
    wavesPerChapter: 10,
    enemyScale: 4.15,
    goldScale: 4.5,
    unlockBestWave: 20,
  },
};

export const BOSS_HINTS: Record<ChapterId, string> = {
  1: 'Alterna Golpe Ancestral e Chamado da Mata (invoca Anhangás). Fase II aos 50% HP.',
  2: 'Dispara Rajadas Rúnicas à distância e renova escudo na Fase II (50% HP).',
  3: 'Deixa poças da Lavra Maldita no chão e drena vida ao acertar o guardião.',
  4: 'Invoca pilares sequenciais de fogo-fátuo e deixa brasas ardentes na arena.',
  5: 'Alterna Caçada Espectral, Espiral Abissal e poças malditas. Fase II ergue Domínio do Abismo.',
};

export const CHAPTER_TACTICAL_PROFILES: Record<
  ChapterId,
  {
    elements: ElementId[];
    archetypes: EnemyArchetype[];
    bossElement: ElementId;
    bossWeakSummary: string;
  }
> = {
  1: {
    elements: ['veneno', 'terra'],
    archetypes: ['enxame', 'distancia'],
    bossElement: 'veneno',
    bossWeakSummary: 'Pai-do-Mato sofre +25% contra Fogo.',
  },
  2: {
    elements: ['terra', 'fogo'],
    archetypes: ['blindado', 'distancia'],
    bossElement: 'terra',
    bossWeakSummary: 'Jurupari sofre +25% e perde carapaça contra Raio.',
  },
  3: {
    elements: ['agua', 'terra'],
    archetypes: ['blindado', 'suporte', 'distancia'],
    bossElement: 'agua',
    bossWeakSummary: 'Corpo-Seco sofre +25% contra Veneno.',
  },
  4: {
    elements: ['fogo', 'terra'],
    archetypes: ['colosso', 'distancia'],
    bossElement: 'fogo',
    bossWeakSummary: 'Boitatá sofre +25% contra Água.',
  },
  5: {
    elements: ['agua', 'veneno'],
    archetypes: ['colosso', 'suporte', 'distancia'],
    bossElement: 'agua',
    bossWeakSummary: 'Anhangá sofre +25% contra Veneno.',
  },
};

export function isChapterUnlocked(save: MetaSave, chapterId: ChapterId): boolean {
  return (
    chapterId === 1 ||
    save.bestWave >= CHAPTERS[chapterId].unlockBestWave ||
    (save.clearedChapters ?? []).includes((chapterId - 1) as ChapterId)
  );
}
