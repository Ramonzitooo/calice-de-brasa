import type {
  CardCategory,
  CardEvolutionState,
  FusionId,
  FusionRecipeDef,
  HeroId,
  SynergyDef,
  UpgradeCard,
} from '../game/types';

export const ITEM_ART: Record<string, string> = {
  sword: './art/items/item-sword.png',
  tacape: './art/items/relic-tacape.png',
  shield: './art/items/item-shield.png',
  armor: './art/items/relic-couro-tapir.png',
  heart: './art/items/item-heart.png',
  crosshair: './art/items/item-crosshair.png',
  flame: './art/items/item-flame.png',
  bolt: './art/items/item-bolt.png',
  zap: './art/items/power-whirlwind.png',
  sparkles: './art/items/item-sparkles.png',
  chalice: './art/calice-marajoara.png',
  chest: './art/items/chest-marajoara.png',
  frog: './art/items/relic-muiraquita.png',
  flask: './art/items/power-venom.png',
  venom: './art/items/power-venom.png',
  droplet: './art/items/power-water.png',
  water: './art/items/power-water.png',
  blood: './art/items/power-blood.png',
  stride: './art/items/power-stride.png',
  axe: './art/items/power-axe.png',
  arrows: './art/items/power-arrows.png',
  whirlwind: './art/items/power-whirlwind.png',
  thorns: './art/items/power-thorns.png',
  coins: './art/items/power-gold.png',
  gold: './art/items/power-gold.png',
  crown: './art/items/power-crown.png',
  gem: './art/items/item-sparkles.png',
  claw: './art/items/power-claw.png',
  quake: './art/items/power-quake.png',
  hoof: './art/items/power-hoof.png',
  charm: './art/items/power-charm.png',
};

export const SYNERGIES: SynergyDef[] = [
  {
    category: 'Ataque',
    name: 'Fúria da Mata',
    description: '+25% de dano final em todos os golpes e +10% de cadência de ataque.',
    threshold: 3,
  },
  {
    category: 'Defesa',
    name: 'Casca de Peroba',
    description: 'Regenera 15% do Escudo por onda (mín. 12) a cada 5 segundos em combate.',
    threshold: 3,
  },
  {
    category: 'Crítico',
    name: 'Olho de Gavião-Real',
    description: 'Todo acerto crítico gera +6 de carga extra no Golpe Supremo.',
    threshold: 3,
  },
  {
    category: 'Elemental',
    name: 'Praga do Boitatá',
    description: 'Inimigos envenenados explodem ao morrer, causando 1.2× ATK em área.',
    threshold: 3,
  },
  {
    category: 'Cálice',
    name: 'Oferenda do Cálice',
    description: 'Adiciona +1 portal ×2 extra no tabuleiro e maior chance de Mega Esferas.',
    threshold: 3,
  },
];

export const BASE_UPGRADE_CARDS: UpgradeCard[] = [
  {
    id: 'forged_edge',
    name: 'Tacape de Ipê-Roxo',
    description: '+8 de Ataque base em todos os golpes.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(8 * evo.scaleMultiplier)} de Ataque base em todos os golpes.`,
    rarity: 'common',
    category: 'Ataque',
    cost: 4,
    icon: 'tacape',
    apply: (s, _lvl, evo) => ({ ...s, atk: s.atk + Math.round(8 * evo.scaleMultiplier) }),
  },
  {
    id: 'jiboia_venom',
    name: 'Veneno da Jibóia',
    description: '+4 de Veneno por segundo e +1 carga máxima de veneno nos alvos.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(4 * evo.scaleMultiplier)} de Veneno/s e +1 carga máxima de veneno nos alvos.`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 8,
    icon: 'venom',
    apply: (s, _lvl, evo) => ({
      ...s,
      poisonDps: s.poisonDps + Math.round(4 * evo.scaleMultiplier),
      poisonMaxStacks: Math.min(6, (s.poisonMaxStacks ?? 1) + 1),
    }),
  },
  {
    id: 'coracao_sumauma',
    name: 'Coração de Sumaúma',
    description: '+40 de HP Máximo e restaura 40 de Vida.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(40 * evo.scaleMultiplier)} de HP Máximo e restaura ${Math.round(40 * evo.scaleMultiplier)} de Vida.`,
    rarity: 'rare',
    category: 'Defesa',
    cost: 8,
    icon: 'heart',
    apply: (s, _lvl, evo) => {
      const gain = Math.round(40 * evo.scaleMultiplier);
      const maxHp = s.maxHp + gain;
      return { ...s, maxHp, hp: Math.min(maxHp, s.hp + gain) };
    },
  },
  {
    id: 'olho_gaviao',
    name: 'Olho de Gavião-Real',
    description: '+8% de chance de Acerto Crítico.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(8 * evo.scaleMultiplier)}% de chance de Acerto Crítico.`,
    rarity: 'rare',
    category: 'Crítico',
    cost: 8,
    icon: 'crosshair',
    apply: (s, _lvl, evo) => ({
      ...s,
      critChance: Math.min(0.95, Number((s.critChance + 0.08 * evo.scaleMultiplier).toFixed(2))),
    }),
  },
  {
    id: 'espinhos_vitoria',
    name: 'Espinhos da Vitória-Régia',
    description: '+15% de dano refletido como Veneno e +2 de Veneno/s.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(15 * evo.scaleMultiplier)}% de dano refletido como Veneno e +${Math.round(2 * evo.scaleMultiplier)} de Veneno/s.`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 8,
    icon: 'thorns',
    apply: (s, _lvl, evo) => ({
      ...s,
      thornsRatio: Number((s.thornsRatio + 0.15 * evo.scaleMultiplier).toFixed(2)),
      poisonDps: s.poisonDps + Math.round(2 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'garra_onca',
    name: 'Garra da Onça-Preta',
    description: '+6 de Ataque e +10% de dano crítico.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(6 * evo.scaleMultiplier)} de Ataque e +${Math.round(10 * evo.scaleMultiplier)}% de dano crítico.`,
    rarity: 'epic',
    category: 'Ataque',
    cost: 12,
    icon: 'claw',
    apply: (s, _lvl, evo) => ({
      ...s,
      atk: s.atk + Math.round(6 * evo.scaleMultiplier),
      critMult: Number((s.critMult + 0.1 * evo.scaleMultiplier).toFixed(2)),
    }),
  },
  {
    id: 'casca_tatu',
    name: 'Casca de Tatu-Canastra',
    description: '+3 de Armadura e +25 de Escudo por onda.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(3 * evo.scaleMultiplier)} de Armadura e +${Math.round(25 * evo.scaleMultiplier)} de Escudo por onda.`,
    rarity: 'rare',
    category: 'Defesa',
    cost: 8,
    icon: 'shield',
    apply: (s, _lvl, evo) => ({
      ...s,
      armor: s.armor + Math.round(3 * evo.scaleMultiplier),
      waveShield: s.waveShield + Math.round(25 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'rapid_tempo',
    name: 'Bote da Sucuri',
    description: 'Ataca mais rápido (+chance de Golpe Extra no turno e +4% carga Suprema/abate).',
    getDescription: (_lvl, evo) =>
      `Ataca ${Math.round(18 * (evo.isEvolved ? 1.15 : 1))}% mais rápido (+chance de Golpe Extra no turno e +4% carga Suprema/abate).`,
    rarity: 'rare',
    category: 'Ataque',
    cost: 8,
    icon: 'stride',
    apply: (s, _lvl, evo) => ({
      ...s,
      attackInterval: Math.max(
        0.24,
        Number((s.attackInterval * (evo.isEvolved ? 0.79 : 0.82)).toFixed(3))
      ),
      bonusUltPerKill: s.bonusUltPerKill + 4,
    }),
  },
  {
    id: 'twin_volley',
    name: 'Revoada de Taquaras',
    description: '+1 projétil adicional por ataque contra as criaturas.',
    getDescription: (_lvl, evo) =>
      evo.isEvolved
        ? '+1 projétil adicional por ataque e +6 de Ataque evolutivo.'
        : '+1 projétil adicional por ataque contra as criaturas.',
    rarity: 'epic',
    category: 'Ataque',
    cost: 14,
    icon: 'arrows',
    apply: (s, _lvl, evo) => ({
      ...s,
      multiStrike: Math.min(6, s.multiStrike + 1),
      atk: s.atk + (evo.isEvolved ? 6 : 0),
    }),
  },
  {
    id: 'ascendant_oath',
    name: 'Bênção de Tupã',
    description: '+20 de Ataque, +65 de HP Máximo e restaura 100% da Vida.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(20 * evo.scaleMultiplier)} de Ataque, +${Math.round(65 * evo.scaleMultiplier)} de HP Máximo e cura 100%.`,
    rarity: 'legendary',
    category: 'Ataque',
    cost: 22,
    icon: 'crown',
    apply: (s, _lvl, evo) => {
      const nextMax = s.maxHp + Math.round(65 * evo.scaleMultiplier);
      return {
        ...s,
        atk: s.atk + Math.round(20 * evo.scaleMultiplier),
        maxHp: nextMax,
        hp: nextMax,
      };
    },
  },
  {
    id: 'titan_heart',
    name: 'Raiz de Sumaúma',
    description: '+50 de Vida Máxima e cura 50 de HP imediatamente.',
    getDescription: (_lvl, evo) => {
      const bonus = Math.round(50 * evo.scaleMultiplier);
      return `+${bonus} de Vida Máxima e cura ${bonus} de HP imediatamente.`;
    },
    rarity: 'common',
    category: 'Defesa',
    cost: 4,
    icon: 'heart',
    apply: (s, _lvl, evo) => {
      const bonus = Math.round(50 * evo.scaleMultiplier);
      return {
        ...s,
        maxHp: s.maxHp + bonus,
        hp: Math.min(s.maxHp + bonus, s.hp + bonus),
      };
    },
  },
  {
    id: 'aegis_ward',
    name: 'Manto de Pajelança',
    description: '+26 de Escudo espiritual renovável a cada onda.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(26 * evo.scaleMultiplier)} de Escudo espiritual renovável a cada onda.`,
    rarity: 'common',
    category: 'Defesa',
    cost: 5,
    icon: 'shield',
    apply: (s, _lvl, evo) => {
      const bonus = Math.round(26 * evo.scaleMultiplier);
      return {
        ...s,
        waveShield: s.waveShield + bonus,
        shield: s.shield + bonus,
      };
    },
  },
  {
    id: 'iron_plates',
    name: 'Casco de Tatu-Açu',
    description: '+3 de Armadura fixa (reduz todo dano recebido).',
    getDescription: (_lvl, evo) =>
      `+${Math.round(3 * evo.scaleMultiplier)} de Armadura fixa (reduz todo dano recebido).`,
    rarity: 'common',
    category: 'Defesa',
    cost: 5,
    icon: 'armor',
    apply: (s, _lvl, evo) => ({
      ...s,
      armor: s.armor + Math.round(3 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'crimson_fang',
    name: 'Sede da Matinta',
    description: '+10% de Roubo de Vida sobre todo dano causado.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(10 * (evo.isEvolved ? 1.2 : 1))}% de Roubo de Vida sobre todo dano causado.`,
    rarity: 'epic',
    category: 'Defesa',
    cost: 13,
    icon: 'blood',
    apply: (s, _lvl, evo) => ({
      ...s,
      lifesteal: Math.min(0.55, Number((s.lifesteal + (evo.isEvolved ? 0.12 : 0.1)).toFixed(2))),
    }),
  },
  {
    id: 'shadow_edge',
    name: 'Garra de Harpia',
    description: '+8% de Chance Crítica e +4 de Ataque.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(8 * evo.scaleMultiplier)}% de Chance Crítica e +${Math.round(4 * evo.scaleMultiplier)} de Ataque.`,
    rarity: 'common',
    category: 'Crítico',
    cost: 5,
    icon: 'crosshair',
    apply: (s, _lvl, evo) => ({
      ...s,
      critChance: Math.min(0.88, s.critChance + 0.08 * evo.scaleMultiplier),
      atk: s.atk + Math.round(4 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'keen_focus',
    name: 'Bote da Jaguatirica',
    description: '+12% de Chance Crítica e +25% de Dano Crítico.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(12 * evo.scaleMultiplier)}% de Chance Crítica e +${Math.round(25 * evo.scaleMultiplier)}% Dano Crítico.`,
    rarity: 'rare',
    category: 'Crítico',
    cost: 8,
    icon: 'claw',
    apply: (s, _lvl, evo) => ({
      ...s,
      critChance: Math.min(0.88, s.critChance + 0.12 * evo.scaleMultiplier),
      critMult: Number((s.critMult + 0.25 * evo.scaleMultiplier).toFixed(2)),
    }),
  },
  {
    id: 'assassin_instinct',
    name: 'Tocaia na Mata Escura',
    description: '+50% de Dano Crítico e +6% de Chance Crítica.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(50 * evo.scaleMultiplier)}% de Dano Crítico e +6% de Chance Crítica.`,
    rarity: 'epic',
    category: 'Crítico',
    cost: 12,
    icon: 'sword',
    apply: (s, _lvl, evo) => ({
      ...s,
      critMult: Number((s.critMult + 0.5 * evo.scaleMultiplier).toFixed(2)),
      critChance: Math.min(0.88, s.critChance + 0.06),
    }),
  },
  {
    id: 'executioner_mark',
    name: 'Marca do Anhangá',
    description: '+15% de Chance Crítica, +12 de Ataque e +30% Dano Crítico.',
    getDescription: (_lvl, evo) =>
      `+15% Chance Crítica, +${Math.round(12 * evo.scaleMultiplier)} ATK e +${Math.round(30 * evo.scaleMultiplier)}% Dano Crítico.`,
    rarity: 'legendary',
    category: 'Crítico',
    cost: 19,
    icon: 'crown',
    apply: (s, _lvl, evo) => ({
      ...s,
      critChance: Math.min(0.92, s.critChance + 0.15),
      atk: s.atk + Math.round(12 * evo.scaleMultiplier),
      critMult: Number((s.critMult + 0.3 * evo.scaleMultiplier).toFixed(2)),
    }),
  },
  {
    id: 'arcane_spark',
    name: 'Redemoinho Bravio',
    description: 'Seus golpes saltam com +1 raio em cadeia adicional.',
    getDescription: (_lvl, evo) =>
      evo.tier >= 3
        ? 'Seus golpes saltam com +2 raios em cadeia evolutivos.'
        : 'Seus golpes saltam com +1 raio em cadeia adicional.',
    rarity: 'common',
    category: 'Elemental',
    cost: 5,
    icon: 'whirlwind',
    apply: (s, _lvl, evo) => ({
      ...s,
      chainLightning: s.chainLightning + (evo.tier >= 3 ? 2 : 1),
    }),
  },
  {
    id: 'venom_flask',
    name: 'Peçonha de Jararaca',
    description: 'Aplica +9 de dano por segundo de Veneno nos alvos atingidos.',
    getDescription: (_lvl, evo) =>
      `Aplica +${Math.round(9 * evo.scaleMultiplier)} de dano/s de Veneno nos alvos atingidos.`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 8,
    icon: 'venom',
    apply: (s, _lvl, evo) => ({
      ...s,
      poisonDps: s.poisonDps + Math.round(9 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'storm_conduit',
    name: 'Trovão dos Goyazes',
    description: 'Dispara raios em cadeia em até +2 inimigos próximos.',
    getDescription: (_lvl, evo) =>
      `Dispara raios em cadeia em até +${evo.isEvolved ? 3 : 2} inimigos próximos.`,
    rarity: 'epic',
    category: 'Elemental',
    cost: 13,
    icon: 'bolt',
    apply: (s, _lvl, evo) => ({
      ...s,
      chainLightning: s.chainLightning + (evo.isEvolved ? 3 : 2),
    }),
  },
  {
    id: 'ember_nova',
    name: 'Fogo-Fátuo do Boitatá',
    description: '+42 px de raio de explosão em área e +6 de Ataque.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(42 * evo.scaleMultiplier)} px de raio de explosão e +${Math.round(6 * evo.scaleMultiplier)} de Ataque.`,
    rarity: 'epic',
    category: 'Elemental',
    cost: 12,
    icon: 'flame',
    apply: (s, _lvl, evo) => ({
      ...s,
      splashRadius: s.splashRadius + Math.round(42 * evo.scaleMultiplier),
      atk: s.atk + Math.round(6 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'ball_magnet',
    name: 'Semente de Guaraná',
    description: '+25% de Ouro por abate e +1 Esfera extra garantida.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(25 * evo.scaleMultiplier)}% de Ouro por abate e +1 Esfera extra garantida.`,
    rarity: 'common',
    category: 'Cálice',
    cost: 5,
    icon: 'frog',
    apply: (s, _lvl, evo) => ({
      ...s,
      goldBonusMult: Number((s.goldBonusMult + 0.25 * evo.scaleMultiplier).toFixed(2)),
      bonusBallsPerKill: s.bonusBallsPerKill + 1,
    }),
  },
  {
    id: 'goblet_alchemy',
    name: 'Garimpo de Pepitas',
    description: '+1 Esfera Dourada extra e +4% de carga suprema por abate.',
    getDescription: (_lvl, evo) =>
      `+${evo.tier >= 3 ? 2 : 1} Esfera(s) extra(s) e +${Math.round(4 * evo.scaleMultiplier)}% carga suprema/abate.`,
    rarity: 'rare',
    category: 'Cálice',
    cost: 9,
    icon: 'gold',
    apply: (s, _lvl, evo) => ({
      ...s,
      bonusBallsPerKill: s.bonusBallsPerKill + (evo.tier >= 3 ? 2 : 1),
      bonusUltPerKill: s.bonusUltPerKill + Math.round(4 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'abundant_forge',
    name: 'Urna Marajoara',
    description: '+15% de carga suprema por abate e +1 Esfera extra por inimigo.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(15 * evo.scaleMultiplier)}% de carga suprema/abate e +1 Esfera extra.`,
    rarity: 'epic',
    category: 'Cálice',
    cost: 13,
    icon: 'chalice',
    apply: (s, _lvl, evo) => ({
      ...s,
      bonusUltPerKill: s.bonusUltPerKill + Math.round(15 * evo.scaleMultiplier),
      bonusBallsPerKill: s.bonusBallsPerKill + 1,
    }),
  },
  {
    id: 'prism_gate',
    name: 'Altar dos Encantados',
    description: 'Aumenta o bônus dos portais do Cálice em +1 na fase de queda.',
    getDescription: (_lvl, evo) =>
      `Aumenta o bônus dos portais do Cálice em +${evo.tier >= 3 ? 2 : 1} na fase de queda.`,
    rarity: 'legendary',
    category: 'Cálice',
    cost: 18,
    icon: 'sparkles',
    apply: (s, _lvl, evo) => ({
      ...s,
      gateBonusValue: s.gateBonusValue + (evo.tier >= 3 ? 2 : 1),
    }),
  },
];

export const HERO_SIGNATURE_CARDS: UpgradeCard[] = [
  {
    id: 'mapinguari_stride',
    name: 'Passada Sísmica',
    description: 'Avança +1 casa extra por turno pela mata e concede +14 Escudo/onda.',
    getDescription: (_lvl, evo) =>
      `Avança +1 casa extra por turno pela mata e concede +${Math.round(14 * evo.scaleMultiplier)} Escudo/onda.`,
    rarity: 'common',
    category: 'Defesa',
    cost: 5,
    icon: 'stride',
    heroId: 'mapinguari',
    isSignature: true,
    apply: (s, _lvl, evo) => {
      const shieldGain = Math.round(14 * evo.scaleMultiplier);
      return {
        ...s,
        moveTiles: Math.min(4, (s.moveTiles ?? 1) + 1),
        waveShield: s.waveShield + shieldGain,
        shield: s.shield + shieldGain,
      };
    },
  },
  {
    id: 'mapinguari_flurry',
    name: 'Punhos da Mata',
    description: '+1 Golpe corpo a corpo extra por turno (acumulável) e +3 ATK.',
    getDescription: (_lvl, evo) =>
      `+1 Golpe corpo a corpo extra por turno (acumulável) e +${Math.round(3 * evo.scaleMultiplier)} ATK.`,
    rarity: 'rare',
    category: 'Ataque',
    cost: 8,
    icon: 'tacape',
    heroId: 'mapinguari',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(5, (s.hitsPerTurn ?? 1) + 1),
      atk: s.atk + Math.round(3 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'mapinguari_quake',
    name: 'Fúria da Boca Ventral',
    description: 'Golpes em área abrem fendas sísmicas de dano contínuo e +24 px de impacto.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(6 * evo.scaleMultiplier)} ATK, +${Math.round(24 * evo.scaleMultiplier)} px área e fendas sísmicas contínuas.`,
    rarity: 'rare',
    category: 'Ataque',
    cost: 10,
    icon: 'quake',
    heroId: 'mapinguari',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      atk: s.atk + Math.round(6 * evo.scaleMultiplier),
      splashRadius: s.splashRadius + Math.round(24 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'mapinguari_thorns',
    name: 'Pele de Jequitibá',
    description: 'Devolve 45% do dano sofrido aos atacantes e concede +4 Armadura e +15 Escudo.',
    getDescription: (_lvl, evo) =>
      `Devolve +${Math.round(45 * evo.scaleMultiplier)}% do dano sofrido, +${Math.round(4 * evo.scaleMultiplier)} Armadura e +${Math.round(15 * evo.scaleMultiplier)} Escudo.`,
    rarity: 'epic',
    category: 'Defesa',
    cost: 14,
    icon: 'thorns',
    heroId: 'mapinguari',
    isSignature: true,
    apply: (s, _lvl, evo) => {
      const shieldGain = Math.round(15 * evo.scaleMultiplier);
      return {
        ...s,
        thornsRatio: Math.min(1.5, Number((s.thornsRatio + 0.45 * evo.scaleMultiplier).toFixed(2))),
        armor: s.armor + Math.round(4 * evo.scaleMultiplier),
        waveShield: s.waveShield + shieldGain,
        shield: s.shield + shieldGain,
      };
    },
  },
  {
    id: 'mapinguari_earth',
    name: 'Urro da Terra Vermelha',
    description: 'Converte 35% do Escudo atual em ATK bônus e concede +30 Escudo por onda.',
    getDescription: (_lvl, evo) => {
      const shieldGain = Math.round(30 * evo.scaleMultiplier);
      return `Converte +${Math.round(35 * evo.scaleMultiplier)}% do Escudo em ATK e +${shieldGain} Escudo/onda.`;
    },
    rarity: 'legendary',
    category: 'Ataque',
    cost: 20,
    icon: 'crown',
    heroId: 'mapinguari',
    isSignature: true,
    apply: (s, _lvl, evo) => {
      const shieldGain = Math.round(30 * evo.scaleMultiplier);
      return {
        ...s,
        shieldToAtkRatio: Number((s.shieldToAtkRatio + 0.35 * evo.scaleMultiplier).toFixed(2)),
        waveShield: s.waveShield + shieldGain,
        shield: s.shield + shieldGain,
      };
    },
  },
  {
    id: 'curupira_emberstep',
    name: 'Vento de Brasa',
    description: '+6% Crítico, +12 dano/s em brasas no solo e +6% Supremo por abate.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(6 * evo.scaleMultiplier)}% Crítico, +${Math.round(12 * evo.scaleMultiplier)} dano/s em brasas no solo e +${Math.round(6 * evo.scaleMultiplier)}% Supremo por abate.`,
    rarity: 'common',
    category: 'Elemental',
    cost: 5,
    icon: 'stride',
    heroId: 'curupira',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      critChance: Math.min(0.92, s.critChance + 0.06 * evo.scaleMultiplier),
      fireTrailDps: s.fireTrailDps + Math.round(12 * evo.scaleMultiplier),
      bonusUltPerKill: s.bonusUltPerKill + Math.round(6 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'curupira_volley',
    name: 'Rajada dos Passos Trocados',
    description: '+1 Disparo de flechas por turno (acumulável, acelera o 4º Crítico) e +15% Dano Crítico.',
    getDescription: (_lvl, evo) =>
      `+1 Disparo de flechas por turno (acumulável, acelera o 4º Crítico) e +${Math.round(15 * evo.scaleMultiplier)}% Dano Crítico.`,
    rarity: 'rare',
    category: 'Crítico',
    cost: 8,
    icon: 'arrows',
    heroId: 'curupira',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(5, (s.hitsPerTurn ?? 1) + 1),
      critMult: Number((s.critMult + 0.15 * evo.scaleMultiplier).toFixed(2)),
    }),
  },
  {
    id: 'curupira_trail',
    name: 'Rastro de Fogo',
    description: 'Esquivas e disparos deixam brasas no chão causando 24 de dano/s.',
    getDescription: (_lvl, evo) =>
      `Esquivas e disparos deixam brasas no chão (+${Math.round(24 * evo.scaleMultiplier)} dano/s de fogo).`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 9,
    icon: 'flame',
    heroId: 'curupira',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      fireTrailDps: s.fireTrailDps + Math.round(24 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'curupira_deceive',
    name: 'Caminho Enganoso',
    description: 'Esquiva automática periódica com contra-ataque e +10% Chance Crítica.',
    getDescription: (_lvl, evo) =>
      `Ativa esquiva automática + contra-ataque e +${Math.round(10 * evo.scaleMultiplier)}% Chance Crítica.`,
    rarity: 'epic',
    category: 'Crítico',
    cost: 14,
    icon: 'whirlwind',
    heroId: 'curupira',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      autoEvadeCooldown:
        s.autoEvadeCooldown === 0 ? 4.5 : Math.max(2.2, Number((s.autoEvadeCooldown - 0.8).toFixed(2))),
      critChance: Math.min(0.92, s.critChance + 0.1 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'curupira_tucum',
    name: 'Flecha de Tucum',
    description: 'Acertos críticos atravessam até 2 alvos e concedem +35% Dano Crítico.',
    getDescription: (_lvl, evo) =>
      `Críticos perfuram até 2 alvos e concedem +${Math.round(35 * evo.scaleMultiplier)}% Dano Crítico.`,
    rarity: 'legendary',
    category: 'Crítico',
    cost: 20,
    icon: 'crosshair',
    heroId: 'curupira',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      critPierce: true,
      critMult: Number((s.critMult + 0.35 * evo.scaleMultiplier).toFixed(2)),
    }),
  },
  {
    id: 'cuca_miasma',
    name: 'Névoa do Igapó',
    description: '+22px de explosão alquímica, +15% lentidão venenosa e +6 Veneno/s.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(22 * evo.scaleMultiplier)}px de explosão alquímica, +15% lentidão venenosa e +${Math.round(6 * evo.scaleMultiplier)} Veneno/s.`,
    rarity: 'common',
    category: 'Cálice',
    cost: 5,
    icon: 'sparkles',
    heroId: 'cuca',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      splashRadius: s.splashRadius + Math.round(22 * evo.scaleMultiplier),
      poisonSlow: Math.min(0.65, Number((s.poisonSlow + 0.15).toFixed(2))),
      poisonDps: s.poisonDps + Math.round(6 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'cuca_double_brew',
    name: 'Arremesso do Caldeirão',
    description: '+1 Frasco Alquímico parabólico por turno (acumulável) e +5 Veneno/s.',
    getDescription: (_lvl, evo) =>
      `+1 Frasco Alquímico parabólico por turno (acumulável) e +${Math.round(5 * evo.scaleMultiplier)} Veneno/s.`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 8,
    icon: 'venom',
    heroId: 'cuca',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(5, (s.hitsPerTurn ?? 1) + 1),
      poisonDps: s.poisonDps + Math.round(5 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'cuca_ferment',
    name: 'Fermentação do Brejo',
    description: '+3 acúmulos máximos de Veneno e +25% de lentidão nos alvos envenenados.',
    getDescription: (_lvl, evo) =>
      `+${evo.isEvolved ? 4 : 3} acúmulos de Veneno, +25% lentidão e +${Math.round(4 * evo.scaleMultiplier)} Veneno/s.`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 9,
    icon: 'thorns',
    heroId: 'cuca',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      poisonMaxStacks: s.poisonMaxStacks + (evo.isEvolved ? 4 : 3),
      poisonSlow: Math.min(0.65, Number((s.poisonSlow + 0.25).toFixed(2))),
      poisonDps: s.poisonDps + Math.round(4 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'cuca_overflow',
    name: 'Caldeirão Transbordante',
    description: '+2 Esferas ao abater Elites/Chefes e +35 px de explosão alquímica.',
    getDescription: (_lvl, evo) =>
      `+2 Esferas em Elites/Chefes e +${Math.round(35 * evo.scaleMultiplier)} px de explosão em área.`,
    rarity: 'epic',
    category: 'Cálice',
    cost: 14,
    icon: 'chalice',
    heroId: 'cuca',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      splashRadius: s.splashRadius + Math.round(35 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'cuca_cururu',
    name: 'Fumaça de Sapo-Cururu',
    description: '+16 Veneno/s e cria nuvem ácida persistente onde os inimigos caírem.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(16 * evo.scaleMultiplier)} Veneno/s e libera nuvem ácida persistente nos abates.`,
    rarity: 'legendary',
    category: 'Elemental',
    cost: 20,
    icon: 'frog',
    heroId: 'cuca',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      poisonDps: s.poisonDps + Math.round(16 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'tupa_leap',
    name: 'Salto do Relâmpago',
    description: 'Avança +1 casa extra, +1 casa de alcance no machado bumerangue e +4 ATK.',
    getDescription: (_lvl, evo) =>
      `Avança +1 casa extra, +1 casa de alcance no machado bumerangue e +${Math.round(4 * evo.scaleMultiplier)} ATK.`,
    rarity: 'common',
    category: 'Ataque',
    cost: 5,
    icon: 'stride',
    heroId: 'tupa_guara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      moveTiles: Math.min(4, (s.moveTiles ?? 2) + 1),
      attackRangeTiles: Math.min(5, (s.attackRangeTiles ?? 2) + 1),
      atk: s.atk + Math.round(4 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'tupa_frenzy',
    name: 'Frenesi Trovejante',
    description: '+1 Arremesso de Machado por turno (acumulável, acelera Raio Celeste) e +3 ATK.',
    getDescription: (_lvl, evo) =>
      evo.isEvolved
        ? `+1 Arremesso de Machado/turno, +1 raio em cadeia e +${Math.round(3 * evo.scaleMultiplier)} ATK.`
        : `+1 Arremesso de Machado por turno (acumulável, acelera Raio Celeste) e +${Math.round(3 * evo.scaleMultiplier)} ATK.`,
    rarity: 'rare',
    category: 'Ataque',
    cost: 8,
    icon: 'axe',
    heroId: 'tupa_guara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(5, (s.hitsPerTurn ?? 1) + 1),
      chainLightning: s.chainLightning + (evo.isEvolved ? 1 : 0),
      atk: s.atk + Math.round(3 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'tupa_howl',
    name: 'Uivo da Trovoada',
    description: 'Raios em cadeia ganham +45% de chance crítica e atordoam brevemente.',
    getDescription: (_lvl, evo) =>
      `Raios ganham +${Math.round(45 * evo.scaleMultiplier)}% chance crítica e atordoam os alvos.`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 9,
    icon: 'bolt',
    heroId: 'tupa_guara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      chainCritChance: Math.min(0.95, Number((s.chainCritChance + 0.45 * evo.scaleMultiplier).toFixed(2))),
    }),
  },
  {
    id: 'tupa_blood',
    name: 'Sangue do Cerrado',
    description: 'Abaixo de 60% HP ganha +18% de Roubo de Vida em fúria e +20% ATK.',
    getDescription: (_lvl, evo) =>
      `Abaixo de 60% HP ganha +${Math.round(18 * evo.scaleMultiplier)}% Roubo de Vida e +20% ATK.`,
    rarity: 'epic',
    category: 'Defesa',
    cost: 14,
    icon: 'blood',
    heroId: 'tupa_guara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      furyLifesteal: Math.min(0.6, Number((s.furyLifesteal + 0.18 * evo.scaleMultiplier).toFixed(2))),
      atk: Math.round(s.atk * 1.2),
    }),
  },
  {
    id: 'tupa_claws',
    name: 'Garras de Raio',
    description: '+1 raio em cadeia e a cada 5 ataques invoca um relâmpago celeste maciço.',
    getDescription: (_lvl, evo) =>
      `+${evo.tier >= 3 ? 2 : 1} raio em cadeia, +${Math.round(10 * evo.scaleMultiplier)} ATK e relâmpago celeste a cada 5 ataques.`,
    rarity: 'legendary',
    category: 'Ataque',
    cost: 20,
    icon: 'claw',
    heroId: 'tupa_guara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      chainLightning: s.chainLightning + (evo.tier >= 3 ? 2 : 1),
      atk: s.atk + Math.round(10 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'iara_undertow',
    name: 'Fluxo das Profundezas',
    description: "Cortes d'água ganham +18px de onda em área, +6 Veneno/s e +8% Crítico.",
    getDescription: (_lvl, evo) =>
      `Cortes d'água ganham +${Math.round(18 * evo.scaleMultiplier)}px de onda em área, +${Math.round(6 * evo.scaleMultiplier)} Veneno/s e +${Math.round(8 * evo.scaleMultiplier)}% Crítico.`,
    rarity: 'common',
    category: 'Elemental',
    cost: 5,
    icon: 'water',
    heroId: 'iara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      critChance: Math.min(0.92, s.critChance + 0.08 * evo.scaleMultiplier),
      poisonDps: s.poisonDps + Math.round(6 * evo.scaleMultiplier),
      splashRadius: s.splashRadius + Math.round(18 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'iara_current',
    name: 'Corte da Correnteza',
    description: "+1 Corte d'Água à distância por turno (acumulável) e +4 ATK.",
    getDescription: (_lvl, evo) =>
      `+1 Corte d'Água à distância por turno (acumulável) e +${Math.round(4 * evo.scaleMultiplier)} ATK.`,
    rarity: 'rare',
    category: 'Ataque',
    cost: 8,
    icon: 'sword',
    heroId: 'iara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(5, (s.hitsPerTurn ?? 1) + 1),
      atk: s.atk + Math.round(4 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'iara_abyss',
    name: 'Limiar do Abismo',
    description: 'Eleva a execução para 26% HP inclusive contra Elites não-chefes e +10% Crítico.',
    getDescription: (_lvl, evo) =>
      `Executa até ${Math.round(Math.min(0.4, 0.26 + (evo.isEvolved ? 0.03 * (evo.tier - 1) : 0)) * 100)}% HP (inclui Elites) e +10% Crítico.`,
    rarity: 'rare',
    category: 'Crítico',
    cost: 9,
    icon: 'crosshair',
    heroId: 'iara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      executeThreshold: Math.max(
        s.executeThreshold,
        Number(Math.min(0.4, 0.26 + (evo.isEvolved ? 0.03 * (evo.tier - 1) : 0)).toFixed(2))
      ),
      critChance: Math.min(0.92, s.critChance + 0.1),
    }),
  },
  {
    id: 'iara_mirror',
    name: 'Espelho das Águas Negras',
    description:
      'Execuções restauram +12% do HP Máximo (+10% Supremo) e abates concedem +6% de carga suprema.',
    getDescription: (_lvl, evo) =>
      `Execuções curam +${Math.round(12 * evo.scaleMultiplier)}% HP Máx. (+10% Supremo) e abates dão +${Math.round(6 * evo.scaleMultiplier)}% Supremo.`,
    rarity: 'epic',
    category: 'Defesa',
    cost: 14,
    icon: 'charm',
    heroId: 'iara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      executeHealPct: Math.min(0.4, Number((s.executeHealPct + 0.12 * evo.scaleMultiplier).toFixed(2))),
      bonusUltPerKill: s.bonusUltPerKill + Math.round(6 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'iara_tide',
    name: 'Maré Cortante',
    description: 'Cada acerto aplica Marca Abissal (+18% de dano por marca, até 5) e +1 projétil.',
    getDescription: (_lvl, evo) =>
      `Marcas Abissais (+${Math.round(18 * evo.scaleMultiplier)}% dano por marca, até 5) e +1 projétil por ataque.`,
    rarity: 'legendary',
    category: 'Ataque',
    cost: 21,
    icon: 'sparkles',
    heroId: 'iara',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      abyssMarkBonus: Number((s.abyssMarkBonus + 0.18 * evo.scaleMultiplier).toFixed(2)),
      multiStrike: Math.min(6, s.multiStrike + 1),
    }),
  },
  // --- Saci-Pererê (5 cartas assinatura) ---
  {
    id: 'saci_salto',
    name: 'Salto do Redemoinho',
    description: '+1 Casa de movimento por turno e +12% Crítico nos saltos da ventania.',
    getDescription: (_lvl, evo) =>
      `+${evo.tier >= 3 ? 2 : 1} Casa(s) de movimento e +${Math.round(12 * evo.scaleMultiplier)}% Crítico.`,
    rarity: 'common',
    category: 'Ataque',
    cost: 6,
    icon: 'stride',
    heroId: 'saci_perere',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      moveTiles: Math.min(5, (s.moveTiles ?? 2) + (evo.tier >= 3 ? 2 : 1)),
      critChance: Math.min(0.92, s.critChance + 0.12 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'saci_cachimbo_brasa',
    name: 'Cachimbo em Brasa',
    description: '+7 ATK, +15% Dano Crítico e faíscas do cachimbo queimam inimigos.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(7 * evo.scaleMultiplier)} ATK, +${Math.round(15 * evo.scaleMultiplier)}% Dano Crítico e +${Math.round(6 * evo.scaleMultiplier)} Queimadura/s.`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 9,
    icon: 'flame',
    heroId: 'saci_perere',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      atk: s.atk + Math.round(7 * evo.scaleMultiplier),
      critMult: Number((s.critMult + 0.15 * evo.scaleMultiplier).toFixed(2)),
      fireTrailDps: s.fireTrailDps + Math.round(6 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'saci_gorro_sorte',
    name: 'Gorro da Boa Fortuna',
    description: '+35% Ouro nas recompensas, +1 Esfera por abate e +1 Portal no Cálice.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(35 * evo.scaleMultiplier)}% Ouro, +${evo.tier >= 3 ? 2 : 1} Esfera(s)/abate e +1 valor em Portais.`,
    rarity: 'rare',
    category: 'Cálice',
    cost: 10,
    icon: 'coins',
    heroId: 'saci_perere',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      goldBonusMult: Number((s.goldBonusMult + 0.35 * evo.scaleMultiplier).toFixed(2)),
      bonusBallsPerKill: s.bonusBallsPerKill + (evo.tier >= 3 ? 2 : 1),
      gateBonusValue: s.gateBonusValue + 1,
    }),
  },
  {
    id: 'saci_vento_duplo',
    name: 'Rajada Cruzada',
    description: '+1 Golpe sequencial por turno e +1 casa de alcance para as espirais.',
    getDescription: (_lvl, evo) =>
      `+1 Golpe/Turno, +${evo.tier >= 2 ? 2 : 1} casa(s) de alcance e +${Math.round(4 * evo.scaleMultiplier)} ATK.`,
    rarity: 'epic',
    category: 'Ataque',
    cost: 14,
    icon: 'whirlwind',
    heroId: 'saci_perere',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(5, (s.hitsPerTurn ?? 1) + 1),
      attackRangeTiles: Math.min(6, (s.attackRangeTiles ?? 3) + (evo.tier >= 2 ? 2 : 1)),
      atk: s.atk + Math.round(4 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'saci_furacao_eterno',
    name: 'Olho do Furacão',
    description: '+1 Raio em cadeia, +1 projétil por ataque e +10% carga suprema por abate.',
    getDescription: (_lvl, evo) =>
      `+1 Raio em cadeia, +1 projétil/ataque e +${Math.round(10 * evo.scaleMultiplier)}% Supremo/abate.`,
    rarity: 'legendary',
    category: 'Cálice',
    cost: 20,
    icon: 'axe',
    heroId: 'saci_perere',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      chainLightning: s.chainLightning + 1,
      multiStrike: Math.min(6, s.multiStrike + 1),
      bonusUltPerKill: s.bonusUltPerKill + Math.round(10 * evo.scaleMultiplier),
    }),
  },
  // --- Lobisomem (5 cartas assinatura) ---
  {
    id: 'lobisomem_passo_feroz',
    name: 'Salto da Matilha',
    description: '+1 Casa de movimento por turno e +18 Escudo inicial por onda.',
    getDescription: (_lvl, evo) =>
      `+${evo.tier >= 3 ? 2 : 1} Casa(s) de movimento e +${Math.round(18 * evo.scaleMultiplier)} Escudo/onda.`,
    rarity: 'common',
    category: 'Ataque',
    cost: 6,
    icon: 'stride',
    heroId: 'lobisomem',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      moveTiles: Math.min(5, (s.moveTiles ?? 2) + (evo.tier >= 3 ? 2 : 1)),
      waveShield: s.waveShield + Math.round(18 * evo.scaleMultiplier),
      shield: s.shield + Math.round(18 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'lobisomem_presas_sangue',
    name: 'Presas Rubras',
    description: '+9 ATK e +8% Roubo de Vida permanente em todas as garras.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(9 * evo.scaleMultiplier)} ATK e +${Math.round(8 * evo.scaleMultiplier)}% Roubo de Vida.`,
    rarity: 'rare',
    category: 'Crítico',
    cost: 9,
    icon: 'blood',
    heroId: 'lobisomem',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      atk: s.atk + Math.round(9 * evo.scaleMultiplier),
      lifesteal: Math.min(0.45, Number((s.lifesteal + 0.08 * evo.scaleMultiplier).toFixed(2))),
    }),
  },
  {
    id: 'lobisomem_garras_duplas',
    name: 'Frenesi das Sete Noites',
    description: '+1 Golpe adicional por turno e +8% Crítico.',
    getDescription: (_lvl, evo) =>
      `+1 Golpe/Turno, +${Math.round(8 * evo.scaleMultiplier)}% Crítico e +${Math.round(4 * evo.scaleMultiplier)} ATK.`,
    rarity: 'epic',
    category: 'Ataque',
    cost: 14,
    icon: 'claw',
    heroId: 'lobisomem',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(6, (s.hitsPerTurn ?? 2) + 1),
      critChance: Math.min(0.92, s.critChance + 0.08 * evo.scaleMultiplier),
      atk: s.atk + Math.round(4 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'lobisomem_pele_lunar',
    name: 'Couro da Lua Nova',
    description: '+42 HP Máximo, +4 Armadura e +25% reflexão em espinhos.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(42 * evo.scaleMultiplier)} HP Máx., +${Math.round(4 * evo.scaleMultiplier)} ARM e +25% espinhos.`,
    rarity: 'rare',
    category: 'Defesa',
    cost: 10,
    icon: 'armor',
    heroId: 'lobisomem',
    isSignature: true,
    apply: (s, _lvl, evo) => {
      const hpAdd = Math.round(42 * evo.scaleMultiplier);
      return {
        ...s,
        maxHp: s.maxHp + hpAdd,
        hp: s.hp + hpAdd,
        armor: s.armor + Math.round(4 * evo.scaleMultiplier),
        thornsRatio: Number((s.thornsRatio + 0.25).toFixed(2)),
      };
    },
  },
  {
    id: 'lobisomem_lua_sangrenta',
    name: 'Eclipse Carmesim',
    description: '+35% Dano Crítico, +12% Roubo de Vida em fúria (<60% HP) e +1 projétil.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(35 * evo.scaleMultiplier)}% Dano Crítico, +${Math.round(12 * evo.scaleMultiplier)}% Dreno em fúria e +1 garra.`,
    rarity: 'legendary',
    category: 'Crítico',
    cost: 21,
    icon: 'crosshair',
    heroId: 'lobisomem',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      critMult: Number((s.critMult + 0.35 * evo.scaleMultiplier).toFixed(2)),
      furyLifesteal: Number((s.furyLifesteal + 0.12 * evo.scaleMultiplier).toFixed(2)),
      multiStrike: Math.min(6, s.multiStrike + 1),
    }),
  },
  // --- Mula-sem-Cabeça (5 cartas assinatura) ---
  {
    id: 'mula_ferradura_brasa',
    name: 'Ferradura em Brasa',
    description: '+7 ATK e +8 DPS na trilha de fogo dos seus golpes.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(7 * evo.scaleMultiplier)} ATK e +${Math.round(8 * evo.scaleMultiplier)}/s em Brasas.`,
    rarity: 'common',
    category: 'Ataque',
    cost: 6,
    icon: 'hoof',
    heroId: 'mula_sem_cabeca',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      atk: s.atk + Math.round(7 * evo.scaleMultiplier),
      fireTrailDps: s.fireTrailDps + Math.round(8 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'mula_crina_fogo',
    name: 'Crina de Fogo-Fátuo',
    description: '+1 Casa de movimento, +20px Área ígnea e +6 DPS de Brasas.',
    getDescription: (_lvl, evo) =>
      `+${evo.tier >= 3 ? 2 : 1} Casa(s) de movimento, +${Math.round(20 * evo.scaleMultiplier)}px Área e +${Math.round(6 * evo.scaleMultiplier)}/s Brasas.`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 9,
    icon: 'flame',
    heroId: 'mula_sem_cabeca',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      moveTiles: Math.min(5, (s.moveTiles ?? 2) + (evo.tier >= 3 ? 2 : 1)),
      splashRadius: s.splashRadius + Math.round(20 * evo.scaleMultiplier),
      fireTrailDps: s.fireTrailDps + Math.round(6 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'mula_coice_duplo',
    name: 'Coice da Meia-Noite',
    description: '+1 Golpe adicional por turno e +5 ATK.',
    getDescription: (_lvl, evo) =>
      `+1 Golpe/Turno e +${Math.round(5 * evo.scaleMultiplier)} ATK.`,
    rarity: 'epic',
    category: 'Ataque',
    cost: 14,
    icon: 'quake',
    heroId: 'mula_sem_cabeca',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(6, (s.hitsPerTurn ?? 1) + 1),
      atk: s.atk + Math.round(5 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'mula_casco_ferro',
    name: 'Arreios de Ferro Negro',
    description: '+24 Escudo inicial por onda e +3 Armadura fixa.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(24 * evo.scaleMultiplier)} Escudo/onda e +${Math.round(3 * evo.scaleMultiplier)} ARM.`,
    rarity: 'rare',
    category: 'Defesa',
    cost: 10,
    icon: 'shield',
    heroId: 'mula_sem_cabeca',
    isSignature: true,
    apply: (s, _lvl, evo) => {
      const sh = Math.round(24 * evo.scaleMultiplier);
      return {
        ...s,
        waveShield: s.waveShield + sh,
        shield: s.shield + sh,
        armor: s.armor + Math.round(3 * evo.scaleMultiplier),
      };
    },
  },
  {
    id: 'mula_galope_infernal',
    name: 'Galope Infernal',
    description: '+16 ATK, +12% Crítico, +14/s Brasas e +1 projétil flamejante.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(16 * evo.scaleMultiplier)} ATK, +${Math.round(12 * evo.scaleMultiplier)}% CRIT, +${Math.round(14 * evo.scaleMultiplier)}/s Brasas e +1 projétil.`,
    rarity: 'legendary',
    category: 'Elemental',
    cost: 21,
    icon: 'crown',
    heroId: 'mula_sem_cabeca',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      atk: s.atk + Math.round(16 * evo.scaleMultiplier),
      critChance: Math.min(0.92, s.critChance + 0.12 * evo.scaleMultiplier),
      fireTrailDps: s.fireTrailDps + Math.round(14 * evo.scaleMultiplier),
      multiStrike: Math.min(6, s.multiStrike + 1),
    }),
  },
  // --- Boto-Cor-de-Rosa (5 cartas assinatura) ---
  {
    id: 'boto_canto_festa',
    name: 'Canto da Cheia',
    description: '+10% Chance Crítica e +18% Dano Crítico.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(10 * evo.scaleMultiplier)}% CRIT e +${Math.round(18 * evo.scaleMultiplier)}% Dano Crítico.`,
    rarity: 'common',
    category: 'Crítico',
    cost: 6,
    icon: 'charm',
    heroId: 'boto_cor_de_rosa',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      critChance: Math.min(0.92, s.critChance + 0.1 * evo.scaleMultiplier),
      critMult: Number((s.critMult + 0.18 * evo.scaleMultiplier).toFixed(2)),
    }),
  },
  {
    id: 'boto_salto_rio',
    name: 'Salto das Águas',
    description: '+1 Alcance, +1 Esfera por abate e +15% Ouro.',
    getDescription: (_lvl, evo) =>
      `+1 Alcance, +${evo.tier >= 3 ? 2 : 1} Esfera(s)/abate e +${Math.round(15 * evo.scaleMultiplier)}% Ouro.`,
    rarity: 'rare',
    category: 'Cálice',
    cost: 9,
    icon: 'water',
    heroId: 'boto_cor_de_rosa',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      attackRangeTiles: Math.min(6, (s.attackRangeTiles ?? 4) + 1),
      bonusBallsPerKill: s.bonusBallsPerKill + (evo.tier >= 3 ? 2 : 1),
      goldBonusMult: Number((s.goldBonusMult + 0.15 * evo.scaleMultiplier).toFixed(2)),
    }),
  },
  {
    id: 'boto_danca_dupla',
    name: 'Valsa das Águas',
    description: '+1 Golpe adicional por turno e +8% Crítico.',
    getDescription: (_lvl, evo) =>
      `+1 Golpe/Turno e +${Math.round(8 * evo.scaleMultiplier)}% CRIT.`,
    rarity: 'epic',
    category: 'Crítico',
    cost: 14,
    icon: 'stride',
    heroId: 'boto_cor_de_rosa',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(6, (s.hitsPerTurn ?? 1) + 1),
      critChance: Math.min(0.92, s.critChance + 0.08 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'boto_veu_lua',
    name: 'Véu do Luar do Rio',
    description: '+35 HP Máximo e +22 Escudo inicial por onda.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(35 * evo.scaleMultiplier)} HP Máx. e +${Math.round(22 * evo.scaleMultiplier)} Escudo/onda.`,
    rarity: 'rare',
    category: 'Defesa',
    cost: 10,
    icon: 'shield',
    heroId: 'boto_cor_de_rosa',
    isSignature: true,
    apply: (s, _lvl, evo) => {
      const hpAdd = Math.round(35 * evo.scaleMultiplier);
      const shAdd = Math.round(22 * evo.scaleMultiplier);
      return {
        ...s,
        maxHp: s.maxHp + hpAdd,
        hp: s.hp + hpAdd,
        waveShield: s.waveShield + shAdd,
        shield: s.shield + shAdd,
      };
    },
  },
  {
    id: 'boto_chapeu_encantado',
    name: 'Chapéu de Seda Lunar',
    description: '+15% Crítico, +30% Dano Crítico, +1 Bônus de Portal e +10% Supremo/abate.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(15 * evo.scaleMultiplier)}% CRIT, +${Math.round(30 * evo.scaleMultiplier)}% Dano Crítico, +1 Portal e +10% Ult/abate.`,
    rarity: 'legendary',
    category: 'Cálice',
    cost: 21,
    icon: 'crown',
    heroId: 'boto_cor_de_rosa',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      critChance: Math.min(0.92, s.critChance + 0.15 * evo.scaleMultiplier),
      critMult: Number((s.critMult + 0.3 * evo.scaleMultiplier).toFixed(2)),
      gateBonusValue: s.gateBonusValue + 1,
      bonusUltPerKill: s.bonusUltPerKill + 10,
    }),
  },
  // --- Vitória-Régia (5 cartas assinatura) ---
  {
    id: 'vitoria_espinho_toxico',
    name: 'Espinho da Lagoa',
    description: '+9 DPS de Veneno e +15% reflexão em espinhos.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(9 * evo.scaleMultiplier)}/s Veneno e +${Math.round(15 * evo.scaleMultiplier)}% espinhos.`,
    rarity: 'common',
    category: 'Elemental',
    cost: 6,
    icon: 'thorns',
    heroId: 'vitoria_regia',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      poisonDps: s.poisonDps + Math.round(9 * evo.scaleMultiplier),
      thornsRatio: Number((s.thornsRatio + 0.15 * evo.scaleMultiplier).toFixed(2)),
    }),
  },
  {
    id: 'vitoria_raiz_profunda',
    name: 'Raiz de Igapó',
    description: '+45 HP Máximo, +24 Escudo inicial por onda e +3 Armadura.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(45 * evo.scaleMultiplier)} HP Máx., +${Math.round(24 * evo.scaleMultiplier)} Escudo/onda e +${Math.round(3 * evo.scaleMultiplier)} ARM.`,
    rarity: 'rare',
    category: 'Defesa',
    cost: 9,
    icon: 'heart',
    heroId: 'vitoria_regia',
    isSignature: true,
    apply: (s, _lvl, evo) => {
      const hpAdd = Math.round(45 * evo.scaleMultiplier);
      const shAdd = Math.round(24 * evo.scaleMultiplier);
      return {
        ...s,
        maxHp: s.maxHp + hpAdd,
        hp: s.hp + hpAdd,
        waveShield: s.waveShield + shAdd,
        shield: s.shield + shAdd,
        armor: s.armor + Math.round(3 * evo.scaleMultiplier),
      };
    },
  },
  {
    id: 'vitoria_cipo_duplo',
    name: 'Cipó Gêmeo',
    description: '+1 Golpe adicional por turno, +1 carga de Veneno e +6/s Veneno.',
    getDescription: (_lvl, evo) =>
      `+1 Golpe/Turno, +1 carga Veneno e +${Math.round(6 * evo.scaleMultiplier)}/s Veneno.`,
    rarity: 'epic',
    category: 'Elemental',
    cost: 14,
    icon: 'venom',
    heroId: 'vitoria_regia',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      hitsPerTurn: Math.min(6, (s.hitsPerTurn ?? 1) + 1),
      poisonMaxStacks: Math.min(6, (s.poisonMaxStacks ?? 1) + 1),
      poisonDps: s.poisonDps + Math.round(6 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'vitoria_nevoa_pantano',
    name: 'Névoa de Esporos',
    description: '+20% lentidão venenosa, +24px Área e +8/s Veneno.',
    getDescription: (_lvl, evo) =>
      `+20% lentidão, +${Math.round(24 * evo.scaleMultiplier)}px Área e +${Math.round(8 * evo.scaleMultiplier)}/s Veneno.`,
    rarity: 'rare',
    category: 'Elemental',
    cost: 10,
    icon: 'sparkles',
    heroId: 'vitoria_regia',
    isSignature: true,
    apply: (s, _lvl, evo) => ({
      ...s,
      poisonSlow: Math.min(0.55, Number((s.poisonSlow + 0.2).toFixed(2))),
      splashRadius: s.splashRadius + Math.round(24 * evo.scaleMultiplier),
      poisonDps: s.poisonDps + Math.round(8 * evo.scaleMultiplier),
    }),
  },
  {
    id: 'vitoria_flor_carnivora',
    name: 'Flor Carnívora',
    description: '+14 ATK, +14/s Veneno, +25% espinhos e +40 HP Máximo.',
    getDescription: (_lvl, evo) =>
      `+${Math.round(14 * evo.scaleMultiplier)} ATK, +${Math.round(14 * evo.scaleMultiplier)}/s Veneno, +25% espinhos e +${Math.round(40 * evo.scaleMultiplier)} HP Máx.`,
    rarity: 'legendary',
    category: 'Defesa',
    cost: 21,
    icon: 'crown',
    heroId: 'vitoria_regia',
    isSignature: true,
    apply: (s, _lvl, evo) => {
      const hpAdd = Math.round(40 * evo.scaleMultiplier);
      return {
        ...s,
        atk: s.atk + Math.round(14 * evo.scaleMultiplier),
        poisonDps: s.poisonDps + Math.round(14 * evo.scaleMultiplier),
        thornsRatio: Number((s.thornsRatio + 0.25).toFixed(2)),
        maxHp: s.maxHp + hpAdd,
        hp: s.hp + hpAdd,
      };
    },
  },
];

export const UPGRADE_CARDS: UpgradeCard[] = [...BASE_UPGRADE_CARDS, ...HERO_SIGNATURE_CARDS];

export const FUSION_RECIPES: FusionRecipeDef[] = [
  {
    id: 'supreme_mapinguari',
    name: 'Tacape Sísmico de Ita',
    kind: 'supreme',
    heroId: 'mapinguari',
    ingredients: ['mapinguari_quake', 'iron_plates'],
    summary: 'Arma Suprema de Mapinguari',
    combatEffect: 'Ondas sísmicas gigantes (4 perfurações, atordoam 0,45s) e +20% do Escudo como dano.',
    icon: 'quake',
    accentColor: '#f59e0b',
  },
  {
    id: 'supreme_curupira',
    name: 'Arco Solar do Anhangá',
    kind: 'supreme',
    heroId: 'curupira',
    ingredients: ['curupira_tucum', 'ember_nova'],
    summary: 'Arma Suprema de Curupira',
    combatEffect: 'Flechas críticas explodem em anéis solares (72px, +45% ATK) e perfuram mais alvos.',
    icon: 'arrows',
    accentColor: '#fb923c',
  },
  {
    id: 'supreme_cuca',
    name: 'Caldeirão da Peste Ancestral',
    kind: 'supreme',
    heroId: 'cuca',
    ingredients: ['cuca_ferment', 'venom_flask'],
    summary: 'Arma Suprema de Cuca',
    combatEffect: 'Bombas alquímicas dividem-se no impacto em 2 mini-bombas ácidas (48% ATK cada).',
    icon: 'venom',
    accentColor: '#a3e635',
  },
  {
    id: 'supreme_tupa_guara',
    name: 'Machado Tempestuoso de Tupã',
    kind: 'supreme',
    heroId: 'tupa_guara',
    ingredients: ['tupa_claws', 'storm_conduit'],
    summary: 'Arma Suprema de Tupã-Guará',
    combatEffect: 'Bumerangue duplo em voo que dispara raios em inimigos próximos (35% ATK).',
    icon: 'axe',
    accentColor: '#22d3ee',
  },
  {
    id: 'supreme_iara',
    name: 'Tridente das Águas Negras',
    kind: 'supreme',
    heroId: 'iara',
    ingredients: ['iara_tide', 'executioner_mark'],
    summary: 'Arma Suprema de Iara',
    combatEffect: '+6% limiar de execução; críticos/execuções disparam fragmento teleguiado extra (60% ATK).',
    icon: 'water',
    accentColor: '#2dd4bf',
  },
  {
    id: 'supreme_saci_perere',
    name: 'Gorro do Ciclone Ancestral',
    kind: 'supreme',
    heroId: 'saci_perere',
    ingredients: ['saci_salto', 'saci_furacao_eterno'],
    summary: 'Arma Suprema de Saci-Pererê',
    combatEffect: 'Espirais perfuram 3 alvos com empurrão forte e abates críticos rendem +2 Esferas.',
    icon: 'whirlwind',
    accentColor: '#facc15',
  },
  {
    id: 'supreme_lobisomem',
    name: 'Presas da Lua de Sangue',
    kind: 'supreme',
    heroId: 'lobisomem',
    ingredients: ['lobisomem_presas_sangue', 'lobisomem_lua_sangrenta'],
    summary: 'Arma Suprema de Lobisomem',
    combatEffect: 'Garras duplas causam +35% dano em inimigos abaixo de 50% HP e área ampliada.',
    icon: 'claw',
    accentColor: '#fb7185',
  },
  {
    id: 'supreme_mula_sem_cabeca',
    name: 'Rédeas do Inferno Ancestral',
    kind: 'supreme',
    heroId: 'mula_sem_cabeca',
    ingredients: ['mula_ferradura_brasa', 'mula_galope_infernal'],
    summary: 'Arma Suprema de Mula-sem-Cabeça',
    combatEffect: 'Cone ígneo ampliado (+38px área), deixa brasas mais duradouras e perfura mais alvos.',
    icon: 'hoof',
    accentColor: '#fb923c',
  },
  {
    id: 'supreme_boto_cor_de_rosa',
    name: 'Chapéu de Pérola Abissal',
    kind: 'supreme',
    heroId: 'boto_cor_de_rosa',
    ingredients: ['boto_canto_festa', 'boto_chapeu_encantado'],
    summary: 'Arma Suprema de Boto-Cor-de-Rosa',
    combatEffect: 'Ondas encantadas ganham +1 perfuração e +25% dano crítico em alvos enfeitiçados.',
    icon: 'charm',
    accentColor: '#f472b6',
  },
  {
    id: 'supreme_vitoria_regia',
    name: 'Coroa do Igapó Carnívoro',
    kind: 'supreme',
    heroId: 'vitoria_regia',
    ingredients: ['vitoria_espinho_toxico', 'vitoria_flor_carnivora'],
    summary: 'Arma Suprema de Vitória-Régia',
    combatEffect: 'Chicotes espinhosos aplicam 2 cargas de veneno por acerto e +25% dano em área.',
    icon: 'thorns',
    accentColor: '#4ade80',
  },
  {
    id: 'fusion_brasa_venenosa',
    name: 'Brasa Venenosa',
    kind: 'universal',
    ingredients: ['venom_flask', 'ember_nova'],
    summary: 'Fusão Ancestral Universal',
    combatEffect: 'Veneno causa ×1,6 dano/s e inimigos envenenados explodem em fogo tóxico ao morrer.',
    icon: 'flame',
    accentColor: '#84cc16',
  },
  {
    id: 'fusion_rajada_tempestade',
    name: 'Rajada da Tempestade',
    kind: 'universal',
    ingredients: ['twin_volley', 'storm_conduit'],
    summary: 'Fusão Ancestral Universal',
    combatEffect: 'A cada ataque, um raio celeste adicional atinge um inimigo visível (65% ATK).',
    icon: 'bolt',
    accentColor: '#38bdf8',
  },
  {
    id: 'fusion_muralha_ita',
    name: 'Muralha de Ita',
    kind: 'universal',
    ingredients: ['aegis_ward', 'iron_plates'],
    summary: 'Fusão Ancestral Universal',
    combatEffect: '+20 Escudo/onda; ao absorver golpe com Escudo, emite onda de choque (135px, 90% ATK).',
    icon: 'shield',
    accentColor: '#60a5fa',
  },
  {
    id: 'fusion_danca_onca',
    name: 'Dança da Onça',
    kind: 'universal',
    ingredients: ['rapid_tempo', 'shadow_edge'],
    summary: 'Fusão Ancestral Universal',
    combatEffect: '+6% cadência imediata e cada crítico reduz o tempo de recarga da esquiva em 0,35s.',
    icon: 'stride',
    accentColor: '#fb7185',
  },
  {
    id: 'fusion_sangue_vivo',
    name: 'Pacto do Sangue Vivo',
    kind: 'universal',
    ingredients: ['crimson_fang', 'titan_heart'],
    summary: 'Fusão Ancestral Universal',
    combatEffect: '75% da cura excedente (Roubo de Vida/Execução) converte-se em Escudo espiritual.',
    icon: 'blood',
    accentColor: '#f43f5e',
  },
  {
    id: 'fusion_calice_fartura',
    name: 'Cálice da Fartura',
    kind: 'universal',
    ingredients: ['ball_magnet', 'prism_gate'],
    summary: 'Fusão Ancestral Universal',
    combatEffect: '+1 Esfera/abate, +2 Esferas ao vencer onda e +12% ATK efetivo.',
    icon: 'chalice',
    accentColor: '#fde047',
  },
];

export function getHeroSignatureCards(heroId: HeroId): UpgradeCard[] {
  return HERO_SIGNATURE_CARDS.filter((c) => c.heroId === heroId);
}

export function getCardDynamicCost(card: UpgradeCard, currentStacks: number): number {
  return card.cost + Math.max(0, currentStacks) * 2;
}

export function getFusionRecipeById(id: FusionId): FusionRecipeDef | undefined {
  return FUSION_RECIPES.find((r) => r.id === id);
}

export function getCardNameById(cardId: string): string {
  return UPGRADE_CARDS.find((c) => c.id === cardId)?.name ?? cardId;
}

export function getFusionRecipeCategories(recipe: FusionRecipeDef): CardCategory[] {
  const cats = new Set<CardCategory>();
  for (const ingId of recipe.ingredients) {
    const card = UPGRADE_CARDS.find((c) => c.id === ingId);
    if (card) cats.add(card.category);
  }
  return Array.from(cats);
}

export function getCardEvolutionState(currentStacks: number): CardEvolutionState {
  const nextLevel = currentStacks + 1;
  if (nextLevel >= 3) {
    return {
      tier: 3,
      nextLevel,
      tierLabel: 'Ancestral',
      scaleMultiplier: 1.5,
      isEvolved: true,
    };
  }
  if (nextLevel === 2) {
    return {
      tier: 2,
      nextLevel,
      tierLabel: 'Desperta',
      scaleMultiplier: 1.25,
      isEvolved: true,
    };
  }
  return {
    tier: 1,
    nextLevel: 1,
    tierLabel: 'Base',
    scaleMultiplier: 1.0,
    isEvolved: false,
  };
}

export function getCategoryCounts(
  acquiredSkills: Record<string, number>
): Record<CardCategory, number> {
  const counts: Record<CardCategory, number> = {
    Ataque: 0,
    Defesa: 0,
    Crítico: 0,
    Elemental: 0,
    Cálice: 0,
  };

  for (const [cardId, stacks] of Object.entries(acquiredSkills)) {
    const card = UPGRADE_CARDS.find((c) => c.id === cardId);
    if (card) {
      counts[card.category] += stacks;
    }
  }
  return counts;
}

export function getActiveSynergies(acquiredSkills: Record<string, number>): CardCategory[] {
  const counts = getCategoryCounts(acquiredSkills);
  return SYNERGIES.filter((syn) => counts[syn.category] >= syn.threshold).map(
    (syn) => syn.category
  );
}
