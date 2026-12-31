import type { DirectorAssessment } from './director';
import {
  BOIUNA_BOSS_META,
  BOSS_HINTS,
  CHAPTERS,
  CHAPTER_TACTICAL_PROFILES,
  CHEST_ART_URL,
  CORRUPTED_MUTATIONS,
  ENEMY_ROLE_TAGS,
  ENEMY_TACTICAL_PROFILES,
  ENEMY_TEMPLATES,
  EVENT_ART_URL,
  FUSION_RECIPES,
  HEROES,
  HERO_AFFINITY_PROFILES,
  HERO_EVOLUTION_ROOTS,
  HERO_TACTICAL_PROFILES,
  RUN_RELICS,
  SYNERGIES,
  UPGRADE_CARDS,
  applyRunRelicImmediate,
  draftRunRelics,
  getCardEvolutionState,
  getCardNameById,
  getCategoryCounts,
} from '../data';
import type {
  AchievementDef,
  ActiveContractProgress,
  AscensionDef,
  AscensionLevel,
  BossVariant,
  CardCategory,
  CardEvolutionState,
  ChapterDef,
  ChapterId,
  ContractDef,
  CorruptedMutationDef,
  DailyChallengeDef,
  DailyMutatorId,
  ElementId,
  ElementalReactionDef,
  ElementalReactionId,
  Enemy,
  EnemyArchetype,
  EnemyKind,
  EventChoiceDef,
  FolkloreEventDef,
  FolkloreEventId,
  FusionRecipeDef,
  GameModeId,
  HeroId,
  HeroMatchupResult,
  ItemAffinityRelation,
  MatchupTier,
  OathDef,
  OathId,
  RunDirectorMemory,
  RunHeroStats,
  RunRelicId,
  TrailModifierDef,
  TrailModifierId,
  UpgradeCard,
  WaveAnomalyDef,
  WaveAnomalyId,
  WavePreview,
  WavePreviewEntry,
} from './types';

export * from '../data';

export const GAME_MODES: Array<{
  id: GameModeId;
  name: string;
  subtitle: string;
  badge: string;
  rules: string;
}> = [
  {
    id: 'campaign',
    name: 'Campanha',
    subtitle: '5 Capítulos × 10 ondas',
    badge: 'Clássico',
    rules: 'Enfrente cada bioma, escolha oferendas, baús e a Encruzilhada.',
  },
  {
    id: 'boss_rush',
    name: 'Provação dos Soberanos',
    subtitle: '5 Chefes seguidos',
    badge: '+60% Ouro',
    rules: 'Apenas os 5 Chefes com escolta, +8 Esferas iniciais e Baú após cada vitória.',
  },
  {
    id: 'daily',
    name: 'Ritual do Dia',
    subtitle: 'Seed fixa diária',
    badge: '+150 Ouro/dia',
    rules: 'Guardião liberado por 24h com 2 mutadores globais e Baú Diário inédito.',
  },
  {
    id: 'abyss_frenzy',
    name: 'Frenesi do Abismo',
    subtitle: 'Sobrevivência infinita',
    badge: 'Sem limite',
    rules: 'Anomalia ativa desde a onda 2 com chefe a cada 5 ondas e Ouro crescente.',
  },
];

export const DAILY_MUTATORS: Record<
  DailyMutatorId,
  { id: DailyMutatorId; name: string; desc: string }
> = {
  crit_festival: {
    id: 'crit_festival',
    name: 'Lua da Harpia',
    desc: '+25% Chance Crítica • Inimigos +25% HP',
  },
  golden_rain: {
    id: 'golden_rain',
    name: 'Febre do Garimpo',
    desc: '+50% Ouro • Inimigos +20% vel.',
  },
  fragile_power: {
    id: 'fragile_power',
    name: 'Lâmina da Onça',
    desc: '+35% ATK • -20% HP Máx.',
  },
  abundant_chalice: {
    id: 'abundant_chalice',
    name: 'Cálice Transbordante',
    desc: '+1 Portal & +5 Esferas • +1 Elite/onda',
  },
  swift_ult: {
    id: 'swift_ult',
    name: 'Frenesi Ancestral',
    desc: '+50% carga Suprema • Inimigos atacam +18% rápido',
  },
};

const DAILY_TITLES = [
  'Vigília do Eclipse',
  'Sinal de Jurupari',
  'Oferenda das Águas',
  'Rito da Terra Vermelha',
  'Trilha do Fogo-Fátuo',
  'Chamado das Sumaúmas',
];

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateRunSeedCode(): string {
  const num = Math.floor(10000 + Math.random() * 89999);
  return `BRASA-${num}`;
}

export function parseRunSeedCode(raw: string): number {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return 0;
  return hashDateKey(cleaned);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallenge(dateKey = getLocalDateKey()): DailyChallengeDef {
  const seed = hashDateKey(dateKey);
  const rng = mulberry32(seed);
  const chapterId = ((Math.floor(rng() * 5) % 5) + 1) as ChapterId;
  const heroIds: HeroId[] = [
    'mapinguari',
    'curupira',
    'cuca',
    'tupa_guara',
    'iara',
    'saci_perere',
    'lobisomem',
    'mula_sem_cabeca',
    'boto_cor_de_rosa',
    'vitoria_regia',
  ];
  const heroId = heroIds[Math.floor(rng() * heroIds.length) % heroIds.length];
  const mutatorPool: DailyMutatorId[] = [
    'crit_festival',
    'golden_rain',
    'fragile_power',
    'abundant_chalice',
    'swift_ult',
  ];
  const firstIdx = Math.floor(rng() * mutatorPool.length) % mutatorPool.length;
  const first = mutatorPool[firstIdx];
  mutatorPool.splice(firstIdx, 1);
  const second = mutatorPool[Math.floor(rng() * mutatorPool.length) % mutatorPool.length];
  const title = DAILY_TITLES[Math.floor(rng() * DAILY_TITLES.length) % DAILY_TITLES.length];
  return {
    dateKey,
    seed,
    chapterId,
    heroId,
    mutators: [first, second],
    title,
  };
}

export const WAVE_ANOMALIES: Record<WaveAnomalyId, WaveAnomalyDef> = {
  ember_rain: {
    id: 'ember_rain',
    name: 'Chuva de Brasas',
    description: '+25% Chance Crítica durante toda a onda.',
    badgeColor: '#fb923c',
  },
  gold_fog: {
    id: 'gold_fog',
    name: 'Névoa do Garimpo',
    description: '+40% Ouro em abates • Hordas +15% mais velozes.',
    badgeColor: '#fbbf24',
  },
  chalice_frenzy: {
    id: 'chalice_frenzy',
    name: 'Frenesi do Cálice',
    description: '+1 Esfera extra garantida por inimigo abatido.',
    badgeColor: '#22d3ee',
  },
  golden_spirit: {
    id: 'golden_spirit',
    name: 'Saci Dourado',
    description: 'Um Saci veloz surge na onda: abata-o para +35 Ouro e +4 Esferas!',
    badgeColor: '#fde047',
  },
  iara_tide: {
    id: 'iara_tide',
    name: 'Maré de Iara',
    description: 'Cada abate restaura 4% do HP máximo do Guardião.',
    badgeColor: '#2dd4bf',
  },
  pedra_afiar: {
    id: 'pedra_afiar',
    name: 'Pedra de Afiar',
    description: '+15% de Ataque do Guardião durante toda a onda.',
    badgeColor: '#f87171',
  },
  neblina_protetora: {
    id: 'neblina_protetora',
    name: 'Neblina Protetora',
    description: '+20 de Escudo inicial e +20 de Escudo por onda nesta onda.',
    badgeColor: '#93c5fd',
  },
};

export function getWaveAnomaly(
  wave: number,
  chapterId: ChapterId,
  mode: GameModeId = 'campaign',
  seedOffset = 0
): WaveAnomalyDef | null {
  if (wave <= 1 || mode === 'boss_rush') return null;
  const order: WaveAnomalyId[] = ['ember_rain', 'gold_fog', 'chalice_frenzy', 'golden_spirit', 'iara_tide', 'pedra_afiar', 'neblina_protetora'];
  if (mode === 'abyss_frenzy') {
    const bucket = Math.floor((wave - 2) / 3);
    const id = order[(bucket + chapterId + Math.abs(seedOffset)) % order.length];
    return WAVE_ANOMALIES[id];
  }
  const activeOnWave =
    wave === 2 || wave === 4 || wave === 6 || wave === 8 || wave === 9 || (wave >= 12 && wave % 2 === 0);
  if (!activeOnWave) return null;
  const id = order[(wave * 7 + chapterId * 13 + Math.abs(seedOffset)) % order.length];
  return WAVE_ANOMALIES[id];
}

export const ENCRUZILHADA_CHOICES: EventChoiceDef[] = [
  {
    id: 'fire_pact',
    title: 'Pacto da Fogueira',
    subtitle: 'Bravura Ardente',
    costDesc: '-18% HP Máximo atual',
    effectDesc: '+22% ATK e +10% Chance Crítica',
    imageUrl: './art/items/item-flame.png',
  },
  {
    id: 'iara_spring',
    title: 'Fonte da Iara',
    subtitle: 'Águas Curativas',
    effectDesc: 'Cura 45% HP Máx. e +25 Escudo/onda',
    imageUrl: './art/items/item-heart.png',
  },
  {
    id: 'prospector_bag',
    title: 'Bolsa do Garimpeiro',
    subtitle: 'Oferenda Dourada',
    effectDesc: '+45 Ouro imediato e +6 Esferas no Altar',
    imageUrl: './art/items/chest-marajoara.png',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_blood',
    name: 'Primeira Vigília',
    description: 'Abata 25 assombrações acumuladas.',
    rewardGold: 40,
    iconUrl: './art/items/item-sword.png',
    isUnlocked: (s) => (s.totalKills ?? 0) >= 25,
  },
  {
    id: 'hunter_300',
    name: 'Flagelo da Mata',
    description: 'Abata 300 assombrações acumuladas.',
    rewardGold: 120,
    iconUrl: './art/items/relic-tacape.png',
    isUnlocked: (s) => (s.totalKills ?? 0) >= 300,
  },
  {
    id: 'mata_purified',
    name: 'Orla Purificada',
    description: 'Conclua o Capítulo 1 (Pai-do-Mato).',
    rewardGold: 60,
    iconUrl: './art/items/item-shield.png',
    isUnlocked: (s) => (s.clearedChapters ?? []).includes(1),
  },
  {
    id: 'all_chapters',
    name: 'Lenda dos 4 Biomas',
    description: 'Vença todos os 4 Capítulos da Campanha.',
    rewardGold: 200,
    iconUrl: './art/items/chest-marajoara.png',
    isUnlocked: (s) => (s.clearedChapters ?? []).length >= 4,
  },
  {
    id: 'crit_master',
    name: 'Olho de Harpia',
    description: 'Cause um acerto crítico de 300 ou mais.',
    rewardGold: 80,
    iconUrl: './art/items/item-crosshair.png',
    isUnlocked: (s) => (s.highestCrit ?? 0) >= 300,
  },
  {
    id: 'dodge_dancer',
    name: 'Passos Trocados',
    description: 'Realize 25 esquivas táticas acumuladas.',
    rewardGold: 60,
    iconUrl: './art/items/item-shield.png',
    isUnlocked: (s) => (s.totalDodges ?? 0) >= 25,
  },
  {
    id: 'pulse_adept',
    name: 'Mestre do Cálice',
    description: 'Acione o Pulso do Cálice 10 vezes.',
    rewardGold: 70,
    iconUrl: './art/calice-marajoara.png',
    isUnlocked: (s) => (s.totalPulsesUsed ?? 0) >= 10,
  },
  {
    id: 'saci_hunter',
    name: 'Caçador do Redemoinho',
    description: 'Abata pelo menos 1 Saci Dourado.',
    rewardGold: 75,
    iconUrl: './art/items/chest-marajoara.png',
    isUnlocked: (s) => (s.totalGoldenSpirits ?? 0) >= 1,
  },
  {
    id: 'synergy_weaver',
    name: 'Tecelão de Sinergias',
    description: 'Ative 2 sinergias simultâneas em uma run.',
    rewardGold: 90,
    iconUrl: './art/items/item-sparkles.png',
    isUnlocked: (s) => (s.maxSynergiesInRun ?? 0) >= 2,
  },
  {
    id: 'boss_rush_victor',
    name: 'Algoz dos Soberanos',
    description: 'Vença a Provação dos Soberanos (Boss Rush).',
    rewardGold: 150,
    iconUrl: './art/items/relic-tacape.png',
    isUnlocked: (s) => (s.bossRushClears ?? 0) >= 1,
  },
  {
    id: 'daily_ritualist',
    name: 'Devoto do Ritual',
    description: 'Complete um Ritual do Dia (Desafio Diário).',
    rewardGold: 100,
    iconUrl: './art/items/event-encruzilhada.png',
    isUnlocked: (s) => Boolean(s.lastDailyCompletedDate),
  },
  {
    id: 'abyss_walker',
    name: 'Andarilho do Abismo',
    description: 'Alcance a Onda 12 no Frenesi do Abismo.',
    rewardGold: 140,
    iconUrl: './art/items/item-flame.png',
    isUnlocked: (s) => (s.bestAbyssWave ?? 0) >= 12,
  },
  {
    id: 'ouro_hoarder',
    name: 'Cofre Marajoara',
    description: 'Acumule 1000 de Ouro no santuário.',
    rewardGold: 100,
    iconUrl: './art/items/power-gold.png',
    isUnlocked: (s) => (s.gold ?? 0) >= 1000,
  },
  {
    id: 'veteran',
    name: 'Veterano do Terreiro',
    description: 'Complete 10 expedições.',
    rewardGold: 120,
    iconUrl: './art/items/relic-couro-tapir.png',
    isUnlocked: (s) => (s.runsCompleted ?? 0) >= 10,
  },
];

export const CONTRACTS: ContractDef[] = [
  {
    id: 'slay_20',
    title: 'Caça às Assombrações',
    description: 'Abata 20 inimigos em combate.',
    target: 20,
    rewardGold: 45,
    iconUrl: './art/items/item-sword.png',
  },
  {
    id: 'dodge_6',
    title: 'Dança da Esquiva',
    description: 'Execute 6 esquivas táticas.',
    target: 6,
    rewardGold: 40,
    iconUrl: './art/items/item-shield.png',
  },
  {
    id: 'waves_4',
    title: 'Vigília Firme',
    description: 'Supere 4 ondas em qualquer modo.',
    target: 4,
    rewardGold: 55,
    iconUrl: './art/items/item-heart.png',
  },
  {
    id: 'pulses_3',
    title: 'Ressonância do Barro',
    description: 'Dispare o Pulso do Cálice 3 vezes.',
    target: 3,
    rewardGold: 45,
    iconUrl: './art/calice-marajoara.png',
  },
  {
    id: 'crit_150',
    title: 'Golpe Certeiro',
    description: 'Alcance 150 de dano em um crítico.',
    target: 150,
    rewardGold: 50,
    iconUrl: './art/items/item-crosshair.png',
  },
  {
    id: 'bosses_2',
    title: 'Queda dos Titãs',
    description: 'Derrote 2 chefes ou mini-chefes.',
    target: 2,
    rewardGold: 75,
    iconUrl: './art/items/item-bolt.png',
  },
  {
    id: 'gold_180',
    title: 'Garimpo Sagrado',
    description: 'Acumule 180 Ouro em recompensas de ondas.',
    target: 180,
    rewardGold: 60,
    iconUrl: './art/items/chest-marajoara.png',
  },
  {
    id: 'synergy_1',
    title: 'Círculo Completo',
    description: 'Ative 1 sinergia ancestral em combate.',
    target: 1,
    rewardGold: 55,
    iconUrl: './art/items/item-sparkles.png',
  },
];

export interface ContractProgressDelta {
  kills?: number;
  dodges?: number;
  waves?: number;
  pulses?: number;
  highestCrit?: number;
  bosses?: number;
  gold?: number;
  synergies?: number;
}

export function advanceContracts(
  active: ActiveContractProgress[],
  delta: ContractProgressDelta
): {
  nextActive: ActiveContractProgress[];
  completed: ContractDef[];
  goldAwarded: number;
} {
  const working: ActiveContractProgress[] = active.map((c) => ({ ...c }));
  const completed: ContractDef[] = [];
  let goldAwarded = 0;

  const remainingIds = new Set(working.map((w) => w.id));

  for (let i = 0; i < working.length; i++) {
    const entry = working[i];
    const def = CONTRACTS.find((c) => c.id === entry.id);
    if (!def) continue;

    let nextProgress = entry.progress;
    if (entry.id === 'slay_20') nextProgress += delta.kills ?? 0;
    else if (entry.id === 'dodge_6') nextProgress += delta.dodges ?? 0;
    else if (entry.id === 'waves_4') nextProgress += delta.waves ?? 0;
    else if (entry.id === 'pulses_3') nextProgress += delta.pulses ?? 0;
    else if (entry.id === 'bosses_2') nextProgress += delta.bosses ?? 0;
    else if (entry.id === 'gold_180') nextProgress += delta.gold ?? 0;
    else if (entry.id === 'crit_150') nextProgress = Math.max(nextProgress, delta.highestCrit ?? 0);
    else if (entry.id === 'synergy_1') nextProgress = Math.max(nextProgress, delta.synergies ?? 0);

    if (nextProgress >= def.target) {
      completed.push(def);
      goldAwarded += def.rewardGold;
      remainingIds.delete(entry.id);
      const replacements = CONTRACTS.filter((c) => !remainingIds.has(c.id) && c.id !== def.id);
      const pick =
        replacements.length > 0
          ? replacements[Math.floor(Math.random() * replacements.length)]
          : def;
      working[i] = { id: pick.id, progress: 0 };
      remainingIds.add(pick.id);
    } else {
      working[i] = { ...entry, progress: nextProgress };
    }
  }

  return { nextActive: working, completed, goldAwarded };
}

export function applyEncruzilhadaChoice(
  stats: RunHeroStats,
  choiceId: string
): { nextStats: RunHeroStats; bonusGold: number; bonusBalls: number } {
  if (choiceId === 'fire_pact') {
    const nextMax = Math.max(40, Math.round(stats.maxHp * 0.82));
    return {
      nextStats: {
        ...stats,
        maxHp: nextMax,
        hp: Math.min(nextMax, stats.hp),
        atk: Math.round(stats.atk * 1.22),
        critChance: Math.min(0.95, Number((stats.critChance + 0.1).toFixed(2))),
      },
      bonusGold: 0,
      bonusBalls: 0,
    };
  }
  if (choiceId === 'iara_spring') {
    const heal = Math.round(stats.maxHp * 0.45);
    return {
      nextStats: {
        ...stats,
        hp: Math.min(stats.maxHp, stats.hp + heal),
        waveShield: stats.waveShield + 25,
        shield: stats.shield + 25,
      },
      bonusGold: 0,
      bonusBalls: 0,
    };
  }
  return {
    nextStats: stats,
    bonusGold: 45,
    bonusBalls: 6,
  };
}

export const TRAIL_MODIFIERS: Record<TrailModifierId, TrailModifierDef> = {
  safe_clearing: {
    id: 'safe_clearing',
    name: 'Clareira Segura',
    subtitle: 'Rota Serena',
    riskDesc: 'Inimigos em força padrão',
    rewardDesc: 'Cura +22% HP Máx. ao iniciar a onda',
    isRisk: false,
    badgeColor: '#34d399',
  },
  gold_ambush: {
    id: 'gold_ambush',
    name: 'Emboscada Dourada',
    subtitle: 'Risco & Fortuna',
    riskDesc: 'Inimigos +20% HP',
    rewardDesc: '+65% Ouro nesta onda',
    isRisk: true,
    badgeColor: '#fbbf24',
  },
  chalice_nest: {
    id: 'chalice_nest',
    name: 'Ninho do Cálice',
    subtitle: 'Chuva de Esferas',
    riskDesc: 'Inimigos +15% ATK',
    rewardDesc: '+1 Esfera garantida por abate',
    isRisk: true,
    badgeColor: '#38bdf8',
  },
  ancient_shrine: {
    id: 'ancient_shrine',
    name: 'Santuário Proibido',
    subtitle: 'Provação Ancestral',
    riskDesc: 'Inimigos +20% HP e +10% ATK',
    rewardDesc: 'Garante Baú de Relíquia após vencer',
    isRisk: true,
    badgeColor: '#c084fc',
  },
};

export function getTrailChoicePair(
  nextWave: number,
  chapterId: ChapterId,
  runSeed = 0
): [TrailModifierDef, TrailModifierDef] {
  const riskPool: TrailModifierId[] = ['gold_ambush', 'chalice_nest', 'ancient_shrine'];
  const idx =
    runSeed > 0
      ? Math.floor(mulberry32((runSeed + nextWave * 97 + chapterId * 31) >>> 0)() * riskPool.length)
      : (nextWave + chapterId) % riskPool.length;
  return [TRAIL_MODIFIERS.safe_clearing, TRAIL_MODIFIERS[riskPool[idx % riskPool.length]]];
}

export const FOLKLORE_EVENTS: Record<FolkloreEventId, FolkloreEventDef> = {
  encruzilhada: {
    id: 'encruzilhada',
    title: 'Encruzilhada dos Encantados',
    subtitle: 'Encontro da Mata',
    lore: 'Três espíritos aguardam entre as raízes. Cada caminho cobra um tributo diferente.',
    artUrl: EVENT_ART_URL,
    choices: ENCRUZILHADA_CHOICES,
  },
  fogueira_saci: {
    id: 'fogueira_saci',
    title: 'Fogueira do Saci',
    subtitle: 'Aposta no Redemoinho',
    lore: 'Um redemoinho de cinzas ri diante de você, oferecendo travessura ou impulso ancestral.',
    artUrl: './art/items/item-flame.png',
    choices: [
      {
        id: 'saci_bet',
        title: 'Aposta do Gorro',
        subtitle: 'Sorte & Esferas',
        costDesc: '-10% HP atual',
        effectDesc: '+9 Esferas e +35 Ouro na hora',
        imageUrl: './art/items/item-sparkles.png',
      },
      {
        id: 'saci_whirl',
        title: 'Dança do Redemoinho',
        subtitle: 'Impulso Supremo',
        effectDesc: '+60% Carga de Supremo e +6% Crítico',
        imageUrl: './art/items/item-bolt.png',
      },
      {
        id: 'saci_rest',
        title: 'Café da Mata',
        subtitle: 'Fôlego Seguro',
        effectDesc: 'Cura 35% HP Máx. e +4 Esferas',
        imageUrl: './art/items/item-heart.png',
      },
    ],
  },
  fonte_vitoria_regia: {
    id: 'fonte_vitoria_regia',
    title: 'Fonte da Vitória-Régia',
    subtitle: 'Espelho das Águas',
    lore: 'As pétalas iluminam o brejo e refletem a força latente do seu baralho.',
    artUrl: './art/items/item-heart.png',
    choices: [
      {
        id: 'lily_full_heal',
        title: 'Banho da Lua',
        subtitle: 'Restauração Plena',
        effectDesc: 'Cura 100% HP e +20 Escudo/onda',
        imageUrl: './art/items/item-heart.png',
      },
      {
        id: 'lily_evolve_card',
        title: 'Orvalho Ancestral',
        subtitle: 'Evolução de Carta',
        effectDesc: 'Evolui grátis +1 nível de uma carta sua',
        imageUrl: './art/items/item-sparkles.png',
      },
      {
        id: 'lily_purify',
        title: 'Purificar Espinhos',
        subtitle: 'Harmonia',
        effectDesc: 'Zera Dissonância e +2 Armadura',
        imageUrl: './art/items/item-shield.png',
      },
    ],
  },
  forja_fantasma: {
    id: 'forja_fantasma',
    title: 'Forja do Ferreiro Fantasma',
    subtitle: 'Bigorna da Lavra',
    lore: 'Marteladas ecoam na mina vazia. Uma arma espera por tempero de brasa ou sacrifício.',
    artUrl: './art/items/relic-tacape.png',
    choices: [
      {
        id: 'forge_temper',
        title: 'Tempera de Fogo',
        subtitle: 'Lâmina Voraz',
        costDesc: '-14% HP Máximo',
        effectDesc: '+28% ATK base imediato',
        imageUrl: './art/items/item-sword.png',
      },
      {
        id: 'forge_plate',
        title: 'Blindagem Marajoara',
        subtitle: 'Couraça',
        effectDesc: '+4 Armadura e +40 Escudo/onda',
        imageUrl: './art/items/relic-couro-tapir.png',
      },
      {
        id: 'forge_relic',
        title: 'Relíquia Forjada',
        subtitle: 'Artefato Raro',
        costDesc: '40 Ouro da expedição',
        effectDesc: 'Concede 1 Relíquia aleatória da run',
        imageUrl: CHEST_ART_URL,
      },
    ],
  },
  mascate_sertao: {
    id: 'mascate_sertao',
    title: 'Mascate do Sertão',
    subtitle: 'Barganha Sombria',
    lore: 'O tropeiro abre um baú de ferro e mede suas moedas à luz de uma vela de sebo.',
    artUrl: './art/items/relic-muiraquita.png',
    choices: [
      {
        id: 'peddler_spheres',
        title: 'Saco de Esferas',
        subtitle: 'Mercadoria Fina',
        costDesc: '30 Ouro da expedição',
        effectDesc: '+12 Esferas imediatamente no Altar',
        imageUrl: './art/calice-marajoara.png',
      },
      {
        id: 'peddler_blood_gold',
        title: 'Penhor de Sangue',
        subtitle: 'Troca Arriscada',
        costDesc: '-20% HP atual',
        effectDesc: '+70 Ouro imediato',
        imageUrl: './art/items/item-crosshair.png',
      },
      {
        id: 'peddler_talisman',
        title: 'Talismã de Jade',
        subtitle: 'Negócio Seguro',
        costDesc: '50 Ouro da expedição',
        effectDesc: 'Concede 1 Relíquia aleatória da run',
        imageUrl: CHEST_ART_URL,
      },
    ],
  },
  toca_boiuna: {
    id: 'toca_boiuna',
    title: 'Toca da Boiúna',
    subtitle: 'Águas Profundas',
    lore: 'Escamas turquesa cintilam sob o rio escuro. Você pode jurar desafio ou pedir salvo-conduto.',
    artUrl: './art/calice-marajoara.png',
    choices: [
      {
        id: 'boiuna_dare',
        title: 'Desafiar a Serpente',
        subtitle: 'Glória Arriscada',
        costDesc: 'Próxima onda mais dura',
        effectDesc: 'Garante Baú de Relíquia após vencer',
        imageUrl: CHEST_ART_URL,
      },
      {
        id: 'boiuna_scale',
        title: 'Escama Fluvial',
        subtitle: 'Bênção do Rio',
        effectDesc: '+35 Escudo/onda e +8% Crítico',
        imageUrl: './art/items/item-shield.png',
      },
      {
        id: 'boiuna_tribute',
        title: 'Salvo-Conduto',
        subtitle: 'Passagem Serena',
        effectDesc: 'Cura 30% HP e +5 Esferas',
        imageUrl: './art/items/item-heart.png',
      },
    ],
  },
};

export const FOLKLORE_EVENT_IDS: FolkloreEventId[] = [
  'encruzilhada',
  'fogueira_saci',
  'fonte_vitoria_regia',
  'forja_fantasma',
  'mascate_sertao',
  'toca_boiuna',
];

export function pickFolkloreEvent(
  wave: number,
  chapterId: ChapterId,
  seenIds: FolkloreEventId[] = [],
  runSeed = 0
): FolkloreEventDef {
  const unseen = FOLKLORE_EVENT_IDS.filter((id) => !seenIds.includes(id));
  const pool = unseen.length > 0 ? unseen : FOLKLORE_EVENT_IDS;
  const rng =
    runSeed > 0
      ? mulberry32((runSeed + wave * 131 + chapterId * 53 + seenIds.length * 17) >>> 0)
      : Math.random;
  const chosenId = pool[Math.floor(rng() * pool.length) % pool.length];
  return FOLKLORE_EVENTS[chosenId];
}

export function applyFolkloreEventChoice(
  eventId: FolkloreEventId,
  choiceId: string,
  stats: RunHeroStats,
  opts?: { runGold?: number; ballsBank?: number }
): {
  nextStats: RunHeroStats;
  bonusGold: number;
  goldCost: number;
  bonusBalls: number;
  grantRelicId?: RunRelicId;
  grantChestAfterNextWave?: boolean;
  upgradedCardName?: string;
  summaryText: string;
} {
  if (eventId === 'encruzilhada') {
    const res = applyEncruzilhadaChoice(stats, choiceId);
    return {
      ...res,
      goldCost: 0,
      summaryText:
        choiceId === 'fire_pact'
          ? '+22% ATK e +10% Crítico'
          : choiceId === 'iara_spring'
            ? 'Curado +45% HP e +25 Escudo/onda'
            : '+45 Ouro e +6 Esferas',
    };
  }

  let nextStats: RunHeroStats = { ...stats, acquiredSkills: { ...stats.acquiredSkills } };
  const availableGold = opts?.runGold ?? 0;

  if (eventId === 'fogueira_saci') {
    if (choiceId === 'saci_bet') {
      nextStats.hp = Math.max(1, Math.round(nextStats.hp * 0.9));
      return {
        nextStats,
        bonusGold: 35,
        goldCost: 0,
        bonusBalls: 9,
        summaryText: '+9 Esferas e +35 Ouro',
      };
    }
    if (choiceId === 'saci_whirl') {
      nextStats.nextWaveBonusUlt = Math.min(100, nextStats.nextWaveBonusUlt + 60);
      nextStats.critChance = Math.min(0.95, Number((nextStats.critChance + 0.06).toFixed(2)));
      return {
        nextStats,
        bonusGold: 0,
        goldCost: 0,
        bonusBalls: 0,
        summaryText: '+60% Carga de Supremo e +6% Crítico',
      };
    }
    nextStats.hp = Math.min(nextStats.maxHp, nextStats.hp + Math.round(nextStats.maxHp * 0.35));
    return {
      nextStats,
      bonusGold: 0,
      goldCost: 0,
      bonusBalls: 4,
      summaryText: '+35% HP e +4 Esferas',
    };
  }

  if (eventId === 'fonte_vitoria_regia') {
    if (choiceId === 'lily_full_heal') {
      nextStats.hp = nextStats.maxHp;
      nextStats.waveShield += 20;
      nextStats.shield += 20;
      return {
        nextStats,
        bonusGold: 0,
        goldCost: 0,
        bonusBalls: 0,
        summaryText: 'HP restaurado e +20 Escudo/onda',
      };
    }
    if (choiceId === 'lily_evolve_card') {
      const ownedIds = Object.keys(nextStats.acquiredSkills).filter(
        (id) => (nextStats.acquiredSkills[id] ?? 0) > 0
      );
      const card = UPGRADE_CARDS.find((c) => ownedIds.includes(c.id));
      if (card) {
        const applied = applyUpgradeCardToStats(nextStats, card);
        return {
          nextStats: applied.nextStats,
          bonusGold: 0,
          goldCost: 0,
          bonusBalls: 0,
          upgradedCardName: card.name,
          summaryText: `${card.name} evoluída +1 nível!`,
        };
      }
      nextStats.atk = Math.round(nextStats.atk * 1.12);
      return {
        nextStats,
        bonusGold: 0,
        goldCost: 0,
        bonusBalls: 4,
        summaryText: '+12% ATK e +4 Esferas',
      };
    }
    nextStats.dissonantCount = 0;
    nextStats.armor += 2;
    return {
      nextStats,
      bonusGold: 0,
      goldCost: 0,
      bonusBalls: 0,
      summaryText: 'Dissonância purificada e +2 Armadura',
    };
  }

  if (eventId === 'forja_fantasma') {
    if (choiceId === 'forge_temper') {
      const nextMax = Math.max(40, Math.round(nextStats.maxHp * 0.86));
      nextStats.maxHp = nextMax;
      nextStats.hp = Math.min(nextMax, nextStats.hp);
      nextStats.atk = Math.round(nextStats.atk * 1.28);
      return {
        nextStats,
        bonusGold: 0,
        goldCost: 0,
        bonusBalls: 0,
        summaryText: '+28% ATK base',
      };
    }
    if (choiceId === 'forge_plate') {
      nextStats.armor += 4;
      nextStats.waveShield += 40;
      nextStats.shield += 40;
      return {
        nextStats,
        bonusGold: 0,
        goldCost: 0,
        bonusBalls: 0,
        summaryText: '+4 Armadura e +40 Escudo/onda',
      };
    }
    if (availableGold >= 40) {
      const relicPool = draftRunRelics(nextStats.runRelics, 1);
      if (relicPool.length > 0) {
        const relic = relicPool[0];
        nextStats = applyRunRelicImmediate(nextStats, relic.id);
        return {
          nextStats,
          bonusGold: 0,
          goldCost: 40,
          bonusBalls: 0,
          grantRelicId: relic.id,
          summaryText: `Relíquia forjada: ${relic.name}`,
        };
      }
    }
    return {
      nextStats,
      bonusGold: 25,
      goldCost: 0,
      bonusBalls: 5,
      summaryText: '+25 Ouro e +5 Esferas',
    };
  }

  if (eventId === 'mascate_sertao') {
    if (choiceId === 'peddler_spheres' && availableGold >= 30) {
      return {
        nextStats,
        bonusGold: 0,
        goldCost: 30,
        bonusBalls: 12,
        summaryText: '+12 Esferas compradas',
      };
    }
    if (choiceId === 'peddler_blood_gold') {
      nextStats.hp = Math.max(1, Math.round(nextStats.hp * 0.8));
      return {
        nextStats,
        bonusGold: 70,
        goldCost: 0,
        bonusBalls: 0,
        summaryText: '+70 Ouro',
      };
    }
    if (choiceId === 'peddler_talisman' && availableGold >= 50) {
      const relicPool = draftRunRelics(nextStats.runRelics, 1);
      if (relicPool.length > 0) {
        const relic = relicPool[0];
        nextStats = applyRunRelicImmediate(nextStats, relic.id);
        return {
          nextStats,
          bonusGold: 0,
          goldCost: 50,
          bonusBalls: 0,
          grantRelicId: relic.id,
          summaryText: `Relíquia adquirida: ${relic.name}`,
        };
      }
    }
    return {
      nextStats,
      bonusGold: 20,
      goldCost: 0,
      bonusBalls: 4,
      summaryText: '+20 Ouro e +4 Esferas',
    };
  }

  // toca_boiuna
  if (choiceId === 'boiuna_dare') {
    return {
      nextStats,
      bonusGold: 0,
      goldCost: 0,
      bonusBalls: 0,
      grantChestAfterNextWave: true,
      summaryText: 'Desafio aceito: Baú garantido após vencer!',
    };
  }
  if (choiceId === 'boiuna_scale') {
    nextStats.waveShield += 35;
    nextStats.shield += 35;
    nextStats.critChance = Math.min(0.95, Number((nextStats.critChance + 0.08).toFixed(2)));
    return {
      nextStats,
      bonusGold: 0,
      goldCost: 0,
      bonusBalls: 0,
      summaryText: '+35 Escudo/onda e +8% Crítico',
    };
  }
  nextStats.hp = Math.min(nextStats.maxHp, nextStats.hp + Math.round(nextStats.maxHp * 0.3));
  return {
    nextStats,
    bonusGold: 0,
    goldCost: 0,
    bonusBalls: 5,
    summaryText: '+30% HP e +5 Esferas',
  };
}

export { RUN_RELICS };

export const OATHS: OathDef[] = [
  {
    id: 'blood_moon',
    name: 'Lua de Sangue',
    subtitle: 'Pacto da Fera Faminta',
    penaltyDesc: '+30% HP e +20% ATK dos inimigos',
    rewardDesc: '+35% Ouro em todas as recompensas',
    goldBonus: 0.35,
  },
  {
    id: 'swift_horde',
    name: 'Horda Veloz',
    subtitle: 'Corrida da Mata Fechada',
    penaltyDesc: '+25% velocidade de avanço inimiga',
    rewardDesc: '+25% Ouro e +1 Esfera em Chefes',
    goldBonus: 0.25,
  },
  {
    id: 'glass_pact',
    name: 'Pacto do Vidro',
    subtitle: 'Juramento da Lâmina Frágil',
    penaltyDesc: '-25% HP Máximo inicial',
    rewardDesc: '+20% ATK base e +30% Ouro',
    goldBonus: 0.3,
  },
];

export const ASCENSION_DEFS: Record<AscensionLevel, AscensionDef> = {
  0: {
    level: 0,
    roman: '0',
    name: 'Sem Chama',
    summary: 'Equilíbrio tradicional da expedição.',
    enemyHpScale: 1,
    enemyAtkScale: 1,
    bossShieldBonus: 0,
    bossPhase2Threshold: 0.5,
    extraEliteWaves: [],
    rerollCostBonus: 0,
    goldBonus: 0,
    masteryBonus: 0,
  },
  1: {
    level: 1,
    roman: 'I',
    name: 'Faísca da Vigília',
    summary: '+15% HP e +8% ATK inimigos',
    enemyHpScale: 1.15,
    enemyAtkScale: 1.08,
    bossShieldBonus: 0,
    bossPhase2Threshold: 0.5,
    extraEliteWaves: [],
    rerollCostBonus: 0,
    goldBonus: 0.2,
    masteryBonus: 0.15,
  },
  2: {
    level: 2,
    roman: 'II',
    name: 'Brasa da Tocaia',
    summary: '+28% HP, +16% ATK, Chefes +20% Escudo',
    enemyHpScale: 1.28,
    enemyAtkScale: 1.16,
    bossShieldBonus: 0.2,
    bossPhase2Threshold: 0.5,
    extraEliteWaves: [],
    rerollCostBonus: 0,
    goldBonus: 0.35,
    masteryBonus: 0.25,
  },
  3: {
    level: 3,
    roman: 'III',
    name: 'Tributo Severo',
    summary: '+42% HP, +24% ATK, Novo Sorteio +2 ●',
    enemyHpScale: 1.42,
    enemyAtkScale: 1.24,
    bossShieldBonus: 0.25,
    bossPhase2Threshold: 0.5,
    extraEliteWaves: [],
    rerollCostBonus: 2,
    goldBonus: 0.5,
    masteryBonus: 0.35,
  },
  4: {
    level: 4,
    roman: 'IV',
    name: 'Ira Soberana',
    summary: '+56% HP, +32% ATK, Fase II dos Chefes em 60% HP',
    enemyHpScale: 1.56,
    enemyAtkScale: 1.32,
    bossShieldBonus: 0.3,
    bossPhase2Threshold: 0.6,
    extraEliteWaves: [],
    rerollCostBonus: 2,
    goldBonus: 0.7,
    masteryBonus: 0.5,
  },
  5: {
    level: 5,
    roman: 'V',
    name: 'Forja Ancestral',
    summary: '+72% HP, +42% ATK, Elites extras nas Ondas 4 e 8',
    enemyHpScale: 1.72,
    enemyAtkScale: 1.42,
    bossShieldBonus: 0.35,
    bossPhase2Threshold: 0.6,
    extraEliteWaves: [4, 8],
    rerollCostBonus: 2,
    goldBonus: 1.0,
    masteryBonus: 0.75,
  },
};

export function createInitialRunStats(
  heroId: HeroId,
  equipment: { weapon: number; armor: number; ring: number; chalice: number },
  chapter: ChapterDef,
  oaths: OathId[] = [],
  mode: GameModeId = 'campaign',
  dailyMutators: DailyMutatorId[] = [],
  masteryLevel = 1,
  ascensionLevel: AscensionLevel = 0,
  focusedRootId: string | null = null
): RunHeroStats {
  const def = HEROES[heroId];
  const ascDef = ASCENSION_DEFS[ascensionLevel] ?? ASCENSION_DEFS[0];
  const baseMaxHp = def.baseHp + equipment.armor * 24;
  const baseAtk = def.baseAtk + equipment.weapon * 4;
  const hasGlassPact = oaths.includes('glass_pact');
  const hasFragilePower = dailyMutators.includes('fragile_power');
  const masteryAtkMult = masteryLevel >= 5 ? 1.12 : masteryLevel >= 2 ? 1.06 : 1;
  const masteryHpMult = masteryLevel >= 3 ? 1.1 : 1;
  const masteryShieldBonus = masteryLevel >= 3 ? 15 : 0;
  const masteryCritBonus = masteryLevel >= 4 ? 0.04 : 0;
  const masteryUltBonus = masteryLevel >= 4 ? 10 : 0;
  const hpMult = (hasGlassPact ? 0.75 : 1) * (hasFragilePower ? 0.8 : 1) * masteryHpMult;
  const atkMult = (hasGlassPact ? 1.2 : 1) * (hasFragilePower ? 1.35 : 1) * masteryAtkMult;
  const maxHp = Math.max(1, Math.round(baseMaxHp * hpMult));
  const atk = Math.round(baseAtk * atkMult);
  const baseShield = heroId === 'mapinguari' ? 30 + equipment.armor * 4 : equipment.armor * 3;
  const initialShield =
    (heroId === 'mapinguari' ? Math.round(baseShield * 1.25) : baseShield) + masteryShieldBonus;
  const oathGoldBonus = oaths.reduce(
    (sum, id) => sum + (OATHS.find((o) => o.id === id)?.goldBonus ?? 0),
    0
  );
  const modeGoldBonus = mode === 'boss_rush' ? 0.6 : 0;
  const dailyGoldBonus = dailyMutators.includes('golden_rain') ? 0.5 : 0;
  const dailyCritBonus = dailyMutators.includes('crit_festival') ? 0.25 : 0;
  const dailyGateBonus = dailyMutators.includes('abundant_chalice') ? 1 : 0;
  const matchup = mode === 'campaign' ? evaluateChapterHeroMatchup(chapter.id, heroId) : null;
  const audacityBonusActive = matchup?.tier === 'disadvantage';
  const audacityGoldBonus = audacityBonusActive ? 0.25 : 0;

  return {
    heroId,
    hp: maxHp,
    maxHp,
    shield: initialShield,
    waveShield: initialShield,
    armor: (heroId === 'mapinguari' ? 2 : 0) + equipment.armor,
    atk,
    attackInterval: def.baseAttackInterval,
    critChance: Math.min(
      0.92,
      def.baseCritChance + equipment.ring * 0.02 + dailyCritBonus + masteryCritBonus
    ),
    critMult: def.baseCritMult,
    multiStrike: def.baseMultiStrike,
    moveTiles: def.baseMoveTiles,
    attackRangeTiles: def.baseRangeTiles,
    hitsPerTurn: def.baseHitsPerTurn,
    lifesteal: heroId === 'mula_sem_cabeca' ? 0.08 : heroId === 'boto_cor_de_rosa' ? 0.08 : 0,
    chainLightning: heroId === 'tupa_guara' ? 1 : 0,
    poisonDps: heroId === 'cuca' ? 6 : heroId === 'iara' ? 6 : heroId === 'vitoria_regia' ? 7 : 0,
    splashRadius: def.baseSplashRadius,
    bonusBallsPerKill: def.baseBonusBallsPerKill,
    bonusUltPerKill: 0,
    gateBonusValue: Math.floor(equipment.chalice / 4) + dailyGateBonus,
    goldBonusMult: Number(
      (
        (1 +
          equipment.ring * 0.12 +
          oathGoldBonus +
          modeGoldBonus +
          dailyGoldBonus +
          audacityGoldBonus +
          ascDef.goldBonus) *
        chapter.goldScale
      ).toFixed(2)
    ),
    ultimateCharge: Math.min(100, 20 + masteryUltBonus),
    acquiredSkills: {},
    oaths: [...oaths],
    dodgeCooldown: 2.4,
    thornsRatio: heroId === 'vitoria_regia' ? 0.38 : 0,
    shieldToAtkRatio: 0,
    critPierce: false,
    fireTrailDps: heroId === 'mula_sem_cabeca' ? 10 : 0,
    autoEvadeCooldown: 0,
    poisonSlow: 0,
    poisonMaxStacks: 1,
    chainCritChance: 0,
    furyLifesteal: 0,
    executeThreshold: heroId === 'iara' ? 0.18 : 0,
    executeHealPct: 0,
    abyssMarkBonus: 0,
    runRelics: [],
    mode,
    dailyMutators: [...dailyMutators],
    nextWaveBonusUlt: 0,
    activeFusions: [],
    dissonantCount: 0,
    corruptedMutationActive: false,
    audacityBonusActive,
    ascensionLevel,
    bannedCardIds: [],
    banishesRemaining: masteryLevel >= 4 ? 3 : 2,
    lockedCardId: null,
    focusedRootId: focusedRootId ?? null,
  };
}

function computeCardWeight(
  card: UpgradeCard,
  rarityWeights: Record<UpgradeCard['rarity'], number>,
  memory: RunDirectorMemory | undefined,
  categoryCounts: Record<CardCategory, number>,
  survivalNeed: boolean,
  focusedKeyCardIds?: ReadonlySet<string>
): number {
  let weight = rarityWeights[card.rarity];
  if (weight <= 0) return 0;

  if (memory) {
    if (memory.lastOfferedIds.includes(card.id)) {
      weight *= 0.15;
    }
    if ((memory.ignoredCounts[card.id] ?? 0) >= 2) {
      weight *= 0.35;
    }
  }

  if (categoryCounts[card.category] === 2) {
    weight *= 2.6;
  }

  if (survivalNeed && card.category === 'Defesa') {
    weight *= 2.2;
  }

  if (focusedKeyCardIds && focusedKeyCardIds.has(card.id)) {
    weight *= 1.35;
  }

  return Math.max(0.01, weight);
}

function pickWeightedCardByScore(
  candidates: UpgradeCard[],
  getWeight: (card: UpgradeCard) => number,
  rng: () => number
): UpgradeCard | null {
  const totalWeight = candidates.reduce((acc, card) => acc + Math.max(0, getWeight(card)), 0);
  if (totalWeight <= 0) return null;
  let roll = rng() * totalWeight;
  for (let i = 0; i < candidates.length; i++) {
    roll -= Math.max(0, getWeight(candidates[i]));
    if (roll <= 0) {
      return candidates[i];
    }
  }
  return candidates[candidates.length - 1] ?? null;
}

export function updateDirectorMemoryAfterOffer(
  memory: RunDirectorMemory,
  offeredCards: UpgradeCard[],
  purchasedIds: string[],
  stats?: RunHeroStats
): RunDirectorMemory {
  if (offeredCards.length === 0) return memory;

  const ignoredCounts = { ...memory.ignoredCounts };
  const purchasedSet = new Set(purchasedIds);
  for (const card of offeredCards) {
    if (purchasedSet.has(card.id)) {
      ignoredCounts[card.id] = 0;
    } else {
      ignoredCounts[card.id] = (ignoredCounts[card.id] ?? 0) + 1;
    }
  }

  const hadSignature = offeredCards.some((c) => c.isSignature);
  const hadHighRarity = offeredCards.some(
    (c) => c.rarity === 'epic' || c.rarity === 'legendary'
  );
  const counts = stats ? getCategoryCounts(stats.acquiredSkills) : null;
  const nearCats = counts
    ? (Object.keys(counts) as CardCategory[]).filter((cat) => counts[cat] === 2)
    : [];
  const hadSynergyClose =
    nearCats.length > 0 && offeredCards.some((c) => nearCats.includes(c.category));

  return {
    ...memory,
    lastOfferedIds: offeredCards.map((c) => c.id),
    ignoredCounts,
    rollsWithoutSignature: hadSignature ? 0 : memory.rollsWithoutSignature + 1,
    rollsWithoutHighRarity: hadHighRarity ? 0 : memory.rollsWithoutHighRarity + 1,
    rollsWithoutSynergyClose:
      nearCats.length === 0
        ? 0
        : hadSynergyClose
          ? 0
          : memory.rollsWithoutSynergyClose + 1,
  };
}

export function draftUpgradeCards(
  count = 3,
  wave = 1,
  stats?: RunHeroStats,
  memory?: RunDirectorMemory,
  runSeed?: number
): UpgradeCard[] {
  const rng =
    runSeed && runSeed > 0
      ? mulberry32((runSeed + wave * 2654435761 + (memory?.rollsWithoutHighRarity ?? 0) * 97) >>> 0)
      : Math.random;

  const weights: Record<UpgradeCard['rarity'], number> = {
    common: Math.max(25, 58 - wave * 2),
    rare: 30 + Math.min(18, wave * 1.3),
    epic: 12 + Math.min(22, wave * 1.7),
    legendary: wave >= 3 ? 4 + Math.min(14, wave * 1.1) : 0,
  };

  const categoryCounts = stats
    ? getCategoryCounts(stats.acquiredSkills)
    : { Ataque: 0, Defesa: 0, Crítico: 0, Elemental: 0, Cálice: 0 };

  const nearSynergyCategories = (Object.keys(categoryCounts) as CardCategory[]).filter(
    (cat) => categoryCounts[cat] === 2
  );

  const avgHpLost =
    memory && memory.recentWaves.length > 0
      ? memory.recentWaves.reduce((acc, w) => acc + w.hpLostRatio, 0) /
        memory.recentWaves.length
      : 0;
  const lowHp = stats ? stats.hp / Math.max(1, stats.maxHp) < 0.48 : false;
  const survivalNeed = lowHp || avgHpLost > 0.42;

  const bannedSet = new Set(stats?.bannedCardIds ?? []);
  const focusedKeyCardIds = new Set<string>();
  if (stats?.focusedRootId && stats.heroId) {
    const roots = HERO_EVOLUTION_ROOTS[stats.heroId] ?? [];
    const activeRoot = roots.find((r) => r.id === stats.focusedRootId);
    if (activeRoot) {
      for (const kid of activeRoot.keyCards) focusedKeyCardIds.add(kid);
    }
  }

  const pool = UPGRADE_CARDS.filter((card) => {
    if (bannedSet.has(card.id)) return false;
    if (card.heroId && card.heroId !== stats?.heroId) return false;
    if (stats) {
      if (card.id === 'twin_volley' && stats.multiStrike >= 6) return false;
      if (card.id === 'rapid_tempo' && stats.attackInterval <= 0.24) return false;
      if (card.id === 'crimson_fang' && stats.lifesteal >= 0.55) return false;
      if (card.id === 'mapinguari_stride' && (stats.moveTiles ?? 1) >= 4) return false;
      if (
        card.id === 'tupa_leap' &&
        (stats.moveTiles ?? 2) >= 4 &&
        (stats.attackRangeTiles ?? 2) >= 5
      ) {
        return false;
      }
      if (
        (card.id === 'mapinguari_flurry' ||
          card.id === 'iara_current' ||
          card.id === 'curupira_volley' ||
          card.id === 'cuca_double_brew' ||
          card.id === 'tupa_frenzy' ||
          card.id === 'lobisomem_garras_duplas' ||
          card.id === 'mula_coice_duplo' ||
          card.id === 'boto_danca_dupla' ||
          card.id === 'vitoria_cipo_duplo') &&
        (stats.hitsPerTurn ?? 1) >= 5
      ) {
        return false;
      }
    }
    return true;
  });

  const weightOf = (c: UpgradeCard) =>
    computeCardWeight(c, weights, memory, categoryCounts, survivalNeed, focusedKeyCardIds);

  const picked: UpgradeCard[] = [];
  const removeFromPool = (card: UpgradeCard) => {
    const idx = pool.findIndex((c) => c.id === card.id);
    if (idx >= 0) pool.splice(idx, 1);
  };

  if (stats?.lockedCardId && picked.length < count) {
    const lockedCard = pool.find((c) => c.id === stats.lockedCardId);
    if (lockedCard) {
      picked.push(lockedCard);
      removeFromPool(lockedCard);
    }
  }

  if (stats?.heroId && picked.length < count) {
    const sigPool = pool.filter(
      (c) => c.isSignature && c.heroId === stats.heroId && weights[c.rarity] > 0
    );
    const sigPick = pickWeightedCardByScore(sigPool, weightOf, rng);
    if (sigPick) {
      picked.push(sigPick);
      removeFromPool(sigPick);
    }
  }

  if (wave >= 2 && memory && memory.rollsWithoutHighRarity >= 2 && picked.length < count) {
    const highPool = pool.filter(
      (c) => (c.rarity === 'epic' || (wave >= 3 && c.rarity === 'legendary')) && weights[c.rarity] > 0
    );
    const highPick = pickWeightedCardByScore(highPool, weightOf, rng);
    if (highPick) {
      picked.push(highPick);
      removeFromPool(highPick);
    }
  }

  if (
    nearSynergyCategories.length > 0 &&
    memory &&
    memory.rollsWithoutSynergyClose >= 2 &&
    picked.length < count
  ) {
    const synPool = pool.filter(
      (c) => nearSynergyCategories.includes(c.category) && weights[c.rarity] > 0
    );
    const synPick = pickWeightedCardByScore(synPool, weightOf, rng);
    if (synPick) {
      picked.push(synPick);
      removeFromPool(synPick);
    }
  }

  while (picked.length < count && pool.length > 0) {
    let chosen: UpgradeCard | null = null;

    if (stats?.heroId) {
      const heroSigCandidates = pool.filter(
        (c) => c.isSignature && c.heroId === stats.heroId && weights[c.rarity] > 0
      );
      if (heroSigCandidates.length > 0 && rng() < 0.3) {
        chosen = pickWeightedCardByScore(heroSigCandidates, weightOf, rng);
      }
    }

    if (!chosen) {
      chosen = pickWeightedCardByScore(pool, weightOf, rng);
    }

    if (!chosen) break;
    picked.push(chosen);
    removeFromPool(chosen);
  }

  return picked;
}

function buildWaveKinds(
  wave: number,
  chapter: ChapterDef,
  director?: DirectorAssessment,
  mode: GameModeId = 'campaign',
  dailyMutators: DailyMutatorId[] = [],
  ascensionLevel: AscensionLevel = 0
): {
  kinds: EnemyKind[];
  isChapterBossWave: boolean;
  isMiniBossWave: boolean;
  hasBoss: boolean;
  bossVariant?: BossVariant;
} {
  if (mode === 'boss_rush') {
    return {
      kinds: ['goblin', 'boss'],
      isChapterBossWave: true,
      isMiniBossWave: false,
      hasBoss: true,
      bossVariant: 'chapter',
    };
  }

  const isChapterBossWave =
    mode === 'abyss_frenzy' ? wave % 5 === 0 : wave % chapter.wavesPerChapter === 0;
  const isMiniBossWave =
    mode === 'abyss_frenzy' ? false : wave % 5 === 0 && !isChapterBossWave;

  const ascDef = ASCENSION_DEFS[ascensionLevel] ?? ASCENSION_DEFS[0];
  const ascExtraElite = ascDef.extraEliteWaves.includes(wave % chapter.wavesPerChapter) ? 1 : 0;
  const mutatorExtraElites = dailyMutators.includes('abundant_chalice') ? 1 : 0;
  const extraElites = Math.max(
    0,
    Math.min(2, (director?.extraElites ?? 0) + mutatorExtraElites + ascExtraElite)
  );

  if (isMiniBossWave) {
    if (chapter.id === 1) {
      return {
        kinds:
          extraElites > 0
            ? ['caboclo_dagua', 'piranha_fantasma', 'boss']
            : ['caboclo_dagua', 'boss'],
        isChapterBossWave: false,
        isMiniBossWave: true,
        hasBoss: true,
        bossVariant: 'boiuna',
      };
    }
    if (chapter.id === 2) {
      return {
        kinds: extraElites > 0 ? ['shieldbearer', 'romaozinho', 'boss'] : ['shieldbearer', 'boss'],
        isChapterBossWave: false,
        isMiniBossWave: true,
        hasBoss: true,
        bossVariant: 'chapter',
      };
    }
    if (chapter.id === 3) {
      return {
        kinds:
          extraElites > 0
            ? ['golem_quartzo', 'mao_de_cabelo', 'boss']
            : ['golem_quartzo', 'boss'],
        isChapterBossWave: false,
        isMiniBossWave: true,
        hasBoss: true,
        bossVariant: 'boiuna',
      };
    }
    if (chapter.id === 5) {
      return {
        kinds:
          extraElites > 0
            ? ['caboclo_dagua', 'piranha_fantasma', 'boss']
            : ['caboclo_dagua', 'boss'],
        isChapterBossWave: false,
        isMiniBossWave: true,
        hasBoss: true,
        bossVariant: 'boiuna',
      };
    }
    return {
      kinds:
        extraElites > 0
          ? ['golem_quartzo', 'salamandra_brasa', 'boss']
          : ['golem_quartzo', 'boss'],
      isChapterBossWave: false,
      isMiniBossWave: true,
      hasBoss: true,
      bossVariant: 'chapter',
    };
  }

  if (isChapterBossWave) {
    const abyssBoiuna = mode === 'abyss_frenzy' && wave % 10 === 5;
    if (abyssBoiuna) {
      return {
        kinds:
          extraElites > 0
            ? ['golem_quartzo', 'caboclo_dagua', 'mao_de_cabelo', 'boss']
            : ['caboclo_dagua', 'piranha_fantasma', 'boss'],
        isChapterBossWave: true,
        isMiniBossWave: false,
        hasBoss: true,
        bossVariant: 'boiuna',
      };
    }
    const chapterBossEscorts: Record<ChapterId, { base: EnemyKind[]; extra: EnemyKind[] }> = {
      1: {
        base: ['shieldbearer', 'cumadre_fulozinha', 'boss'],
        extra: ['shieldbearer', 'cumadre_fulozinha', 'brute', 'boss'],
      },
      2: {
        base: ['shieldbearer', 'romaozinho', 'boss'],
        extra: ['shieldbearer', 'besta_fera', 'romaozinho', 'boss'],
      },
      3: {
        base: ['golem_quartzo', 'mao_de_cabelo', 'boss'],
        extra: ['golem_quartzo', 'dark_knight', 'mao_de_cabelo', 'boss'],
      },
      4: {
        base: ['golem_quartzo', 'salamandra_brasa', 'boss'],
        extra: ['golem_quartzo', 'besta_fera', 'salamandra_brasa', 'boss'],
      },
      5: {
        base: ['caboclo_dagua', 'shaman', 'boss'],
        extra: ['caboclo_dagua', 'shaman', 'golem_quartzo', 'boss'],
      },
    };
    const escort = chapterBossEscorts[chapter.id];
    return {
      kinds: extraElites > 0 ? [...escort.extra] : [...escort.base],
      isChapterBossWave: true,
      isMiniBossWave: false,
      hasBoss: true,
      bossVariant: 'chapter',
    };
  }

  const chapterPools: Record<ChapterId, Record<number, EnemyKind[]>> = {
    1: {
      1: ['goblin', 'slime'],
      2: ['goblin', 'piranha_fantasma', 'caboclo_dagua'],
      3: ['shieldbearer', 'piranha_fantasma', 'archer'],
      4: ['brute', 'cumadre_fulozinha', 'caboclo_dagua'],
      6: ['shieldbearer', 'cumadre_fulozinha', 'piranha_fantasma'],
      7: ['brute', 'shaman', 'caboclo_dagua'],
      8: ['dark_knight', 'cumadre_fulozinha', 'archer', 'piranha_fantasma'],
      9: ['brute', 'shieldbearer', 'shaman', 'caboclo_dagua'],
    },
    2: {
      1: ['goblin', 'romaozinho'],
      2: ['shieldbearer', 'goblin', 'romaozinho'],
      3: ['shieldbearer', 'besta_fera', 'romaozinho'],
      4: ['besta_fera', 'mao_de_cabelo', 'goblin'],
      6: ['besta_fera', 'shaman', 'romaozinho'],
      7: ['brute', 'mao_de_cabelo', 'romaozinho'],
      8: ['dark_knight', 'besta_fera', 'mao_de_cabelo', 'goblin'],
      9: ['golem_quartzo', 'besta_fera', 'necromancer', 'shaman'],
    },
    3: {
      1: ['piranha_fantasma', 'mao_de_cabelo'],
      2: ['shieldbearer', 'piranha_fantasma', 'mao_de_cabelo'],
      3: ['golem_quartzo', 'mao_de_cabelo', 'caboclo_dagua'],
      4: ['golem_quartzo', 'necromancer', 'piranha_fantasma'],
      6: ['golem_quartzo', 'shaman', 'mao_de_cabelo'],
      7: ['dark_knight', 'necromancer', 'caboclo_dagua'],
      8: ['golem_quartzo', 'dark_knight', 'mao_de_cabelo', 'shaman'],
      9: ['golem_quartzo', 'dark_knight', 'necromancer', 'cumadre_fulozinha'],
    },
    4: {
      1: ['besta_fera', 'salamandra_brasa'],
      2: ['golem_quartzo', 'besta_fera', 'salamandra_brasa'],
      3: ['golem_quartzo', 'salamandra_brasa', 'romaozinho'],
      4: ['besta_fera', 'salamandra_brasa', 'dark_knight'],
      6: ['besta_fera', 'shaman', 'salamandra_brasa'],
      7: ['golem_quartzo', 'necromancer', 'salamandra_brasa'],
      8: ['dark_knight', 'besta_fera', 'salamandra_brasa', 'shaman'],
      9: ['golem_quartzo', 'dark_knight', 'besta_fera', 'salamandra_brasa'],
    },
    5: {
      1: ['caboclo_dagua', 'piranha_fantasma'],
      2: ['caboclo_dagua', 'piranha_fantasma', 'shaman'],
      3: ['golem_quartzo', 'caboclo_dagua', 'piranha_fantasma'],
      4: ['mao_de_cabelo', 'caboclo_dagua', 'shaman'],
      6: ['caboclo_dagua', 'necromancer', 'piranha_fantasma'],
      7: ['golem_quartzo', 'shaman', 'cumadre_fulozinha'],
      8: ['dark_knight', 'caboclo_dagua', 'necromancer', 'piranha_fantasma'],
      9: ['golem_quartzo', 'dark_knight', 'shaman', 'caboclo_dagua'],
    },
  };

  const endlessPools: EnemyKind[][] = [
    ['golem_quartzo', 'salamandra_brasa', 'mao_de_cabelo', 'cumadre_fulozinha'],
    ['besta_fera', 'caboclo_dagua', 'romaozinho', 'shaman'],
    ['dark_knight', 'golem_quartzo', 'piranha_fantasma', 'necromancer'],
    ['brute', 'besta_fera', 'salamandra_brasa', 'cumadre_fulozinha'],
  ];
  const fallbackPool = endlessPools[wave % endlessPools.length];
  const baseKinds = [...(chapterPools[chapter.id][wave] ?? fallbackPool)];
  const extraElitePool: EnemyKind[] =
    wave % 2 === 0 ? ['besta_fera', 'golem_quartzo'] : ['golem_quartzo', 'besta_fera'];
  for (let i = 0; i < extraElites && baseKinds.length < 5; i += 1) {
    baseKinds.push(extraElitePool[i % extraElitePool.length]);
  }
  return {
    kinds: baseKinds.slice(0, 5),
    isChapterBossWave: false,
    isMiniBossWave: false,
    hasBoss: false,
  };
}

export function previewWaveComposition(
  wave: number,
  chapter: ChapterDef,
  director?: DirectorAssessment,
  mode: GameModeId = 'campaign',
  dailyMutators: DailyMutatorId[] = [],
  dailySeed = 0,
  ascensionLevel: AscensionLevel = 0
): WavePreview {
  const { kinds, isChapterBossWave, isMiniBossWave, hasBoss, bossVariant } = buildWaveKinds(
    wave,
    chapter,
    director,
    mode,
    dailyMutators,
    ascensionLevel
  );
  const anomaly = getWaveAnomaly(wave, chapter.id, mode, dailySeed);

  const counts = new Map<EnemyKind, number>();
  for (const kind of kinds) {
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }

  const isBoiuna = hasBoss && bossVariant === 'boiuna';
  const bossName = hasBoss
    ? isBoiuna
      ? BOIUNA_BOSS_META.name
      : isChapterBossWave
        ? chapter.bossName
        : `Assombração da Onda ${wave}`
    : null;
  const bossHint = isBoiuna
    ? BOIUNA_BOSS_META.hint
    : isChapterBossWave
      ? BOSS_HINTS[chapter.id]
      : isMiniBossWave
        ? 'Mini-Chefe na onda — prepare Defesa, Esquiva ou burst de Crítico.'
        : null;

  const entries: WavePreviewEntry[] = [];
  for (const [kind, count] of counts.entries()) {
    const isBoss = kind === 'boss';
    entries.push({
      kind,
      name: isBoss ? bossName ?? ENEMY_TEMPLATES.boss.name : ENEMY_TEMPLATES[kind].name,
      count,
      roleTag: isBoss
        ? isBoiuna
          ? 'Soberana'
          : isChapterBossWave
            ? 'Chefe'
            : 'Mini-Chefe'
        : ENEMY_ROLE_TAGS[kind],
      isBoss,
      bossVariant: isBoss ? bossVariant : undefined,
    });
  }

  if (anomaly?.id === 'golden_spirit') {
    entries.push({
      kind: 'saci_dourado',
      name: ENEMY_TEMPLATES.saci_dourado.name,
      count: 1,
      roleTag: 'Tesouro',
      isBoss: false,
    });
  }

  entries.sort((a, b) => {
    if (a.isBoss !== b.isBoss) return a.isBoss ? -1 : 1;
    if (a.roleTag === 'Tesouro') return -1;
    if (b.roleTag === 'Tesouro') return 1;
    return b.count - a.count;
  });

  let tacticalTip: string;
  if (isBoiuna) {
    tacticalTip = BOIUNA_BOSS_META.hint;
  } else if (isChapterBossWave) {
    tacticalTip = BOSS_HINTS[chapter.id];
  } else if (isMiniBossWave) {
    tacticalTip = 'Mini-Chefe na onda — prepare Defesa, Esquiva ou burst de Crítico.';
  } else if (counts.has('cumadre_fulozinha')) {
    tacticalTip =
      'Cumadre Fulozinha ergue barreiras de cipó — foque o suporte com Cadeia de Raios ou alcance longo.';
  } else if (counts.has('shaman')) {
    tacticalTip = 'Pajé Corrompido cura aliados — priorize Cadeia de Raios, Área ou Crítico.';
  } else if (counts.has('golem_quartzo')) {
    tacticalTip =
      'Golem de Quartzo regenera escudo mineral — use Raio (perfura escudo), Veneno ou Crítico.';
  } else if (counts.has('shieldbearer') || counts.has('dark_knight')) {
    tacticalTip = 'Alvos encouraçados — Ataque alto, Crítico ou Veneno perfuram a linha.';
  } else if (
    counts.has('archer') ||
    counts.has('necromancer') ||
    counts.has('salamandra_brasa') ||
    counts.has('romaozinho')
  ) {
    tacticalTip = 'Ataques à distância — Escudo por onda e Esquiva evitam desgaste.';
  } else {
    tacticalTip = 'Enxame rápido — Área (Splash), Multi-Projéteis ou Cadeia de Raios limpam rápido.';
  }

  const reinforcementKinds = getWaveReinforcements(wave, chapter, mode, ascensionLevel);
  return {
    wave,
    totalEnemies: kinds.length + (anomaly?.id === 'golden_spirit' ? 1 : 0),
    isBossWave: isChapterBossWave,
    isMiniBossWave,
    bossName,
    bossHint,
    tacticalTip,
    anomaly,
    entries,
    reinforcementsCount: reinforcementKinds.length,
    reinforcementKinds,
  };
}

export function getWaveReinforcements(
  wave: number,
  chapter: ChapterDef,
  mode: GameModeId = 'campaign',
  ascensionLevel: AscensionLevel = 0
): Exclude<EnemyKind, 'boss'>[] {
  if (mode === 'boss_rush' || wave <= 1) return [];
  const table: Record<
    ChapterId,
    { light: Exclude<EnemyKind, 'boss'>; pair: [Exclude<EnemyKind, 'boss'>, Exclude<EnemyKind, 'boss'>]; bossEscort: [Exclude<EnemyKind, 'boss'>, Exclude<EnemyKind, 'boss'>] }
  > = {
    1: {
      light: 'goblin',
      pair: ['shieldbearer', 'archer'],
      bossEscort: ['cumadre_fulozinha', 'piranha_fantasma'],
    },
    2: {
      light: 'romaozinho',
      pair: ['shieldbearer', 'mao_de_cabelo'],
      bossEscort: ['besta_fera', 'shaman'],
    },
    3: {
      light: 'mao_de_cabelo',
      pair: ['golem_quartzo', 'necromancer'],
      bossEscort: ['dark_knight', 'shaman'],
    },
    4: {
      light: 'salamandra_brasa',
      pair: ['besta_fera', 'shaman'],
      bossEscort: ['golem_quartzo', 'salamandra_brasa'],
    },
    5: {
      light: 'piranha_fantasma',
      pair: ['caboclo_dagua', 'necromancer'],
      bossEscort: ['golem_quartzo', 'cumadre_fulozinha'],
    },
  };
  const cfg = table[chapter.id];
  const waveInChapter = ((wave - 1) % chapter.wavesPerChapter) + 1;
  if (waveInChapter === 5 || waveInChapter === 10) {
    return [...cfg.bossEscort];
  }
  // Até a 6ª onda entra um reforço leve: com o par, a onda 4 e a primeira após
  // o mini-chefe viravam cinco inimigos de vida cheia. Da 7ª em diante (ou em
  // Ascensão 3+ desde a 2ª) o par completo, como antes.
  if (waveInChapter <= 6) {
    return ascensionLevel >= 3 ? [...cfg.pair] : [cfg.light];
  }
  return [...cfg.pair];
}

/**
 * Crescimento da vida dos inimigos por onda dentro do capítulo (v10.3). Cada
 * turno de batalha custa cerca de 3,5 s de animação: a 22% por onda a vida na
 * onda 10 ficava 6× a base e as lutas passavam de 40 turnos. A 16% a curva
 * continua (3,8× na onda 10) com lutas mais curtas e capítulos finais menos
 * proibitivos sem equipamento. O ATQ inimigo não muda.
 */
const ENEMY_HP_GROWTH_PER_WAVE = 1.16;

export function createSummonedEnemy(
  kind: Exclude<EnemyKind, 'boss'>,
  x: number,
  groundY: number,
  wave: number,
  chapter: ChapterDef,
  director: DirectorAssessment,
  oaths: OathId[],
  id: number,
  hpMult = 0.55
): Enemy {
  const tpl = ENEMY_TEMPLATES[kind];
  const scale = Math.pow(ENEMY_HP_GROWTH_PER_WAVE, wave - 1) * chapter.enemyScale;
  const bloodMoonHp = oaths.includes('blood_moon') ? 1.3 : 1;
  const bloodMoonAtk = oaths.includes('blood_moon') ? 1.2 : 1;
  const swiftHordeSpeed = oaths.includes('swift_horde') ? 1.25 : 1;

  const hp = Math.max(
    12,
    Math.round(tpl.baseHp * scale * director.hpScale * bloodMoonHp * hpMult)
  );
  const shield =
    hpMult >= 0.8
      ? Math.round(tpl.baseShield * scale * director.hpScale * bloodMoonHp * hpMult)
      : 0;
  const atk = Math.round(
    tpl.baseAtk *
      (1 + (wave - 1) * 0.13) *
      (0.72 + chapter.enemyScale * 0.28) *
      director.atkScale *
      bloodMoonAtk
  );

  return {
    id,
    kind,
    name: tpl.name,
    x,
    y: groundY - tpl.radius,
    vx: Number((tpl.speed * director.speedScale * swiftHordeSpeed).toFixed(2)),
    radius: tpl.radius,
    hp,
    maxHp: hp,
    shield,
    maxShield: shield,
    atk,
    attackInterval: tpl.attackInterval,
    attackTimer: 0.55,
    healCooldown: kind === 'shaman' ? 3.2 : undefined,
    range: tpl.range,
    goldReward: hpMult >= 0.8 ? Math.round(tpl.goldReward * chapter.goldScale * 0.65) : 0,
    ballReward: hpMult >= 0.8 ? tpl.ballReward : 1,
    poisonDps: 0,
    poisonTimer: 0,
    hitFlashTimer: 0,
    attackLungeTimer: 0,
    knockbackX: 0,
    color: tpl.color,
    accentColor: tpl.accentColor,
    isBoss: false,
    poisonStacks: 0,
    slowTimer: 0,
    stunTimer: 0,
    abyssMark: 0,
    specialCooldown: 0,
    specialTelegraph: 0,
    specialTargetX: 0,
    bossPhase: 1,
    bossCycleIndex: 0,
    specialKind: 'slam',
    specialDuration: 1.05,
    pendingVolleyShots: 0,
    pendingVolleyTimer: 0,
    element: ENEMY_TACTICAL_PROFILES[kind].element,
    archetype: ENEMY_TACTICAL_PROFILES[kind].archetype,
  };
}

export function generateWaveEnemies(
  wave: number,
  arenaWidth: number,
  groundY: number,
  chapter: ChapterDef,
  director?: DirectorAssessment,
  oaths: OathId[] = [],
  mode: GameModeId = 'campaign',
  dailyMutators: DailyMutatorId[] = [],
  anomaly: WaveAnomalyDef | null = null,
  ascensionLevel: AscensionLevel = 0
): Enemy[] {
  const enemies: Enemy[] = [];
  const ascDef = ASCENSION_DEFS[ascensionLevel] ?? ASCENSION_DEFS[0];
  const scale =
    mode === 'boss_rush'
      ? Math.pow(1.28, wave - 1) * chapter.enemyScale
      : Math.pow(ENEMY_HP_GROWTH_PER_WAVE, wave - 1) * chapter.enemyScale;
  const { kinds, isChapterBossWave, bossVariant } = buildWaveKinds(
    wave,
    chapter,
    director,
    mode,
    dailyMutators,
    ascensionLevel
  );
  const count = kinds.length;
  let nextId = 1;

  const directorHpScale = director?.hpScale ?? 1;
  const directorAtkScale = director?.atkScale ?? 1;
  const directorSpeedScale = director?.speedScale ?? 1;
  const directorGoldMult =
    (director?.goldBonusMult ?? 1) * (mode === 'abyss_frenzy' ? 1 + wave * 0.08 : 1);

  const bloodMoonHp =
    (oaths.includes('blood_moon') ? 1.3 : 1) * (dailyMutators.includes('crit_festival') ? 1.25 : 1);
  const bloodMoonAtk = oaths.includes('blood_moon') ? 1.2 : 1;
  const swiftHordeSpeed =
    (oaths.includes('swift_horde') ? 1.25 : 1) *
    (dailyMutators.includes('golden_rain') ? 1.2 : 1) *
    (anomaly?.id === 'gold_fog' ? 1.15 : 1);
  const swiftUltInterval = dailyMutators.includes('swift_ult') ? 0.82 : 1;
  const swiftBossBall = oaths.includes('swift_horde') ? 1 : 0;

  for (let i = 0; i < count; i++) {
    const kind = kinds[i];
    const tpl = ENEMY_TEMPLATES[kind];
    const isBoss = kind === 'boss';
    // Mini-chefe (onda 5) com vida cheia: com 0.9 ele caía sem ser uma prova.
    const bossFactor = isBoss ? (isChapterBossWave ? 1.35 : 1.0) : 1;
    const hp = Math.round(
      tpl.baseHp * scale * bossFactor * directorHpScale * bloodMoonHp * ascDef.enemyHpScale
    );
    const shield = Math.round(
      tpl.baseShield *
        scale *
        (isBoss && isChapterBossWave ? 1.2 : 1) *
        directorHpScale *
        bloodMoonHp *
        ascDef.enemyHpScale *
        (isBoss ? 1 + ascDef.bossShieldBonus : 1)
    );
    const atk = Math.round(
      tpl.baseAtk *
        (1 + (wave - 1) * 0.13) *
        (0.72 + chapter.enemyScale * 0.28) *
        directorAtkScale *
        bloodMoonAtk *
        ascDef.enemyAtkScale
    );

    const isBoiuna = isBoss && bossVariant === 'boiuna';
    const enemyName = isBoss
      ? isBoiuna
        ? BOIUNA_BOSS_META.name
        : isChapterBossWave
          ? chapter.bossName
          : `Assombração da Onda ${wave}`
      : tpl.name;

    let spawnX = arenaWidth + 32 + i * 74;
    if (count >= 5) {
      const openingCount = Math.max(2, Math.floor(count * 0.35));
      if (i < openingCount) {
        spawnX = arenaWidth + 32 + i * 68;
      } else {
        const climaxOffset = (i - openingCount) * 62;
        spawnX = arenaWidth + 32 + (openingCount - 1) * 68 + 210 + climaxOffset;
      }
    }

    enemies.push({
      id: nextId++,
      kind,
      name: enemyName,
      x: spawnX,
      y: groundY - tpl.radius,
      vx: Number((tpl.speed * directorSpeedScale * swiftHordeSpeed).toFixed(2)),
      radius: tpl.radius,
      hp,
      maxHp: hp,
      shield,
      maxShield: shield,
      atk,
      attackInterval: Number((tpl.attackInterval * swiftUltInterval).toFixed(2)),
      attackTimer: 0.6 + (i % 3) * 0.25,
      healCooldown: kind === 'shaman' ? 3.2 : undefined,
      range: tpl.range,
      goldReward: Math.round(tpl.goldReward * (1 + (wave - 1) * 0.12) * directorGoldMult),
      ballReward: isBoss
        ? (isChapterBossWave ? 7 : 5) + swiftBossBall
        : wave === 1
          ? Math.max(3, tpl.ballReward)
          : tpl.ballReward,
      poisonDps: 0,
      poisonTimer: 0,
      hitFlashTimer: 0,
      attackLungeTimer: 0,
      knockbackX: 0,
      color: isBoiuna ? '#0e7490' : tpl.color,
      accentColor: isBoiuna ? '#22d3ee' : tpl.accentColor,
      isBoss,
      bossVariant: isBoss ? bossVariant : undefined,
      poisonStacks: 0,
      slowTimer: 0,
      stunTimer: 0,
      abyssMark: 0,
      specialCooldown: isBoss ? Number((4.5 + Math.random() * 1.5).toFixed(2)) : 0,
      specialTelegraph: 0,
      specialTargetX: 0,
      bossPhase: 1,
      bossCycleIndex: 0,
      specialKind: isBoiuna ? 'hydro_beam' : 'slam',
      specialDuration: 1.05,
      pendingVolleyShots: 0,
      pendingVolleyTimer: 0,
      element: isBoss
        ? isBoiuna
          ? BOIUNA_BOSS_META.element
          : CHAPTER_TACTICAL_PROFILES[chapter.id].bossElement
        : ENEMY_TACTICAL_PROFILES[kind].element,
      archetype: isBoss ? 'colosso' : ENEMY_TACTICAL_PROFILES[kind].archetype,
    });
  }

  if (anomaly?.id === 'golden_spirit') {
    const tpl = ENEMY_TEMPLATES.saci_dourado;
    const spiritHp = Math.max(28, Math.round(tpl.baseHp * scale * 1.15 * directorHpScale));
    enemies.push({
      id: nextId++,
      kind: 'saci_dourado',
      name: tpl.name,
      x: arenaWidth + 160,
      y: groundY - tpl.radius,
      vx: Number((tpl.speed * directorSpeedScale).toFixed(2)),
      radius: tpl.radius,
      hp: spiritHp,
      maxHp: spiritHp,
      shield: 0,
      maxShield: 0,
      atk: tpl.baseAtk,
      attackInterval: tpl.attackInterval,
      attackTimer: 1.0,
      range: tpl.range,
      goldReward: tpl.goldReward,
      ballReward: tpl.ballReward,
      poisonDps: 0,
      poisonTimer: 0,
      hitFlashTimer: 0,
      attackLungeTimer: 0,
      knockbackX: 0,
      color: tpl.color,
      accentColor: tpl.accentColor,
      isBoss: false,
      poisonStacks: 0,
      slowTimer: 0,
      stunTimer: 0,
      abyssMark: 0,
      specialCooldown: 0,
      specialTelegraph: 0,
      specialTargetX: 0,
      bossPhase: 1,
      bossCycleIndex: 0,
      specialKind: 'slam',
      specialDuration: 1.05,
      pendingVolleyShots: 0,
      pendingVolleyTimer: 0,
      element: ENEMY_TACTICAL_PROFILES.saci_dourado.element,
      archetype: ENEMY_TACTICAL_PROFILES.saci_dourado.archetype,
      isGoldenSpirit: true,
    });
  }

  return enemies;
}

export function getCardAffinity(
  heroId: HeroId,
  card: UpgradeCard
): { relation: ItemAffinityRelation; multiplier: number; label: string; reason: string } {
  const profile = HERO_AFFINITY_PROFILES[heroId];
  if (card.isSignature && card.heroId === heroId) {
    return {
      relation: 'affinity',
      multiplier: 1.25,
      label: '✦ Afinidade +25%',
      reason: 'Carta assinatura consagrada ao guardião.',
    };
  }
  if (
    profile.dissonanceCardIds?.includes(card.id) ||
    profile.dissonanceCategories.includes(card.category)
  ) {
    return {
      relation: 'dissonance',
      multiplier: 0.8,
      label: '⚠ Dissonância -20%',
      reason: profile.dissonanceNote,
    };
  }
  if (profile.affinityCategories.includes(card.category)) {
    return {
      relation: 'affinity',
      multiplier: 1.25,
      label: '✦ Afinidade +25%',
      reason: profile.affinityNote,
    };
  }
  return {
    relation: 'neutral',
    multiplier: 1.0,
    label: 'Neutra',
    reason: 'Sem bônus ou penalidade elemental.',
  };
}

export function getCardFusionHints(
  heroId: HeroId,
  cardId: string,
  acquiredSkills: Record<string, number>,
  activeFusions: string[] = []
): Array<{
  recipe: FusionRecipeDef;
  partnerCardId: string;
  partnerCardName: string;
  completesNow: boolean;
}> {
  const hints: Array<{
    recipe: FusionRecipeDef;
    partnerCardId: string;
    partnerCardName: string;
    completesNow: boolean;
  }> = [];

  for (const recipe of FUSION_RECIPES) {
    if (recipe.heroId && recipe.heroId !== heroId) continue;
    if (activeFusions.includes(recipe.id)) continue;
    const [a, b] = recipe.ingredients;
    if (a !== cardId && b !== cardId) continue;
    const partnerCardId = a === cardId ? b : a;
    hints.push({
      recipe,
      partnerCardId,
      partnerCardName: getCardNameById(partnerCardId),
      completesNow: (acquiredSkills[partnerCardId] ?? 0) >= 1,
    });
  }
  return hints;
}

export function willCompleteSynergy(
  acquiredSkills: Record<string, number>,
  card: UpgradeCard
): CardCategory | null {
  const counts = getCategoryCounts(acquiredSkills);
  const syn = SYNERGIES.find((s) => s.category === card.category);
  if (!syn) return null;
  if (counts[card.category] < syn.threshold && counts[card.category] + 1 >= syn.threshold) {
    return card.category;
  }
  return null;
}

export function applyUpgradeCardToStats(
  stats: RunHeroStats,
  card: UpgradeCard
): {
  nextStats: RunHeroStats;
  affinity: ReturnType<typeof getCardAffinity>;
  newlyUnlockedFusions: FusionRecipeDef[];
  corruptedJustAwakened: CorruptedMutationDef | null;
} {
  const currentStack = stats.acquiredSkills[card.id] ?? 0;
  const evo = getCardEvolutionState(currentStack);
  const affinity = getCardAffinity(stats.heroId, card);
  const scaledEvo: CardEvolutionState = {
    ...evo,
    scaleMultiplier: Number((evo.scaleMultiplier * affinity.multiplier).toFixed(2)),
  };

  const applied = card.apply(stats, evo.nextLevel, scaledEvo);
  const acquiredSkills = {
    ...stats.acquiredSkills,
    [card.id]: evo.nextLevel,
  };
  const prevFusions = stats.activeFusions ?? [];
  const activeFusions = [...prevFusions];
  const prevDissonant = stats.dissonantCount ?? 0;
  const dissonantCount = prevDissonant + (affinity.relation === 'dissonance' ? 1 : 0);
  let corruptedMutationActive = Boolean(stats.corruptedMutationActive);
  let corruptedJustAwakened: CorruptedMutationDef | null = null;

  let nextStats: RunHeroStats = {
    ...applied,
    acquiredSkills,
    activeFusions,
    dissonantCount,
    corruptedMutationActive,
  };

  if (!corruptedMutationActive && dissonantCount >= 2) {
    corruptedMutationActive = true;
    nextStats.corruptedMutationActive = true;
    corruptedJustAwakened = CORRUPTED_MUTATIONS[stats.heroId];
    if (stats.heroId === 'mapinguari') {
      nextStats.maxHp = Math.max(1, Math.round(nextStats.maxHp * 0.88));
      nextStats.hp = Math.min(nextStats.maxHp, nextStats.hp);
      nextStats.critChance = Math.min(0.95, Number((nextStats.critChance + 0.25).toFixed(2)));
    } else if (stats.heroId === 'curupira') {
      nextStats.attackInterval = Number((nextStats.attackInterval * 1.1).toFixed(3));
      nextStats.waveShield += 40;
      nextStats.shield += 40;
    } else if (stats.heroId === 'cuca') {
      nextStats.bonusBallsPerKill = Math.max(0, nextStats.bonusBallsPerKill - 1);
      nextStats.atk = Math.round(nextStats.atk * 1.4);
    } else if (stats.heroId === 'tupa_guara') {
      nextStats.maxHp = Math.max(1, Math.round(nextStats.maxHp * 0.85));
      nextStats.hp = Math.min(nextStats.maxHp, nextStats.hp);
    } else if (stats.heroId === 'iara') {
      nextStats.critMult = Number((nextStats.critMult + 0.25).toFixed(2));
    } else if (stats.heroId === 'saci_perere') {
      nextStats.maxHp = Math.max(1, Math.round(nextStats.maxHp * 0.9));
      nextStats.hp = Math.min(nextStats.maxHp, nextStats.hp);
    } else if (stats.heroId === 'lobisomem') {
      nextStats.waveShield = Math.max(0, Math.round(nextStats.waveShield * 0.85));
      nextStats.shield = Math.min(nextStats.waveShield, nextStats.shield);
      nextStats.critMult = Number((nextStats.critMult + 0.2).toFixed(2));
    } else if (stats.heroId === 'mula_sem_cabeca') {
      nextStats.maxHp = Math.max(1, Math.round(nextStats.maxHp * 0.88));
      nextStats.hp = Math.min(nextStats.maxHp, nextStats.hp);
      nextStats.fireTrailDps = Math.round(nextStats.fireTrailDps * 1.5);
    } else if (stats.heroId === 'boto_cor_de_rosa') {
      nextStats.waveShield = Math.max(0, Math.round(nextStats.waveShield * 0.85));
      nextStats.shield = Math.min(nextStats.waveShield, nextStats.shield);
    } else if (stats.heroId === 'vitoria_regia') {
      nextStats.maxHp = Math.max(1, Math.round(nextStats.maxHp * 0.9));
      nextStats.hp = Math.min(nextStats.maxHp, nextStats.hp);
      nextStats.thornsRatio = Number((nextStats.thornsRatio + 0.25).toFixed(2));
      nextStats.poisonMaxStacks = Math.min(6, (nextStats.poisonMaxStacks ?? 1) + 1);
    }
  }

  const newlyUnlockedFusions: FusionRecipeDef[] = [];
  for (const recipe of FUSION_RECIPES) {
    if (recipe.heroId && recipe.heroId !== stats.heroId) continue;
    if (activeFusions.includes(recipe.id)) continue;
    const [ingA, ingB] = recipe.ingredients;
    if ((acquiredSkills[ingA] ?? 0) >= 1 && (acquiredSkills[ingB] ?? 0) >= 1) {
      activeFusions.push(recipe.id);
      newlyUnlockedFusions.push(recipe);
      if (recipe.id === 'fusion_muralha_ita') {
        nextStats.waveShield += 20;
        nextStats.shield += 20;
      } else if (recipe.id === 'fusion_danca_onca') {
        nextStats.attackInterval = Math.max(
          0.22,
          Number((nextStats.attackInterval * 0.94).toFixed(3))
        );
      } else if (recipe.id === 'supreme_iara') {
        nextStats.executeThreshold = Math.min(
          0.45,
          Number((nextStats.executeThreshold + 0.06).toFixed(2))
        );
      } else if (recipe.id === 'fusion_calice_fartura') {
        nextStats.bonusBallsPerKill += 1;
      }
    }
  }

  nextStats = {
    ...nextStats,
    activeFusions,
  };

  return {
    nextStats,
    affinity,
    newlyUnlockedFusions,
    corruptedJustAwakened,
  };
}

export const ELEMENT_META: Record<
  ElementId,
  { id: ElementId; name: string; symbol: string; color: string; bgClass: string }
> = {
  fogo: {
    id: 'fogo',
    name: 'Fogo',
    symbol: '🔥',
    color: '#fb923c',
    bgClass: 'border-orange-500/60 bg-orange-950/50 text-orange-200',
  },
  agua: {
    id: 'agua',
    name: 'Água',
    symbol: '💧',
    color: '#38bdf8',
    bgClass: 'border-sky-500/60 bg-sky-950/50 text-sky-200',
  },
  veneno: {
    id: 'veneno',
    name: 'Veneno',
    symbol: '☠',
    color: '#a3e635',
    bgClass: 'border-lime-500/60 bg-lime-950/50 text-lime-200',
  },
  terra: {
    id: 'terra',
    name: 'Terra',
    symbol: '◆',
    color: '#d6a45b',
    bgClass: 'border-amber-600/60 bg-amber-950/50 text-amber-200',
  },
  tempestade: {
    id: 'tempestade',
    name: 'Raio',
    symbol: '⚡',
    color: '#67e8f9',
    bgClass: 'border-cyan-400/60 bg-cyan-950/50 text-cyan-200',
  },
};

export const ARCHETYPE_LABELS: Record<EnemyArchetype, string> = {
  enxame: 'Enxame',
  blindado: 'Blindado',
  distancia: 'Distância',
  colosso: 'Colosso',
  suporte: 'Suporte',
};

export const ELEMENTAL_REACTIONS: Record<ElementalReactionId, ElementalReactionDef> = {
  fogo_veneno: {
    id: 'fogo_veneno',
    name: 'Fogo-Fátuo Tóxico',
    comboLabel: 'Fogo + Veneno',
    effectDesc: 'Explode o veneno em 85px causando 115% ATK + bônus por acúmulo em área.',
    color: '#a3e635',
    callout: '✦ FOGO-FÁTUO!',
  },
  agua_raio: {
    id: 'agua_raio',
    name: 'Pororoca Elétrica',
    comboLabel: 'Água + Raio',
    effectDesc: 'Dispara 2 arcos elétricos (80% ATK) em inimigos próximos e aplica lentidão.',
    color: '#22d3ee',
    callout: '⚡ POROROCA!',
  },
  terra_fogo: {
    id: 'terra_fogo',
    name: 'Magma da Serra',
    comboLabel: 'Terra + Fogo',
    effectDesc: 'Estilhaça +60% de dano extra no Escudo e abre Fissura Sísmica no solo.',
    color: '#f97316',
    callout: '✦ MAGMA!',
  },
  veneno_abismo: {
    id: 'veneno_abismo',
    name: 'Pântano Maldito',
    comboLabel: 'Água + Veneno',
    effectDesc: 'Espalha veneno em 130px e restaura 5% do HP máximo do Guardião.',
    color: '#2dd4bf',
    callout: '☠ PÂNTANO!',
  },
};

export function getElementalMultiplier(
  attacker: ElementId,
  defender: ElementId
): { mult: number; relation: 'strong' | 'weak' | 'neutral'; shieldPierce: number; label: string } {
  if (attacker === 'fogo' && defender === 'veneno') {
    return { mult: 1.25, relation: 'strong', shieldPierce: 0, label: 'EFICAZ!' };
  }
  if (attacker === 'veneno' && defender === 'agua') {
    return { mult: 1.25, relation: 'strong', shieldPierce: 0, label: 'EFICAZ!' };
  }
  if (attacker === 'agua' && defender === 'fogo') {
    return { mult: 1.25, relation: 'strong', shieldPierce: 0, label: 'EFICAZ!' };
  }
  if (attacker === 'tempestade' && defender === 'terra') {
    return { mult: 1.25, relation: 'strong', shieldPierce: 0.35, label: 'PERFUROU!' };
  }
  if (
    (attacker === 'fogo' && defender === 'agua') ||
    (attacker === 'veneno' && defender === 'fogo') ||
    (attacker === 'agua' && defender === 'veneno')
  ) {
    return { mult: 0.8, relation: 'weak', shieldPierce: 0, label: 'RESISTIU' };
  }
  return { mult: 1.0, relation: 'neutral', shieldPierce: 0, label: '' };
}

export function evaluateChapterHeroMatchup(
  chapterId: ChapterId,
  heroId: HeroId
): HeroMatchupResult {
  const chapter = CHAPTERS[chapterId];
  const chapProfile = CHAPTER_TACTICAL_PROFILES[chapterId];
  const heroProfile = HERO_TACTICAL_PROFILES[heroId];
  const heroElemMeta = ELEMENT_META[heroProfile.element];
  const bossElemMeta = ELEMENT_META[chapProfile.bossElement];

  let score = 0;
  const strongReasons: string[] = [];
  const weakReasons: string[] = [];

  for (const elem of chapProfile.elements) {
    const res = getElementalMultiplier(heroProfile.element, elem);
    if (res.relation === 'strong') {
      score += 2;
      strongReasons.push(`${heroElemMeta.name} supera ${ELEMENT_META[elem].name}`);
    } else if (res.relation === 'weak') {
      score -= 2;
      weakReasons.push(`${ELEMENT_META[elem].name} resiste a ${heroElemMeta.name}`);
    }
  }

  for (const arch of chapProfile.archetypes) {
    if (heroProfile.strongAgainst.includes(arch)) {
      score += 1.5;
      strongReasons.push(`excelente contra ${ARCHETYPE_LABELS[arch]}`);
    }
    if (heroProfile.weakAgainst.includes(arch)) {
      score -= 1.5;
      weakReasons.push(`sofre contra ${ARCHETYPE_LABELS[arch]}`);
    }
  }

  const bossRel = getElementalMultiplier(heroProfile.element, chapProfile.bossElement);
  const shortBoss = chapter.bossName.split(' (')[0].split(',')[0];
  if (bossRel.relation === 'strong') {
    score += 3;
    strongReasons.unshift(`${heroElemMeta.name} pune ${shortBoss} (+25%)`);
  } else if (bossRel.relation === 'weak') {
    score -= 3;
    weakReasons.unshift(`${shortBoss} (${bossElemMeta.name}) resiste a ${heroElemMeta.name}`);
  }

  const rounded = Number(score.toFixed(1));
  const tier: MatchupTier =
    rounded >= 2.5 ? 'recommended' : rounded <= -1.5 ? 'disadvantage' : 'neutral';
  const audacityGoldBonus = tier === 'disadvantage' ? 0.25 : 0;

  let reason: string;
  if (tier === 'recommended') {
    reason = `${Array.from(new Set(strongReasons)).slice(0, 2).join(' e ')}.`;
  } else if (tier === 'disadvantage') {
    reason = `${Array.from(new Set(weakReasons)).slice(0, 2).join(' e ')} (+25% Ouro de Audácia).`;
  } else if (strongReasons.length > 0) {
    reason = `Equilibrado: ${strongReasons[0]}.`;
  } else {
    reason = `Combate neutro contra ${shortBoss}.`;
  }

  return {
    heroId,
    score: rounded,
    tier,
    reason,
    audacityGoldBonus,
  };
}

export function getChapterRecommendations(chapterId: ChapterId): {
  recommended: HeroMatchupResult[];
  neutral: HeroMatchupResult[];
  disadvantage: HeroMatchupResult[];
  all: HeroMatchupResult[];
} {
  const heroIds: HeroId[] = [
    'mapinguari',
    'curupira',
    'cuca',
    'tupa_guara',
    'iara',
    'saci_perere',
    'lobisomem',
    'mula_sem_cabeca',
    'boto_cor_de_rosa',
    'vitoria_regia',
  ];
  const all = heroIds
    .map((id) => evaluateChapterHeroMatchup(chapterId, id))
    .sort((a, b) => b.score - a.score);
  return {
    recommended: all.filter((r) => r.tier === 'recommended'),
    neutral: all.filter((r) => r.tier === 'neutral'),
    disadvantage: all.filter((r) => r.tier === 'disadvantage'),
    all,
  };
}
