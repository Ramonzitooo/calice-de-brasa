import type { EquipmentSlots, RunHeroStats, RunRelicDef, RunRelicId } from '../game/types';

export const CHEST_ART_URL = './art/items/chest-marajoara.png';
export const EVENT_ART_URL = './art/items/event-encruzilhada.png';

export const RELIC_ART: Record<keyof EquipmentSlots, string> = {
  weapon: './art/items/relic-tacape.png',
  armor: './art/items/relic-couro-tapir.png',
  ring: './art/items/relic-muiraquita.png',
  chalice: './art/calice-marajoara.png',
};

export const RELIC_CARD_ART: Record<keyof EquipmentSlots, string> = {
  weapon: './art/relics/relic-weapon-card.png',
  armor: './art/relics/relic-armor-card.png',
  ring: './art/relics/relic-amulet-card.png',
  chalice: './art/relics/relic-goblet-card.png',
};

export interface EquipmentDef {
  slot: keyof EquipmentSlots;
  name: string;
  statLabel: string;
  baseCost: number;
  stepCost: number;
  bonusPerLevel: (level: number) => string;
}

export const EQUIPMENT_TIERS = [
  'Bronze',
  'Ferro',
  'Prata',
  'Ouro',
  'Obsidiana',
  'Celestial',
] as const;

export function getEquipmentTierName(level: number): string {
  const idx = Math.min(EQUIPMENT_TIERS.length - 1, Math.floor(level / 3));
  return EQUIPMENT_TIERS[idx];
}

export const EQUIPMENT_DEFS: EquipmentDef[] = [
  {
    slot: 'weapon',
    name: 'Tacape Ancestral',
    statLabel: '+4 Ataque base / nível',
    baseCost: 25,
    stepCost: 22,
    bonusPerLevel: (lvl) => `+${lvl * 4} ATK`,
  },
  {
    slot: 'armor',
    name: 'Couro de Tapir',
    statLabel: '+24 HP e +1 Armadura / nível',
    baseCost: 25,
    stepCost: 22,
    bonusPerLevel: (lvl) => `+${lvl * 24} HP • +${lvl} ARM`,
  },
  {
    slot: 'ring',
    name: 'Muiraquitã de Jade',
    statLabel: '+2% Crítico e +12% Ouro / nível',
    baseCost: 30,
    stepCost: 26,
    bonusPerLevel: (lvl) => `+${lvl * 2}% CRIT • +${lvl * 12}% Ouro`,
  },
  {
    slot: 'chalice',
    name: 'Cálice de Barro Marajoara',
    statLabel: '+2 Esferas iniciais e +1 Portal a cada 4 níveis',
    baseCost: 35,
    stepCost: 30,
    bonusPerLevel: (lvl) => `+${lvl * 2} Esferas • +${Math.floor(lvl / 4)} Portal`,
  },
];

export const RUN_RELICS: RunRelicDef[] = [
  {
    id: 'urucum_amulet',
    name: 'Amuleto de Urucum',
    description: 'O 1º golpe em cada inimigo com HP cheio é Crítico garantido.',
    imageUrl: './art/items/item-crosshair.png',
    rarity: 'epic',
  },
  {
    id: 'harpia_feather',
    name: 'Pena de Harpia',
    description: 'Esquivar dispara 2 projéteis extras no inimigo mais próximo.',
    imageUrl: './art/items/item-sword.png',
    rarity: 'rare',
  },
  {
    id: 'saci_pipe',
    name: 'Cachimbo do Saci',
    description: '+1 Pulso do Cálice por despejo e +15% Supremo no início de cada onda.',
    imageUrl: './art/items/item-sparkles.png',
    rarity: 'epic',
  },
  {
    id: 'boitata_lantern',
    name: 'Lanterna de Fogo-Fátuo',
    description: 'Inimigos abatidos explodem causando 85% ATK em área (90px).',
    imageUrl: './art/items/item-flame.png',
    rarity: 'epic',
  },
  {
    id: 'onca_fang',
    name: 'Presa de Onça',
    description: '+30% de dano contra Chefes, Mini-Chefes e Elites.',
    imageUrl: './art/items/item-crosshair.png',
    rarity: 'legendary',
  },
  {
    id: 'taquara_flute',
    name: 'Flauta de Taquara',
    description: '+2 Esferas ao vencer cada onda e 1º sorteio grátis no Altar.',
    imageUrl: './art/calice-marajoara.png',
    rarity: 'rare',
  },
  {
    id: 'jade_carapace',
    name: 'Carapaça de Jade',
    description: '+35 Escudo por onda e +3 Armadura imediatos.',
    imageUrl: './art/items/item-shield.png',
    rarity: 'rare',
  },
  {
    id: 'tupa_totem',
    name: 'Totem de Tupã',
    description: '+1 Raio em cadeia e +20% cadência (mais Golpes Rápidos) em todo combate.',
    imageUrl: './art/items/item-bolt.png',
    rarity: 'legendary',
  },
  {
    id: 'brasa_marajoara',
    name: 'Brasa Marajoara',
    description: 'O Cálice inicia com +35% de Febre e a Febre de Brasa dura +1,5s.',
    imageUrl: './art/items/item-flame.png',
    rarity: 'rare',
  },
  {
    id: 'colar_quartzo',
    name: 'Colar de Quartzo',
    description: 'Sua Esfera do Guardião no Cálice sempre nasce como Pepita Rubi (5×).',
    imageUrl: './art/items/item-sparkles.png',
    rarity: 'legendary',
  },
  {
    id: 'espora_curupira',
    name: 'Espora do Curupira',
    description: 'Após avançar de casa, o 1º golpe do turno causa +20% de dano.',
    imageUrl: './art/items/item-bolt.png',
    rarity: 'rare',
  },
  {
    id: 'escama_boiuna',
    name: 'Escama de Boiúna',
    description: 'Disparar o Supremo concede +40 Escudo e solta Jato Abissal (110% ATK em área).',
    imageUrl: './art/items/item-shield.png',
    rarity: 'epic',
  },
  {
    id: 'tambor_trovao',
    name: 'Tambor do Trovão',
    description: 'A cada 3 turnos, um raio atinge o inimigo de maior HP (160% ATK + Atordoar).',
    imageUrl: './art/items/relic-tacape.png',
    rarity: 'epic',
  },
  {
    id: 'amuleto_paje',
    name: 'Amuleto do Pajé',
    description: 'Vencer uma onda restaura +18% HP máximo e concede +15 Ouro bônus.',
    imageUrl: './art/items/item-heart.png',
    rarity: 'rare',
  },
  {
    id: 'presa_morcego',
    name: 'Presas do Morcego',
    description: '+8% Roubo de Vida: cada golpe cura parte do dano causado.',
    imageUrl: './art/items/power-blood.png',
    rarity: 'epic',
  },
  {
    id: 'pena_guara',
    name: 'Pena de Guará',
    description: '+10% de carga do Golpe Supremo por abate.',
    imageUrl: './art/items/item-sparkles.png',
    rarity: 'rare',
  },
  {
    id: 'olho_tucano',
    name: 'Olho de Tucano',
    description: '+6% de chance de Acerto Crítico.',
    imageUrl: './art/items/item-crosshair.png',
    rarity: 'rare',
  },
];

export function draftRunRelics(owned: RunRelicId[], count = 3): RunRelicDef[] {
  const pool = RUN_RELICS.filter((r) => !owned.includes(r.id));
  const picked: RunRelicDef[] = [];
  while (picked.length < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

export function applyRunRelicImmediate(stats: RunHeroStats, relicId: RunRelicId): RunHeroStats {
  if (stats.runRelics.includes(relicId)) return stats;
  const next: RunHeroStats = {
    ...stats,
    runRelics: [...stats.runRelics, relicId],
  };
  if (relicId === 'jade_carapace') {
    next.waveShield += 35;
    next.shield += 35;
    next.armor += 3;
  } else if (relicId === 'tupa_totem') {
    next.chainLightning += 1;
  } else if (relicId === 'presa_morcego') {
    next.lifesteal += 0.08;
  } else if (relicId === 'pena_guara') {
    next.bonusUltPerKill += 10;
  } else if (relicId === 'olho_tucano') {
    next.critChance = Math.min(0.95, Number((next.critChance + 0.06).toFixed(2)));
  }
  return next;
}
