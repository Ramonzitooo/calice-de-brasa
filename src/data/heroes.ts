import type {
  CorruptedMutationDef,
  ElementId,
  EnemyArchetype,
  EvolutionRootDef,
  GameModeId,
  HeroAffinityProfile,
  HeroCombatStyle,
  HeroDef,
  HeroId,
  MetaSave,
} from '../game/types';

export const HERO_MASTERY_THRESHOLDS = [0, 100, 260, 480, 760] as const;
export const MASTERY_THRESHOLDS = HERO_MASTERY_THRESHOLDS;
export const MASTERY_TITLES = [
  'Iniciado',
  'Vigia da Mata',
  'Guardião Consagrado',
  'Soberano Ancestral',
  'Lenda do Terreiro',
] as const;

export function getHeroMasteryInfo(rawXp: number): {
  level: number;
  xp: number;
  currentFloor: number;
  nextThreshold: number | null;
  title: string;
  bonusSummary: string;
} {
  const xp = Math.max(0, Math.floor(rawXp || 0));
  let level = 1;
  for (let i = 1; i < HERO_MASTERY_THRESHOLDS.length; i++) {
    if (xp >= HERO_MASTERY_THRESHOLDS[i]) {
      level = i + 1;
    }
  }
  const currentFloor = HERO_MASTERY_THRESHOLDS[level - 1];
  const nextThreshold = level < HERO_MASTERY_THRESHOLDS.length ? HERO_MASTERY_THRESHOLDS[level] : null;
  const title = MASTERY_TITLES[level - 1];

  const bonusParts: string[] = [];
  if (level >= 2) bonusParts.push(level >= 5 ? '+12% ATK' : '+6% ATK');
  if (level >= 3) bonusParts.push('+10% HP e +15 Escudo');
  if (level >= 4) bonusParts.push('+4% CRIT e +10% Ult inicial');
  if (level >= 5) bonusParts.push('+3 Esferas iniciais');

  return {
    level,
    xp,
    currentFloor,
    nextThreshold,
    title,
    bonusSummary: bonusParts.length > 0 ? bonusParts.join(' • ') : 'Alcance 100 XP para +6% ATK',
  };
}

export function computeRunMasteryXp(
  wavesCleared: number,
  bossesDefeated: number,
  mode: GameModeId,
  isVictory: boolean,
  ascensionBonus = 0
): number {
  const base = Math.max(10, wavesCleared * 18 + bossesDefeated * 35 + (isVictory ? 60 : 0));
  const modeMult =
    mode === 'boss_rush' ? 1.25 : mode === 'daily' ? 1.3 : mode === 'abyss_frenzy' ? 1.15 : 1.0;
  return Math.round(base * modeMult * (1 + Math.max(0, ascensionBonus)));
}

export const HEROES: Record<HeroId, HeroDef> = {
  mapinguari: {
    id: 'mapinguari',
    name: 'Mapinguari',
    title: 'Titã da Vanguarda',
    description:
      'Guardião colossal de pelagem impenetrável cujo urro sísmico estilhaça a linha de frente inimiga.',
    portraitUrl: './art/hero-mapinguari.png',
    passiveName: 'Couraça de Pelo',
    passiveDesc: 'Concede +25% de Escudo inicial extra em cada onda.',
    ultimateName: 'Rugido da Boca Ventral',
    ultimateDesc: 'Impacta todos os inimigos em 260% ATK, empurra-os, abre fendas e restaura Escudo.',
    attackStyleName: 'Pancada Sísmica Corpo a Corpo',
    attackStyleDesc: 'Avança pelas casas até ficar adjacente e desfere golpes pesados com onda sísmica.',
    unlockCost: 0,
    accentColor: '#f59e0b',
    secondaryColor: '#b45309',
    projectileStyle: 'blade',
    baseHp: 185,
    baseAtk: 20,
    baseAttackInterval: 0.9,
    baseCritChance: 0.1,
    baseCritMult: 1.75,
    baseMultiStrike: 1,
    baseSplashRadius: 32,
    baseBonusBallsPerKill: 0,
    baseRangeTiles: 1,
    baseMoveTiles: 1,
    baseHitsPerTurn: 1,
    combatRoleShort: 'Corpo a Corpo (1 casa)',
  },
  curupira: {
    id: 'curupira',
    name: 'Curupira',
    title: 'Rastreador das Brasas',
    description:
      'Caçador implacável da mata fechada que confunde suas presas e dispara flechas em brasa.',
    portraitUrl: './art/hero-curupira.png',
    passiveName: 'Passos Trocados',
    passiveDesc: 'Todo 4º ataque disparado é Crítico garantido.',
    ultimateName: 'Saraivada de Brasas',
    ultimateDesc: 'Chuva diagonal de 10 flechas flamejantes com +30% de Crítico e brasas no solo.',
    attackStyleName: 'Flechas Incandescentes',
    attackStyleDesc: 'Rajada ultra-veloz; o 4º disparo perfura e deixa trilha de fogo.',
    unlockCost: 140,
    accentColor: '#fb923c',
    secondaryColor: '#f59e0b',
    projectileStyle: 'arrow',
    baseHp: 162,
    baseAtk: 17,
    baseAttackInterval: 0.65,
    baseCritChance: 0.26,
    baseCritMult: 2.1,
    baseMultiStrike: 2,
    baseSplashRadius: 24,
    baseBonusBallsPerKill: 0,
    baseRangeTiles: 5,
    baseMoveTiles: 1,
    baseHitsPerTurn: 1,
    combatRoleShort: 'Longo Alcance (5 casas)',
  },
  cuca: {
    id: 'cuca',
    name: 'Cuca',
    title: 'Feiticeira do Igapó',
    description:
      'Bruxa ancestral de olhar reptiliano que destila esporos corrosivos e extrai esferas das sombras.',
    portraitUrl: './art/hero-cuca.png',
    passiveName: 'Caldeirão de Esporos',
    passiveDesc: '+1 Esfera extra garantida por abate e explosão alquímica.',
    ultimateName: 'Elixir do Pântano',
    ultimateDesc: 'Impacto ácido em área seguido de 2 poças corrosivas persistentes; o elixir restaura 20% do HP máximo.',
    attackStyleName: 'Bomba Alquímica Parabólica',
    attackStyleDesc: 'Arremesso em arco com gravidade que explode em nuvem ácida persistente.',
    unlockCost: 260,
    accentColor: '#a3e635',
    secondaryColor: '#f59e0b',
    projectileStyle: 'orb',
    baseHp: 165,
    baseAtk: 22,
    baseAttackInterval: 0.84,
    baseCritChance: 0.14,
    baseCritMult: 1.85,
    baseMultiStrike: 1,
    baseSplashRadius: 96,
    baseBonusBallsPerKill: 1,
    baseRangeTiles: 5,
    baseMoveTiles: 1,
    baseHitsPerTurn: 1,
    combatRoleShort: 'Longo Alcance (5 casas)',
  },
  tupa_guara: {
    id: 'tupa_guara',
    name: 'Tupã-Guará',
    title: 'Fúria do Cerrado',
    description:
      'Guerreiro-lobo envolto em trovões que ataca em frenesi crescente conforme seu sangue ferve.',
    portraitUrl: './art/hero-tupa-guara.png',
    passiveName: 'Fúria do Redemoinho',
    passiveDesc: 'Abaixo de 60% HP ataca 20% mais rápido.',
    ultimateName: 'Tempestade de Raios',
    ultimateDesc: 'Invoca 6 raios duplos com atordoamento e cura 20% do HP máximo.',
    attackStyleName: 'Machado Trovejante Bumerangue',
    attackStyleDesc: 'Vai e volta perfurando inimigos na ida e na volta com faíscas elétricas.',
    unlockCost: 420,
    accentColor: '#22d3ee',
    secondaryColor: '#f59e0b',
    projectileStyle: 'axe',
    baseHp: 175,
    baseAtk: 10,
    baseAttackInterval: 0.86,
    baseCritChance: 0.16,
    baseCritMult: 1.9,
    baseMultiStrike: 2,
    baseSplashRadius: 20,
    baseBonusBallsPerKill: 0,
    baseRangeTiles: 2,
    baseMoveTiles: 2,
    baseHitsPerTurn: 1,
    combatRoleShort: 'Investida (2 casas)',
  },
  iara: {
    id: 'iara',
    name: 'Iara',
    title: 'Senhora das Águas Negras',
    description:
      'Entidade abissal dos rios profundos cujo canto hipnótico sentencia inimigos feridos ao abismo.',
    portraitUrl: './art/hero-iara.png',
    passiveName: 'Canto da Profundeza',
    passiveDesc: 'Executa instantaneamente inimigos comuns abaixo de 18% HP.',
    ultimateName: 'Afogamento Astral',
    ultimateDesc: 'Maré sombria global + veneno abissal, vórtices em execuções e cura de 25% HP.',
    attackStyleName: "Corte d'Água Abissal",
    attackStyleDesc: 'Corte de espada à distância que lança ondas cortantes de água sem precisar andar; executa feridos.',
    unlockCost: 600,
    accentColor: '#2dd4bf',
    secondaryColor: '#f59e0b',
    projectileStyle: 'scythe',
    baseHp: 148,
    baseAtk: 23,
    baseAttackInterval: 0.78,
    baseCritChance: 0.22,
    baseCritMult: 2.2,
    baseMultiStrike: 1,
    baseSplashRadius: 24,
    baseBonusBallsPerKill: 0,
    baseRangeTiles: 5,
    baseMoveTiles: 1,
    baseHitsPerTurn: 1,
    combatRoleShort: 'Corte à Distância (5 casas)',
  },
  saci_perere: {
    id: 'saci_perere',
    name: 'Saci-Pererê',
    title: 'Trapaceiro do Redemoinho',
    description:
      'Lenda ágil de gorro escarlate que cavalga ventanias elétricas, empurra hordas e saqueia o ouro da encruzilhada.',
    portraitUrl: './art/hero-saci-perere.png',
    passiveName: 'Redemoinho Traiçoeiro',
    passiveDesc: 'Seus golpes empurram inimigos, rendem +2 Ouro por acerto e +1 Esfera por abate.',
    ultimateName: 'Ciclone do Gorro Escarlate',
    ultimateDesc: 'Dispara 210% ATK em área com empurrão forte, 1,2s de atordoamento, +3 Esferas e +25 Escudo.',
    attackStyleName: 'Redemoinho de Brasa e Raio',
    attackStyleDesc: 'Salta 2 casas e arremessa espirais perfurantes a até 3 casas que empurram e rendem Ouro.',
    unlockCost: 820,
    unlockFeatDesc: 'Ou grátis ao abater 1 Saci Dourado',
    accentColor: '#facc15',
    secondaryColor: '#22d3ee',
    projectileStyle: 'orb',
    baseHp: 138,
    baseAtk: 14,
    baseAttackInterval: 0.72,
    baseCritChance: 0.16,
    baseCritMult: 1.85,
    baseMultiStrike: 1,
    baseSplashRadius: 24,
    baseBonusBallsPerKill: 1,
    baseRangeTiles: 3,
    baseMoveTiles: 2,
    baseHitsPerTurn: 1,
    combatRoleShort: 'Redemoinho (3 casas)',
  },
  lobisomem: {
    id: 'lobisomem',
    name: 'Lobisomem',
    title: 'Berserker da Lua Cheia',
    description:
      'Fera amaldiçoada das sete encruzilhadas que rasga inimigos com garras duplas e fica mais letal quando ferida.',
    portraitUrl: './art/hero-lobisomem.png',
    passiveName: 'Sede da Lua Cheia',
    passiveDesc: 'Escala até +30% ATK e +8% Roubo de Vida proporcional ao HP perdido.',
    ultimateName: 'Uivo da Lua Sangrenta',
    ultimateDesc: 'Impacta toda a arena em 275% ATK, atordoa por 1,0s e restaura 22% HP máximo.',
    attackStyleName: 'Garras Lunares Duplas',
    attackStyleDesc: 'Avança 2 casas por turno e rasga duas vezes seguidas com garras escarlates.',
    unlockCost: 1050,
    unlockFeatDesc: 'Ou grátis ao vencer um capítulo com Lua de Sangue',
    accentColor: '#fb7185',
    secondaryColor: '#9f1239',
    projectileStyle: 'blade',
    baseHp: 172,
    baseAtk: 12,
    baseAttackInterval: 0.78,
    baseCritChance: 0.14,
    baseCritMult: 1.85,
    baseMultiStrike: 1,
    baseSplashRadius: 28,
    baseBonusBallsPerKill: 0,
    baseRangeTiles: 1,
    baseMoveTiles: 2,
    baseHitsPerTurn: 2,
    combatRoleShort: 'Garras Duplas (1 casa)',
  },
  mula_sem_cabeca: {
    id: 'mula_sem_cabeca',
    name: 'Mula-sem-Cabeça',
    title: 'Galope de Fogo-Fátuo',
    description:
      'Corcel espectral das encruzilhadas que avança em galope ardente, deixando trilhas de fogo e coices explosivos.',
    portraitUrl: './art/hero-mula-sem-cabeca.png',
    passiveName: 'Galope de Fogo-Fátuo',
    passiveDesc: 'Cruzar casas aumenta +22% o dano do golpe seguinte, incendeia o alvo e drena 8% do dano como vida.',
    ultimateName: 'Estouro da Meia-Noite',
    ultimateDesc: 'Arremetida flamejante global (250% ATK), trilha de fogo persistente e +20 Escudo.',
    attackStyleName: 'Coice de Brasa em Investida',
    attackStyleDesc: 'Avança 2 casas em galope ardente, ataca a 2 casas em cone ígneo e deixa brasas.',
    unlockCost: 1250,
    unlockFeatDesc: 'Ou grátis ao concluir o Cap. 4 (Boitatá)',
    accentColor: '#fb923c',
    secondaryColor: '#dc2626',
    projectileStyle: 'blade',
    baseHp: 176,
    baseAtk: 22,
    baseAttackInterval: 0.84,
    baseCritChance: 0.16,
    baseCritMult: 1.9,
    baseMultiStrike: 1,
    baseSplashRadius: 42,
    baseBonusBallsPerKill: 0,
    baseRangeTiles: 2,
    baseMoveTiles: 2,
    baseHitsPerTurn: 1,
    combatRoleShort: 'Investida Ígnea (2 casas)',
  },
  boto_cor_de_rosa: {
    id: 'boto_cor_de_rosa',
    name: 'Boto-Cor-de-Rosa',
    title: 'Encantador das Águas',
    description:
      'Espírito sedutor das cheias amazônicas cujo encanto enfraquece os golpes inimigos e atrai oferendas do rio.',
    portraitUrl: './art/hero-boto-cor-de-rosa.png',
    passiveName: 'Encanto da Festa',
    passiveDesc: 'Seus golpes enfeitiçam o alvo (-35% de dano por 1 turno) e drenam 8% do dano como vida; críticos rendem +1 Esfera (máx. 2/onda).',
    ultimateName: 'Baile das Águas Profundas',
    ultimateDesc: 'Onda hipnótica global (220% ATK), enfraquece todos os inimigos, cura 18% HP e +3 Esferas.',
    attackStyleName: 'Onda Encantada do Rio',
    attackStyleDesc: 'Dispara ondas aquáticas a 4 casas que enfeitiçam o alvo e ampliam críticos.',
    unlockCost: 1400,
    unlockFeatDesc: 'Ou grátis ao atingir Maestria Nv. 3 com qualquer Guardião',
    accentColor: '#f472b6',
    secondaryColor: '#2dd4bf',
    projectileStyle: 'orb',
    baseHp: 156,
    baseAtk: 21,
    baseAttackInterval: 0.78,
    baseCritChance: 0.24,
    baseCritMult: 2.2,
    baseMultiStrike: 2,
    baseSplashRadius: 28,
    baseBonusBallsPerKill: 0,
    baseRangeTiles: 4,
    baseMoveTiles: 1,
    baseHitsPerTurn: 1,
    combatRoleShort: 'Encanto (4 casas)',
  },
  vitoria_regia: {
    id: 'vitoria_regia',
    name: 'Vitória-Régia',
    title: 'Guardiã dos Espinhos',
    description:
      'Sentinela botânica do igapó couraçada em pétalas espinhosas que devolve cada golpe em veneno corrosivo.',
    portraitUrl: './art/hero-vitoria-regia.png',
    passiveName: 'Pétalas de Espinho',
    passiveDesc: 'Reflete 38% do dano recebido/bloqueado como Veneno e cura 5% HP ao vencer ondas com 3+ envenenados.',
    ultimateName: 'Desabrochar do Igapó',
    ultimateDesc: 'Espinhos tóxicos globais (235% ATK + Veneno pesado) e +35% Escudo máximo.',
    attackStyleName: 'Chicote de Espinhos Tóxicos',
    attackStyleDesc: 'Golpeia a 3 casas com cipós espinhosos em área que envenenam e protegem.',
    unlockCost: 1600,
    unlockFeatDesc: 'Ou grátis ao concluir o Cap. 5 (Anhangá)',
    accentColor: '#4ade80',
    secondaryColor: '#e879f9',
    projectileStyle: 'scythe',
    baseHp: 186,
    baseAtk: 20,
    baseAttackInterval: 0.86,
    baseCritChance: 0.16,
    baseCritMult: 1.8,
    baseMultiStrike: 1,
    baseSplashRadius: 56,
    baseBonusBallsPerKill: 0,
    baseRangeTiles: 3,
    baseMoveTiles: 1,
    baseHitsPerTurn: 1,
    combatRoleShort: 'Espinhos (3 casas)',
  },
};

export function canClaimHeroByFeat(heroId: HeroId, save: MetaSave): boolean {
  if (heroId === 'saci_perere') {
    return (save.totalGoldenSpirits ?? 0) >= 1;
  }
  if (heroId === 'lobisomem') {
    return (save.bloodMoonClears ?? 0) >= 1;
  }
  if (heroId === 'mula_sem_cabeca') {
    return (save.clearedChapters ?? []).includes(4);
  }
  if (heroId === 'boto_cor_de_rosa') {
    return Object.values(save.heroMastery ?? {}).some(
      (xp) => getHeroMasteryInfo(xp ?? 0).level >= 3
    );
  }
  if (heroId === 'vitoria_regia') {
    return (save.clearedChapters ?? []).includes(5);
  }
  return false;
}

export const HERO_AFFINITY_PROFILES: Record<HeroId, HeroAffinityProfile> = {
  mapinguari: {
    affinityCategories: ['Defesa', 'Ataque'],
    dissonanceCategories: ['Crítico'],
    affinityNote: 'Harmonia com força bruta e proteção da mata.',
    dissonanceNote: 'Precisão furtiva conflita com seu estilo colossal.',
  },
  curupira: {
    affinityCategories: ['Crítico', 'Elemental'],
    dissonanceCategories: ['Defesa'],
    affinityNote: 'Harmonia com brasas vivas e flechas certeiras.',
    dissonanceNote: 'Couraças pesadas desaceleram seus passos trocados.',
  },
  cuca: {
    affinityCategories: ['Elemental', 'Cálice'],
    dissonanceCategories: ['Ataque'],
    affinityNote: 'Harmonia com venenos, poções e oferendas do caldeirão.',
    dissonanceNote: 'Força física direta destoa da alquimia do igapó.',
  },
  tupa_guara: {
    affinityCategories: ['Ataque', 'Elemental'],
    dissonanceCategories: ['Cálice'],
    affinityNote: 'Harmonia com impacto feroz e fúria elétrica.',
    dissonanceNote: 'Artifícios lentos do Cálice refreiam sua tempestade.',
  },
  iara: {
    affinityCategories: ['Crítico', 'Elemental'],
    dissonanceCategories: ['Defesa'],
    dissonanceCardIds: ['ember_nova'],
    affinityNote: 'Harmonia com execuções frias, veneno e maré abissal.',
    dissonanceNote: 'Defesa rígida e Fogo-Fátuo (ember) conflitam com as águas negras.',
  },
  saci_perere: {
    affinityCategories: ['Ataque', 'Cálice'],
    dissonanceCategories: ['Defesa'],
    affinityNote: 'Harmonia com velocidade, ventanias e abundância do Cálice.',
    dissonanceNote: 'Armaduras pesadas prendem os saltos do redemoinho.',
  },
  lobisomem: {
    affinityCategories: ['Ataque', 'Crítico'],
    dissonanceCategories: ['Cálice'],
    affinityNote: 'Harmonia com ferocidade brutal e garras críticas.',
    dissonanceNote: 'Ritmos pacientes do Cálice desaceleram a fúria lunar.',
  },
  mula_sem_cabeca: {
    affinityCategories: ['Ataque', 'Elemental'],
    dissonanceCategories: ['Defesa'],
    affinityNote: 'Harmonia com investidas violentas e trilhas de fogo.',
    dissonanceNote: 'Posturas rígidas de defesa refreiam o galope ardente.',
  },
  boto_cor_de_rosa: {
    affinityCategories: ['Crítico', 'Cálice'],
    dissonanceCategories: ['Ataque'],
    affinityNote: 'Harmonia com encantos certeiros e fartura do Cálice.',
    dissonanceNote: 'Força bruta destoa da sedução sutil das águas.',
  },
  vitoria_regia: {
    affinityCategories: ['Defesa', 'Elemental'],
    dissonanceCategories: ['Crítico'],
    affinityNote: 'Harmonia com pétalas blindadas e esporos corrosivos.',
    dissonanceNote: 'Precisão furtiva conflita com sua flora espinhosa.',
  },
};

export const CORRUPTED_MUTATIONS: Record<HeroId, CorruptedMutationDef> = {
  mapinguari: {
    heroId: 'mapinguari',
    name: 'Fissura Profana',
    tradeOff: '-12% HP Máx.',
    bonus: '+25% Chance Crítica e ondas sísmicas detonam explosões sombrias (+35% ATK).',
  },
  curupira: {
    heroId: 'curupira',
    name: 'Armadura de Cinzas',
    tradeOff: '+10% intervalo de ataque',
    bonus: '+40 Escudo/onda e atacantes corpo a corpo queimam por 25/s.',
  },
  cuca: {
    heroId: 'cuca',
    name: 'Alquimia Brutal',
    tradeOff: '-1 Esfera/abate (mín. 0)',
    bonus: 'Bombas ganham +40% ATK direto e empurrão pesado.',
  },
  tupa_guara: {
    heroId: 'tupa_guara',
    name: 'Relâmpago Áureo',
    tradeOff: '-15% HP Máx.',
    bonus: '+18% ganho de Supremo e abates com raios concedem +2 Ouro.',
  },
  iara: {
    heroId: 'iara',
    name: 'Vapor Abissal',
    tradeOff: '-15% cura em execuções',
    bonus: 'Golpes aplicam queimadura + veneno juntos e +25% Dano Crítico.',
  },
  saci_perere: {
    heroId: 'saci_perere',
    name: 'Redemoinho de Cinzas',
    tradeOff: '-10% HP Máx.',
    bonus: 'Espirais causam +22% dano e cada crítico rende +3 Ouro extra.',
  },
  lobisomem: {
    heroId: 'lobisomem',
    name: 'Maldição da Sétima Noite',
    tradeOff: '-15% Escudo inicial',
    bonus: 'Garras duplas ganham +20% Dano Crítico e sangram mais forte com HP baixo.',
  },
  mula_sem_cabeca: {
    heroId: 'mula_sem_cabeca',
    name: 'Cinza da Encruzilhada',
    tradeOff: '-12% HP Máx.',
    bonus: '+28% dano em ataques flamejantes e trilha de fogo causa ×1,5 DPS.',
  },
  boto_cor_de_rosa: {
    heroId: 'boto_cor_de_rosa',
    name: 'Sedução Sombria',
    tradeOff: '-15% Escudo inicial',
    bonus: 'Alvos enfeitiçados sofrem +25% dano crítico e concedem +3 Ouro ao morrer.',
  },
  vitoria_regia: {
    heroId: 'vitoria_regia',
    name: 'Néctar Podre',
    tradeOff: '-10% HP Máx.',
    bonus: 'Reflexo de espinhos sobe para 55% e veneno acumula +1 carga extra.',
  },
};

export const HERO_EVOLUTION_ROOTS: Record<HeroId, [EvolutionRootDef, EvolutionRootDef]> = {
  mapinguari: [
    {
      id: 'map_ita',
      name: 'Raiz de Ita (Arma Suprema)',
      focus: 'Sísmico + Escudo',
      keyCards: ['mapinguari_quake', 'iron_plates'],
      payoff: 'Desperta Tacape Sísmico de Ita (4 perfurações, atordoamento e bônus de Escudo).',
    },
    {
      id: 'map_jequitiba',
      name: 'Raiz da Muralha Viva',
      focus: 'Reflexo & Sobrevivência',
      keyCards: ['mapinguari_thorns', 'aegis_ward'],
      payoff: 'Escudo massivo convertido em ATK e ondas de choque ao absorver golpes.',
    },
  ],
  curupira: [
    {
      id: 'cur_solar',
      name: 'Raiz Solar (Arma Suprema)',
      focus: 'Crítico + Fogo',
      keyCards: ['curupira_tucum', 'ember_nova'],
      payoff: 'Desperta Arco Solar do Anhangá (anéis solares de 72px em todo crítico).',
    },
    {
      id: 'cur_brasa',
      name: 'Raiz da Caça Incendiária',
      focus: 'Cadência & Esquiva',
      keyCards: ['curupira_deceive', 'rapid_tempo'],
      payoff: 'Críticos em rajada que recarregam a esquiva e semeiam brasas contínuas.',
    },
  ],
  cuca: [
    {
      id: 'cuc_peste',
      name: 'Raiz da Peste (Arma Suprema)',
      focus: 'Veneno & Fragmentação',
      keyCards: ['cuca_ferment', 'venom_flask'],
      payoff: 'Desperta Caldeirão da Peste Ancestral (bombas dividem-se em 2 mini-frascos).',
    },
    {
      id: 'cuc_garimpo',
      name: 'Raiz do Igapó Dourado',
      focus: 'Economia & Explosão',
      keyCards: ['cuca_overflow', 'ball_magnet'],
      payoff: 'Abundância de Esferas para evoluir poções e poças ácidas em cadeia.',
    },
  ],
  tupa_guara: [
    {
      id: 'tup_tempestade',
      name: 'Raiz da Trovoada (Arma Suprema)',
      focus: 'Bumerangue + Raios',
      keyCards: ['tupa_claws', 'storm_conduit'],
      payoff: 'Desperta Machado Tempestuoso de Tupã (bumerangue duplo com arcos elétricos).',
    },
    {
      id: 'tup_cerrado',
      name: 'Raiz do Sangue Feroz',
      focus: 'Fúria & Dreno',
      keyCards: ['tupa_blood', 'crimson_fang'],
      payoff: 'Frenesi sob pressão com roubo de vida convertido em escudo.',
    },
  ],
  iara: [
    {
      id: 'iar_tridente',
      name: 'Raiz das Profundezas (Arma Suprema)',
      focus: 'Homing + Execução',
      keyCards: ['iara_tide', 'executioner_mark'],
      payoff: 'Desperta Tridente das Águas Negras (fragmentos teleguiados extras em críticos).',
    },
    {
      id: 'iar_espelho',
      name: 'Raiz do Espelho Negro',
      focus: 'Sustentação & Supremo',
      keyCards: ['iara_mirror', 'iara_abyss'],
      payoff: 'Execuções em cadeia curam, criam vórtices e recarregam o Supremo.',
    },
  ],
  saci_perere: [
    {
      id: 'sac_ciclone',
      name: 'Raiz do Ciclone (Arma Suprema)',
      focus: 'Mobilidade + Perfuração',
      keyCards: ['saci_salto', 'saci_furacao_eterno'],
      payoff: 'Desperta Gorro do Ciclone Ancestral (perfura 3 alvos e gera +2 Esferas em abates críticos).',
    },
    {
      id: 'sac_fortuna',
      name: 'Raiz da Sorte de Ouro',
      focus: 'Cálice & Ouro',
      keyCards: ['saci_gorro_sorte', 'saci_cachimbo_brasa'],
      payoff: 'Multiplica o saque em cada turno e acelera o carregamento do Supremo.',
    },
  ],
  lobisomem: [
    {
      id: 'lob_sangue',
      name: 'Raiz da Lua Sangrenta (Arma Suprema)',
      focus: 'Garras + Roubo de Vida',
      keyCards: ['lobisomem_presas_sangue', 'lobisomem_lua_sangrenta'],
      payoff: 'Desperta Presas da Lua de Sangue (+35% dano em feridos e cura excedente vira Escudo).',
    },
    {
      id: 'lob_caça',
      name: 'Raiz da Caçada Noturna',
      focus: 'Investida & Combo',
      keyCards: ['lobisomem_passo_feroz', 'lobisomem_garras_duplas'],
      payoff: 'Salta rapidamente sobre a linha inimiga desferindo rajadas de garras.',
    },
  ],
  mula_sem_cabeca: [
    {
      id: 'mul_redeas',
      name: 'Raiz das Rédeas Ígneas (Arma Suprema)',
      focus: 'Brasa + Investida',
      keyCards: ['mula_ferradura_brasa', 'mula_galope_infernal'],
      payoff: 'Desperta Rédeas do Inferno Ancestral (cone ígneo ampliado e fogo persistente).',
    },
    {
      id: 'mul_estouro',
      name: 'Raiz do Estouro Noturno',
      focus: 'Mobilidade & Coice Duplo',
      keyCards: ['mula_crina_fogo', 'mula_coice_duplo'],
      payoff: 'Aumenta o alcance do galope e encadeia coices flamejantes por turno.',
    },
  ],
  boto_cor_de_rosa: [
    {
      id: 'bot_perola',
      name: 'Raiz da Pérola Abissal (Arma Suprema)',
      focus: 'Crítico + Cálice',
      keyCards: ['boto_canto_festa', 'boto_chapeu_encantado'],
      payoff: 'Desperta Chapéu de Pérola Abissal (+1 perfuração e +25% crítico em enfeitiçados).',
    },
    {
      id: 'bot_mare',
      name: 'Raiz da Maré Encantada',
      focus: 'Alcance & Dança Dupla',
      keyCards: ['boto_salto_rio', 'boto_danca_dupla'],
      payoff: 'Ataca de longe multiplicando ondas encantadas e esferas por abate.',
    },
  ],
  vitoria_regia: [
    {
      id: 'vit_coroa',
      name: 'Raiz da Coroa Carnívora (Arma Suprema)',
      focus: 'Espinhos + Veneno',
      keyCards: ['vitoria_espinho_toxico', 'vitoria_flor_carnivora'],
      payoff: 'Desperta Coroa do Igapó Carnívoro (2 cargas de veneno/acerto e +25% dano em área).',
    },
    {
      id: 'vit_muralha',
      name: 'Raiz do Igapó Fechado',
      focus: 'Blindagem & Cipó Duplo',
      keyCards: ['vitoria_raiz_profunda', 'vitoria_cipo_duplo'],
      payoff: 'Combina defesa espessa com golpes múltiplos que acumulam veneno velozmente.',
    },
  ],
};

export const HERO_TACTICAL_PROFILES: Record<
  HeroId,
  {
    element: ElementId;
    style: HeroCombatStyle;
    styleLabel: string;
    strongAgainst: EnemyArchetype[];
    weakAgainst: EnemyArchetype[];
  }
> = {
  mapinguari: {
    element: 'terra',
    style: 'melee_aoe',
    styleLabel: 'Bruto / Área',
    strongAgainst: ['enxame', 'colosso'],
    weakAgainst: ['distancia'],
  },
  curupira: {
    element: 'fogo',
    style: 'ranged_crit',
    styleLabel: 'Alcance / Crítico',
    strongAgainst: ['distancia', 'suporte'],
    weakAgainst: ['blindado'],
  },
  cuca: {
    element: 'veneno',
    style: 'magic_dot',
    styleLabel: 'Magia / Veneno',
    strongAgainst: ['blindado', 'enxame'],
    weakAgainst: ['colosso'],
  },
  tupa_guara: {
    element: 'tempestade',
    style: 'hybrid_pierce',
    styleLabel: 'Perfuração / Raio',
    strongAgainst: ['blindado', 'suporte'],
    weakAgainst: ['enxame'],
  },
  iara: {
    element: 'agua',
    style: 'magic_homing',
    styleLabel: 'Teleguiado / Execução',
    strongAgainst: ['distancia', 'suporte'],
    weakAgainst: ['enxame'],
  },
  saci_perere: {
    element: 'tempestade',
    style: 'hybrid_pierce',
    styleLabel: 'Redemoinho / Ouro',
    strongAgainst: ['enxame', 'blindado'],
    weakAgainst: ['colosso'],
  },
  lobisomem: {
    element: 'terra',
    style: 'melee_aoe',
    styleLabel: 'Garras / Berserker',
    strongAgainst: ['colosso', 'enxame'],
    weakAgainst: ['distancia'],
  },
  mula_sem_cabeca: {
    element: 'fogo',
    style: 'melee_aoe',
    styleLabel: 'Investida / Brasa',
    strongAgainst: ['enxame', 'suporte'],
    weakAgainst: ['blindado'],
  },
  boto_cor_de_rosa: {
    element: 'agua',
    style: 'ranged_crit',
    styleLabel: 'Encanto / Crítico',
    strongAgainst: ['colosso', 'distancia'],
    weakAgainst: ['enxame'],
  },
  vitoria_regia: {
    element: 'veneno',
    style: 'magic_dot',
    styleLabel: 'Espinhos / Veneno',
    strongAgainst: ['blindado', 'colosso'],
    weakAgainst: ['distancia'],
  },
};
