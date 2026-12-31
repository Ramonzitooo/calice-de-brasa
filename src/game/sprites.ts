import type {
  BiomeKind,
  BossVariant,
  ChapterId,
  DyingEnemy,
  Enemy,
  EnemyKind,
  HeroId,
  ProjectileBehavior,
  VfxStripKey,
} from './types';
import { HEROES } from '../data/heroes';

export type { VfxStripKey };

import { SPRITE_ATLAS, SPRITE_ATLAS_URLS } from './spriteAtlasManifest';

export const HAS_VFX_PNG_ASSETS = true;

export interface SpriteSheetSpec {
  url: string;
  frameW: number;
  frameH: number;
  cols: number;
  rows: number;
  pivotX: number;
  pivotY: number;
  displayScale: number;
}

export const SPRITE_ROW_FPS = {
  idle: 14,
  walk: 16,
  attack: 14,
  defend: 14,
  hitDeath: 10,
} as const;

export const ATTACK_ANIM_FRAMES = 6;
export const ATTACK_DAMAGE_FRAME = 3;
export const ATTACK_ANIM_DURATION = ATTACK_ANIM_FRAMES / SPRITE_ROW_FPS.attack;

export const HERO_SPRITE_SHEETS: Record<HeroId, SpriteSheetSpec> = {
  mapinguari: {
    url: './art/sprites/heroes/mapinguari_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.94,
  },
  curupira: {
    url: './art/sprites/heroes/curupira_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.88,
  },
  cuca: {
    url: './art/sprites/heroes/cuca_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.88,
  },
  tupa_guara: {
    url: './art/sprites/heroes/tupa_guara_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.88,
  },
  iara: {
    url: './art/sprites/heroes/iara_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.88,
  },
  saci_perere: {
    url: './art/sprites/heroes/saci_perere_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.9,
  },
  lobisomem: {
    url: './art/sprites/heroes/lobisomem_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.94,
  },
  mula_sem_cabeca: {
    url: './art/sprites/heroes/mula_sem_cabeca_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.96,
  },
  boto_cor_de_rosa: {
    url: './art/sprites/heroes/boto_cor_de_rosa_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.94,
  },
  vitoria_regia: {
    url: './art/sprites/heroes/vitoria_regia_sheet.png',
    frameW: 128,
    frameH: 128,
    cols: 6,
    rows: 5,
    pivotX: 64,
    pivotY: 120,
    displayScale: 0.92,
  },
};

export const ENEMY_SPRITE_SHEETS: Record<Exclude<EnemyKind, 'boss'>, SpriteSheetSpec> = {
  slime: {
    url: './art/sprites/enemies/sanguessuga_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.76,
  },
  goblin: {
    url: './art/sprites/enemies/anhanga_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.84,
  },
  archer: {
    url: './art/sprites/enemies/matinta_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.88,
  },
  shieldbearer: {
    url: './art/sprites/enemies/tatu_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.88,
  },
  brute: {
    url: './art/sprites/enemies/capelobo_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 1.06,
  },
  shaman: {
    url: './art/sprites/enemies/paje_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.9,
  },
  necromancer: {
    url: './art/sprites/enemies/pisadeira_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.9,
  },
  dark_knight: {
    url: './art/sprites/enemies/bradador_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.98,
  },
  caboclo_dagua: {
    url: './art/sprites/enemies/caboclo_dagua_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.92,
  },
  piranha_fantasma: {
    url: './art/sprites/enemies/piranha_fantasma_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.84,
  },
  mao_de_cabelo: {
    url: './art/sprites/enemies/mao_de_cabelo_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.92,
  },
  besta_fera: {
    url: './art/sprites/enemies/besta_fera_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 1.04,
  },
  salamandra_brasa: {
    url: './art/sprites/enemies/salamandra_brasa_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.92,
  },
  cumadre_fulozinha: {
    url: './art/sprites/enemies/cumadre_fulozinha_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.9,
  },
  golem_quartzo: {
    url: './art/sprites/enemies/golem_quartzo_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 1.1,
  },
  romaozinho: {
    url: './art/sprites/enemies/romaozinho_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.86,
  },
  saci_dourado: {
    url: './art/sprites/enemies/saci_dourado_sheet.png',
    frameW: 96,
    frameH: 96,
    cols: 6,
    rows: 5,
    pivotX: 48,
    pivotY: 88,
    displayScale: 0.9,
  },
};

export const BOIUNA_SPRITE_SHEET: SpriteSheetSpec = {
  url: './art/sprites/bosses/boiuna_sheet.png',
  frameW: 192,
  frameH: 192,
  cols: 6,
  rows: 5,
  pivotX: 96,
  pivotY: 176,
  displayScale: 0.88,
};

export function getBossSpriteSheet(
  chapterId: ChapterId,
  bossVariant?: BossVariant
): SpriteSheetSpec {
  return bossVariant === 'boiuna' ? BOIUNA_SPRITE_SHEET : BOSS_SPRITE_SHEETS[chapterId];
}

export function getSheetPortraitStyle(spec: SpriteSheetSpec, row = 0, col = 0) {
  const posX = spec.cols > 1 ? (col / (spec.cols - 1)) * 100 : 0;
  const posY = spec.rows > 1 ? (row / (spec.rows - 1)) * 100 : 0;
  return {
    backgroundImage: `url(${spec.url})`,
    backgroundSize: `${spec.cols * 100}% ${spec.rows * 100}%`,
    backgroundPosition: `${posX}% ${posY}%`,
    backgroundRepeat: 'no-repeat' as const,
    imageRendering: 'pixelated' as const,
  };
}

export const BOSS_SPRITE_SHEETS: Record<ChapterId, SpriteSheetSpec> = {
  1: {
    url: './art/sprites/bosses/pa_do_mato_sheet.png',
    frameW: 192,
    frameH: 192,
    cols: 6,
    rows: 5,
    pivotX: 96,
    pivotY: 176,
    displayScale: 0.84,
  },
  2: {
    url: './art/sprites/bosses/jurupari_sheet.png',
    frameW: 192,
    frameH: 192,
    cols: 6,
    rows: 5,
    pivotX: 96,
    pivotY: 176,
    displayScale: 0.84,
  },
  3: {
    url: './art/sprites/bosses/corpo_seco_sheet.png',
    frameW: 192,
    frameH: 192,
    cols: 6,
    rows: 5,
    pivotX: 96,
    pivotY: 176,
    displayScale: 0.84,
  },
  4: {
    url: './art/sprites/bosses/boitata_sheet.png',
    frameW: 192,
    frameH: 192,
    cols: 6,
    rows: 5,
    pivotX: 96,
    pivotY: 176,
    displayScale: 0.84,
  },
  5: {
    url: './art/sprites/bosses/anhanga_sheet.png',
    frameW: 192,
    frameH: 192,
    cols: 6,
    rows: 5,
    pivotX: 96,
    pivotY: 176,
    displayScale: 0.88,
  },
};

export const STAGE_ASSET_URLS: Record<ChapterId, string> = {
  1: './art/stages/cap1_mata_virgem.png',
  2: './art/stages/cap2_sertao_lavrado.png',
  3: './art/stages/cap3_mina_maldita.png',
  4: './art/stages/cap4_garganta_boitata.png',
  5: './art/stages/cap5_igapo_almas.png',
};

export interface VfxStripMeta {
  url: string;
  frames: number;
  frameW: number;
  frameH: number;
  fps: number;
}

export const VFX_STRIPS: Record<VfxStripKey, VfxStripMeta> = {
  curupiraArrow: { url: './art/vfx/vfx-curupira-arrow.png', frames: 1, frameW: 128, frameH: 64, fps: 12 },
  curupiraSup: { url: './art/vfx/vfx-curupira-sup.png', frames: 8, frameW: 128, frameH: 112, fps: 14 },
  fireBurst: { url: './art/vfx/vfx-fire-burst.png', frames: 8, frameW: 128, frameH: 128, fps: 15 },
  fireRing: { url: './art/vfx/vfx-fire-ring.png', frames: 8, frameW: 128, frameH: 112, fps: 12 },
  iaraSlash: { url: './art/vfx/vfx-iara-slash.png', frames: 6, frameW: 128, frameH: 128, fps: 14 },
  iaraWave: { url: './art/vfx/vfx-iara-wave.png', frames: 6, frameW: 160, frameH: 112, fps: 11 },
  iaraVortex: { url: './art/vfx/vfx-iara-vortex.png', frames: 6, frameW: 128, frameH: 128, fps: 10 },
  iaraDroplets: { url: './art/vfx/vfx-iara-droplets.png', frames: 3, frameW: 112, frameH: 112, fps: 12 },
  tupaBolt: { url: './art/vfx/vfx-tupa-bolt.png', frames: 7, frameW: 144, frameH: 96, fps: 16 },
  tupaRing: { url: './art/vfx/vfx-tupa-ring.png', frames: 7, frameW: 128, frameH: 112, fps: 14 },
  tupaThunder: { url: './art/vfx/vfx-tupa-thunder.png', frames: 7, frameW: 128, frameH: 144, fps: 14 },
  tupaOrb: { url: './art/vfx/vfx-tupa-orb.png', frames: 2, frameW: 112, frameH: 112, fps: 12 },
  cucaSplash: { url: './art/vfx/vfx-cuca-splash.png', frames: 10, frameW: 112, frameH: 112, fps: 15 },
  cucaOrb: { url: './art/vfx/vfx-cuca-orb.png', frames: 10, frameW: 112, frameH: 112, fps: 14 },
  cucaCloud: { url: './art/vfx/vfx-cuca-cloud.png', frames: 10, frameW: 112, frameH: 112, fps: 11 },
  mapinguariFissure: { url: './art/vfx/vfx-mapinguari-fissure.png', frames: 10, frameW: 128, frameH: 96, fps: 12 },
  bossRoots: { url: './art/vfx/vfx-boss-roots.png', frames: 10, frameW: 128, frameH: 112, fps: 12 },
  mapinguariSpikes: { url: './art/vfx/vfx-mapinguari-spikes.png', frames: 10, frameW: 128, frameH: 112, fps: 14 },
  targetReticle: { url: './art/vfx/vfx-target-reticle.png', frames: 4, frameW: 96, frameH: 96, fps: 8 },
  critSpark: { url: './art/vfx/vfx-crit-spark.png', frames: 14, frameW: 96, frameH: 96, fps: 18 },
  saciWhirlwind: { url: './art/vfx/vfx-saci-whirlwind.png', frames: 6, frameW: 128, frameH: 128, fps: 14 },
  lobisomemClaw: { url: './art/vfx/vfx-lobisomem-claw.png', frames: 6, frameW: 128, frameH: 128, fps: 16 },
  mulaFlame: { url: './art/vfx/vfx-mula-flame.png', frames: 6, frameW: 128, frameH: 128, fps: 15 },
  botoCharm: { url: './art/vfx/vfx-boto-charm.png', frames: 6, frameW: 128, frameH: 128, fps: 13 },
  vitoriaThorns: { url: './art/vfx/vfx-vitoria-thorns.png', frames: 6, frameW: 128, frameH: 128, fps: 14 },
};

export const VFX_ATTACK_URLS: Record<
  Exclude<ProjectileBehavior, 'linear'>,
  { base: string; supreme: string }
> = {
  seismic_wave: {
    base: VFX_STRIPS.mapinguariSpikes.url,
    supreme: VFX_STRIPS.mapinguariFissure.url,
  },
  ember_arrow: {
    base: VFX_STRIPS.curupiraArrow.url,
    supreme: VFX_STRIPS.curupiraArrow.url,
  },
  alchemy_bomb: {
    base: VFX_STRIPS.cucaOrb.url,
    supreme: VFX_STRIPS.cucaSplash.url,
  },
  boomerang: {
    base: VFX_STRIPS.tupaOrb.url,
    supreme: VFX_STRIPS.tupaOrb.url,
  },
  homing_scythe: {
    base: VFX_STRIPS.iaraDroplets.url,
    supreme: VFX_STRIPS.iaraSlash.url,
  },
  whirlwind_bolt: {
    base: VFX_STRIPS.saciWhirlwind.url,
    supreme: VFX_STRIPS.saciWhirlwind.url,
  },
  lunar_claw: {
    base: VFX_STRIPS.lobisomemClaw.url,
    supreme: VFX_STRIPS.lobisomemClaw.url,
  },
  flame_charge: {
    base: VFX_STRIPS.mulaFlame.url,
    supreme: VFX_STRIPS.mulaFlame.url,
  },
  charm_wave: {
    base: VFX_STRIPS.botoCharm.url,
    supreme: VFX_STRIPS.botoCharm.url,
  },
  thorn_whip: {
    base: VFX_STRIPS.vitoriaThorns.url,
    supreme: VFX_STRIPS.vitoriaThorns.url,
  },
};

type HeroClipName =
  | 'idle'
  | 'walk'
  | 'attack'
  | 'dodge'
  | 'guard'
  | 'special'
  | 'hit'
  | 'defeat';

type EnemyClipName =
  | 'idle'
  | 'move'
  | 'telegraph'
  | 'heal'
  | 'attack'
  | 'hit'
  | 'defeat';

type BossClipName = 'idle' | 'move' | 'telegraph' | 'attack';

const HERO_CLIPS: Record<HeroId, Record<HeroClipName, string[]>> = {
  mapinguari: {
    idle: ['idle', 'idle2', 'idle3', 'idle4', 'idle5', 'idle6'],
    walk: ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6'],
    attack: ['attack', 'attack2', 'attack3', 'attack4', 'attack5', 'attack6'],
    dodge: ['dodge1', 'dodge2'],
    guard: ['guard'],
    special: ['special', 'special2', 'special3', 'special4', 'special5'],
    hit: ['hit', 'hit2'],
    defeat: ['defeat'],
  },
  curupira: {
    idle: ['idle'],
    walk: ['walk1', 'walk2', 'walk3', 'walk4', 'walk5'],
    attack: ['attack', 'attack2', 'attack3', 'attack4'],
    dodge: ['dodge1', 'dodge2', 'dodge3', 'dodge4', 'dodge5'],
    guard: ['guard', 'guard2', 'guard3'],
    special: ['special', 'special2', 'special3', 'special4', 'special5'],
    hit: ['hit'],
    defeat: ['defeat'],
  },
  cuca: {
    idle: ['idle'],
    walk: ['walk1', 'walk2', 'walk3', 'walk4', 'walk5'],
    attack: ['attack', 'attack2', 'attack3', 'attack4', 'attack5'],
    dodge: ['dodge1', 'dodge2', 'dodge3', 'dodge4', 'dodge5'],
    guard: ['guard', 'guard2', 'guard3', 'guard4'],
    special: ['special', 'special2', 'special3', 'special4'],
    hit: ['hit'],
    defeat: ['defeat'],
  },
  tupa_guara: {
    idle: ['idle'],
    walk: ['walk1', 'walk2', 'walk3', 'walk4', 'walk5'],
    attack: ['attack', 'attack2', 'attack3', 'attack4', 'attack5', 'attack6'],
    dodge: ['dodge1', 'dodge2', 'dodge3', 'dodge4', 'dodge5', 'dodge6'],
    guard: ['guard', 'guard2'],
    special: ['special'],
    hit: ['hit'],
    defeat: ['defeat'],
  },
  iara: {
    idle: ['idle'],
    walk: ['walk1', 'walk2', 'walk3', 'walk4', 'walk5'],
    attack: ['attack', 'attack2', 'attack3', 'attack4', 'attack5', 'attack6'],
    dodge: ['dodge1', 'dodge2', 'dodge3', 'dodge4', 'dodge5'],
    guard: ['guard', 'guard2', 'guard3', 'guard4', 'guard5'],
    special: ['special', 'special2', 'special3', 'special4', 'special5'],
    hit: ['hit'],
    defeat: ['defeat'],
  },
  saci_perere: {
    idle: ['idle'],
    walk: ['idle'],
    attack: ['idle'],
    dodge: ['idle'],
    guard: ['idle'],
    special: ['idle'],
    hit: ['idle'],
    defeat: ['idle'],
  },
  lobisomem: {
    idle: ['idle'],
    walk: ['idle'],
    attack: ['idle'],
    dodge: ['idle'],
    guard: ['idle'],
    special: ['idle'],
    hit: ['idle'],
    defeat: ['idle'],
  },
  mula_sem_cabeca: {
    idle: ['idle'],
    walk: ['idle'],
    attack: ['idle'],
    dodge: ['idle'],
    guard: ['idle'],
    special: ['idle'],
    hit: ['idle'],
    defeat: ['idle'],
  },
  boto_cor_de_rosa: {
    idle: ['idle'],
    walk: ['idle'],
    attack: ['idle'],
    dodge: ['idle'],
    guard: ['idle'],
    special: ['idle'],
    hit: ['idle'],
    defeat: ['idle'],
  },
  vitoria_regia: {
    idle: ['idle'],
    walk: ['idle'],
    attack: ['idle'],
    dodge: ['idle'],
    guard: ['idle'],
    special: ['idle'],
    hit: ['idle'],
    defeat: ['idle'],
  },
};

const ENEMY_CLIPS: Record<Exclude<EnemyKind, 'boss'>, Partial<Record<EnemyClipName, string[]>>> = {
  slime: {
    idle: ['idle'],
    move: ['move', 'move2', 'move3'],
    attack: ['attack', 'attack2', 'attack3'],
    defeat: ['defeat'],
  },
  goblin: {
    idle: ['idle'],
    move: ['move', 'move2', 'move3', 'move4'],
    attack: ['attack', 'attack2'],
    hit: ['hit'],
    defeat: ['defeat'],
  },
  archer: {
    idle: ['idle'],
    move: ['move', 'move2', 'move3'],
    attack: ['attack', 'attack2'],
    hit: ['hit'],
    defeat: ['defeat'],
  },
  shieldbearer: {
    idle: ['idle'],
    move: ['move', 'move2'],
    attack: ['attack', 'attack2', 'attack3'],
    defeat: ['defeat'],
  },
  brute: {
    idle: ['idle', 'idle2', 'idle3'],
    move: ['move', 'move2', 'move3'],
    telegraph: ['telegraph', 'telegraph2'],
    attack: ['attack', 'attack2', 'attack3'],
    hit: ['hit', 'hit2'],
    defeat: ['defeat'],
  },
  shaman: {
    idle: ['idle', 'idle2', 'idle3'],
    move: ['move', 'move2', 'move3'],
    heal: ['heal', 'heal2', 'heal3'],
    telegraph: ['telegraph'],
    attack: ['attack', 'attack2', 'attack3'],
    hit: ['hit', 'hit2'],
    defeat: ['defeat'],
  },
  necromancer: {
    idle: ['idle', 'idle2', 'idle3'],
    move: ['move', 'move2', 'move3'],
    telegraph: ['telegraph', 'telegraph2', 'telegraph3'],
    attack: ['attack', 'attack2', 'attack3'],
    hit: ['hit', 'hit2'],
    defeat: ['defeat'],
  },
  dark_knight: {
    idle: ['idle', 'idle2', 'idle3'],
    move: ['move', 'move2', 'move3'],
    telegraph: ['telegraph', 'telegraph2'],
    attack: ['attack', 'attack2', 'attack3'],
    hit: ['hit', 'hit2'],
    defeat: ['defeat'],
  },
  caboclo_dagua: {},
  piranha_fantasma: {},
  mao_de_cabelo: {},
  besta_fera: {},
  salamandra_brasa: {},
  cumadre_fulozinha: {},
  golem_quartzo: {},
  romaozinho: {},
  saci_dourado: {},
};

const BOSS_CLIPS: Record<ChapterId, Record<BossClipName, string[]>> = {
  1: {
    idle: ['idle', 'idle2', 'idle3'],
    move: ['move', 'move2'],
    telegraph: ['telegraph'],
    attack: ['attack', 'attack2'],
  },
  2: {
    idle: ['idle', 'idle2', 'idle3'],
    move: ['move', 'move2', 'move3'],
    telegraph: ['telegraph'],
    attack: ['attack'],
  },
  3: {
    idle: ['idle', 'idle2'],
    move: ['move', 'move2', 'move3', 'move4'],
    telegraph: ['telegraph'],
    attack: ['attack'],
  },
  4: {
    idle: ['idle', 'idle2'],
    move: ['move'],
    telegraph: ['telegraph'],
    attack: ['attack'],
  },
  5: {
    idle: ['idle'],
    move: ['idle'],
    telegraph: ['idle'],
    attack: ['idle'],
  },
};

const HERO_PX_SCALE: Record<HeroId, number> = {
  mapinguari: 0.8,
  curupira: 0.74,
  cuca: 0.72,
  tupa_guara: 0.74,
  iara: 0.78,
  saci_perere: 0.78,
  lobisomem: 0.84,
  mula_sem_cabeca: 0.84,
  boto_cor_de_rosa: 0.82,
  vitoria_regia: 0.8,
};

const ENEMY_PX_SCALE: Record<EnemyKind, number> = {
  slime: 0.58,
  goblin: 0.68,
  archer: 0.7,
  shieldbearer: 0.68,
  brute: 0.94,
  shaman: 0.74,
  necromancer: 0.74,
  dark_knight: 0.82,
  caboclo_dagua: 0.76,
  piranha_fantasma: 0.7,
  mao_de_cabelo: 0.76,
  besta_fera: 0.92,
  salamandra_brasa: 0.76,
  cumadre_fulozinha: 0.74,
  golem_quartzo: 0.98,
  romaozinho: 0.72,
  saci_dourado: 0.74,
  boss: 1.16,
};

type ImageLoadState = 'loading' | 'ready' | 'error';

interface CachedImageEntry {
  img: HTMLImageElement;
  state: ImageLoadState;
  retries: number;
}

interface PedestalGradCache {
  heroBob: number;
  heroGrad: CanvasGradient | null;
  enemyGroundY: number;
  enemyGrad: CanvasGradient | null;
}

const MAX_IMAGE_RETRIES = 1;
const MAX_BG_CANVAS_CACHE = 6;
const MAX_TEXT_WIDTH_CACHE = 256;

const ELEM_COLOR_MAP: Record<string, string> = {
  fogo: '#f97316',
  agua: '#2dd4bf',
  veneno: '#a3e635',
  terra: '#d97706',
  tempestade: '#38bdf8',
};

const imageCache = new Map<string, CachedImageEntry>();
const bgCanvasCache = new Map<string, HTMLCanvasElement>();
const pedestalGradCache = new WeakMap<CanvasRenderingContext2D, PedestalGradCache>();
const textWidthCache = new Map<string, number>();
let spritesPreloaded = false;

function measureTextCached(ctx: CanvasRenderingContext2D, font: string, text: string): number {
  const key = `${font}\0${text}`;
  const cached = textWidthCache.get(key);
  if (cached !== undefined) return cached;
  const width = ctx.measureText(text).width;
  if (textWidthCache.size >= MAX_TEXT_WIDTH_CACHE) {
    const oldestKey = textWidthCache.keys().next().value;
    if (oldestKey !== undefined) textWidthCache.delete(oldestKey);
  }
  textWidthCache.set(key, width);
  return width;
}

function getHeroPedestalGradient(ctx: CanvasRenderingContext2D, bob: number): CanvasGradient {
  let cache = pedestalGradCache.get(ctx);
  if (!cache) {
    cache = { heroBob: NaN, heroGrad: null, enemyGroundY: NaN, enemyGrad: null };
    pedestalGradCache.set(ctx, cache);
  }
  if (!cache.heroGrad || cache.heroBob !== bob) {
    const grad = ctx.createLinearGradient(0, -bob - 4, 0, -bob + 9);
    grad.addColorStop(0, '#3a3228');
    grad.addColorStop(0.55, '#24201b');
    grad.addColorStop(1, '#141210');
    cache.heroBob = bob;
    cache.heroGrad = grad;
  }
  return cache.heroGrad;
}

function getEnemyPedestalGradient(
  ctx: CanvasRenderingContext2D,
  groundLocalY: number
): CanvasGradient {
  let cache = pedestalGradCache.get(ctx);
  if (!cache) {
    cache = { heroBob: NaN, heroGrad: null, enemyGroundY: NaN, enemyGrad: null };
    pedestalGradCache.set(ctx, cache);
  }
  if (!cache.enemyGrad || cache.enemyGroundY !== groundLocalY) {
    const grad = ctx.createLinearGradient(0, groundLocalY - 3, 0, groundLocalY + 9);
    grad.addColorStop(0, '#30362a');
    grad.addColorStop(0.6, '#1c201b');
    grad.addColorStop(1, '#0e1110');
    cache.enemyGroundY = groundLocalY;
    cache.enemyGrad = grad;
  }
  return cache.enemyGrad;
}

function attachImageListeners(entry: CachedImageEntry): void {
  const { img } = entry;
  img.onload = () => {
    entry.state = 'ready';
    if (typeof img.decode === 'function') {
      void img.decode().catch(() => {});
    }
  };
  img.onerror = () => {
    entry.state = 'error';
  };
}

export function getCachedImage(url: string): HTMLImageElement | null {
  if (typeof window === 'undefined' || !url) return null;
  let entry = imageCache.get(url);
  if (!entry) {
    const img = new Image();
    img.decoding = 'async';
    entry = { img, state: 'loading', retries: 0 };
    attachImageListeners(entry);
    img.src = url;
    imageCache.set(url, entry);
  } else if (entry.state === 'error' && entry.retries < MAX_IMAGE_RETRIES) {
    entry.retries += 1;
    entry.state = 'loading';
    attachImageListeners(entry);
    entry.img.src = url;
  }

  if (entry.state === 'ready') {
    return entry.img.naturalWidth > 0 ? entry.img : null;
  }
  if (entry.img.complete && entry.img.naturalWidth > 0) {
    entry.state = 'ready';
    return entry.img;
  }
  return null;
}

/**
 * Imagem fonte de um spritesheet: o atlas de textura quando o sheet está mapeado
 * (menos requisições), com fallback para o PNG individual enquanto o atlas carrega
 * ou se ele falhar. Sheets fora do manifesto usam o PNG individual diretamente.
 */
export function getSheetImage(url: string): HTMLImageElement | null {
  const entry = SPRITE_ATLAS[url];
  if (entry) {
    const atlasImg = getCachedImage(entry.atlas);
    if (atlasImg) return atlasImg;
    const individual = imageCache.get(url);
    if (individual && individual.state === 'ready' && individual.img.naturalWidth > 0) {
      return individual.img;
    }
    return null;
  }
  return getCachedImage(url);
}

export function getHeroSpriteUrl(heroId: HeroId, suffix: string): string {
  return `./art/sprites/hero-${heroId}-${suffix}.png`;
}

/**
 * Arte grande das telas de vitória/derrota. Só os cinco Guardiões originais
 * têm pose desenhada (hero-<id>-special/defeat.png); Saci e Lobisomem usam o
 * retrato — sem isso a tela pedia um arquivo inexistente (404, imagem quebrada).
 */
const HERO_PORTRAIT_URL: Record<HeroId, string> = {
  mapinguari: './art/hero-mapinguari.png',
  curupira: './art/hero-curupira.png',
  cuca: './art/hero-cuca.png',
  tupa_guara: './art/hero-tupa-guara.png',
  iara: './art/hero-iara.png',
  saci_perere: './art/hero-saci-perere.png',
  lobisomem: './art/hero-lobisomem.png',
  mula_sem_cabeca: './art/hero-mula-sem-cabeca.png',
  boto_cor_de_rosa: './art/hero-boto-cor-de-rosa.png',
  vitoria_regia: './art/hero-vitoria-regia.png',
};

export function getHeroResultArtUrl(heroId: HeroId, _pose: 'special' | 'defeat'): string {
  return HERO_PORTRAIT_URL[heroId] ?? `./art/hero-${heroId.replace(/_/g, '-')}.png`;
}

export function getEnemySpriteUrl(kind: Exclude<EnemyKind, 'boss'>, suffix: string): string {
  return `./art/sprites/enemy-${kind}-${suffix}.png`;
}

export function getBossSpriteUrl(chapterId: ChapterId, suffix: string): string {
  return `./art/sprites/boss-${chapterId}-${suffix}.png`;
}

export function getAttackVfxImage(
  behavior: ProjectileBehavior | undefined,
  isSupreme: boolean
): HTMLImageElement | null {
  if (!HAS_VFX_PNG_ASSETS || !behavior || behavior === 'linear') {
    return null;
  }
  const entry = VFX_ATTACK_URLS[behavior];
  return entry ? getCachedImage(isSupreme ? entry.supreme : entry.base) : null;
}

export function drawVfxStripFrame(
  ctx: CanvasRenderingContext2D,
  key: VfxStripKey,
  timeOrProgress: number,
  x: number,
  y: number,
  w: number,
  h: number,
  opts?: {
    useProgress?: boolean;
    additive?: boolean;
    alpha?: number;
    anchorBottom?: boolean;
    flipX?: boolean;
    rotation?: number;
  }
): boolean {
  if (!HAS_VFX_PNG_ASSETS) return false;
  const meta = VFX_STRIPS[key];
  const img = getCachedImage(meta.url);
  if (!img) return false;
  const frameIdx = opts?.useProgress
    ? Math.max(0, Math.min(meta.frames - 1, Math.floor(timeOrProgress * meta.frames)))
    : Math.floor(Math.max(0, timeOrProgress) * meta.fps) % meta.frames;
  const sx = frameIdx * meta.frameW;
  ctx.save();
  if (opts?.additive) ctx.globalCompositeOperation = 'lighter';
  if (opts?.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  ctx.translate(x, y);
  if (opts?.rotation) ctx.rotate(opts.rotation);
  if (opts?.flipX) ctx.scale(-1, 1);
  const drawY = opts?.anchorBottom ? -h : -h / 2;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, 0, meta.frameW, meta.frameH, -w / 2, drawY, w, h);
  ctx.restore();
  return true;
}

export function drawSpriteSheetFrame(
  ctx: CanvasRenderingContext2D,
  spec: SpriteSheetSpec,
  row: number,
  col: number,
  x: number,
  y: number,
  extraScale = 1,
  flash = false,
  alpha = 1,
  centered = false,
  preloadedImg?: HTMLImageElement | null,
  blend = false
): boolean {
  const atlasEntry = SPRITE_ATLAS[spec.url];
  let img: HTMLImageElement | null;
  let ox = 0;
  let oy = 0;
  let sheetW: number;
  let sheetH: number;
  if (atlasEntry) {
    img = getCachedImage(atlasEntry.atlas);
    if (!img) return false;
    ox = atlasEntry.x;
    oy = atlasEntry.y;
    sheetW = atlasEntry.w;
    sheetH = atlasEntry.h;
  } else {
    img = preloadedImg !== undefined ? preloadedImg : getCachedImage(spec.url);
    if (!img) return false;
    sheetW = img.naturalWidth;
    sheetH = img.naturalHeight;
  }
  const safeRow = Math.max(0, Math.min(spec.rows - 1, Math.floor(row)));
  const safeCol = Math.max(0, Math.min(spec.cols - 1, Math.floor(col)));
  const cellW = sheetW / spec.cols;
  const cellH = sheetH / spec.rows;
  const drawW = spec.frameW * spec.displayScale * extraScale;
  const drawH = spec.frameH * spec.displayScale * extraScale;
  const drawX = centered ? x - drawW / 2 : x - (spec.pivotX / spec.frameW) * drawW;
  const drawY = centered ? y - drawH / 2 : y - (spec.pivotY / spec.frameH) * drawH;

  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  if (flash) {
    ctx.filter = 'brightness(2.25) contrast(1.15)';
  }
  const baseAlpha = ctx.globalAlpha;
  const frac = col - Math.floor(col);
  // Cross-fade só no último terço do intervalo de cada frame: mantém a pose
  // crisp na maior parte do tempo e suaviza a troca sem "fantasma" persistente.
  const t = blend && frac > 0 ? Math.max(0, (frac - 0.66) / 0.34) : 0;
  const drawCell = (c: number, a: number) => {
    if (a <= 0) return;
    ctx.globalAlpha = baseAlpha * a;
    ctx.drawImage(
      img,
      ox + c * cellW,
      oy + safeRow * cellH,
      cellW,
      cellH,
      Math.round(drawX),
      Math.round(drawY),
      Math.round(drawW),
      Math.round(drawH)
    );
  };
  if (t > 0) {
    drawCell(safeCol, 1 - t);
    drawCell((safeCol + 1) % spec.cols, t);
  } else {
    drawCell(safeCol, 1);
  }
  if (flash) {
    ctx.filter = 'none';
  }
  ctx.imageSmoothingEnabled = prevSmooth;
  ctx.restore();
  return true;
}

export function preloadAllFolkloreSprites(): void {
  if (spritesPreloaded || typeof window === 'undefined') return;
  spritesPreloaded = true;

  for (const stageUrl of Object.values(STAGE_ASSET_URLS)) {
    getCachedImage(stageUrl);
  }
  // Atlas de textura cobre todos os sheets de guardiões/inimigos/chefes (incl. Boiúna)
  // em poucas requisições; os PNGs individuais seguem como fallback no getSheetImage.
  for (const atlasUrl of SPRITE_ATLAS_URLS) {
    getCachedImage(atlasUrl);
  }

  for (const assetUrl of [
    './art/bg-cup-board.png',
    './art/calice-marajoara.png',
    './art/sprites/cup-goblet.png',
  ]) {
    getCachedImage(assetUrl);
  }

  if (HAS_VFX_PNG_ASSETS) {
    for (const meta of Object.values(VFX_STRIPS)) {
      getCachedImage(meta.url);
    }
  }
}

function drawRoundedShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry = 7
): void {
  ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  flash: boolean
): void {
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  if (flash) {
    ctx.filter = 'brightness(2.25) contrast(1.15)';
  }
  ctx.drawImage(img, Math.round(drawX), Math.round(drawY), Math.round(drawW), Math.round(drawH));
  if (flash) {
    ctx.filter = 'none';
  }
  ctx.imageSmoothingEnabled = prevSmooth;
}

function pickProgressFrame(frames: string[], progress: number): string {
  if (frames.length <= 1) return frames[0] ?? 'idle';
  const clamped = Math.max(0, Math.min(0.999, progress));
  return frames[Math.floor(clamped * frames.length)];
}

function pickLoopFrame(frames: string[], time: number, fps: number, phaseOffset = 0): string {
  if (frames.length <= 1) return frames[0] ?? 'idle';
  const idx = Math.floor(Math.max(0, time * fps + phaseOffset)) % frames.length;
  return frames[idx];
}

function renderBiomeBackdropLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  biome: BiomeKind,
  loadedBg: HTMLImageElement | null
): void {
  if (loadedBg) {
    const imgRatio = loadedBg.naturalWidth / loadedBg.naturalHeight;
    const targetRatio = width / height;
    let drawW = width;
    let drawH = height;
    let drawX = 0;
    let drawY = 0;

    if (imgRatio > targetRatio) {
      drawW = height * imgRatio;
      drawX = (width - drawW) / 2;
    } else {
      drawH = width / imgRatio;
      drawY = (height - drawH) / 2;
    }

    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(loadedBg, drawX, drawY, drawW, drawH);
    ctx.imageSmoothingEnabled = prevSmooth;

    const topVignette = ctx.createLinearGradient(0, 0, 0, 90);
    topVignette.addColorStop(0, 'rgba(11, 14, 20, 0.44)');
    topVignette.addColorStop(1, 'rgba(11, 14, 20, 0)');
    ctx.fillStyle = topVignette;
    ctx.fillRect(0, 0, width, 90);

    const groundTint = ctx.createLinearGradient(0, groundY - 16, 0, height);
    groundTint.addColorStop(0, 'rgba(11, 14, 20, 0)');
    groundTint.addColorStop(0.3, 'rgba(11, 14, 20, 0.22)');
    groundTint.addColorStop(1, 'rgba(11, 14, 20, 0.62)');
    ctx.fillStyle = groundTint;
    ctx.fillRect(0, groundY - 16, width, height - groundY + 16);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    if (biome === 'meadow') {
      sky.addColorStop(0, '#0b0e14');
      sky.addColorStop(1, '#132a1e');
    } else if (biome === 'ruins') {
      sky.addColorStop(0, '#0b0e14');
      sky.addColorStop(1, '#3b2110');
    } else if (biome === 'citadel') {
      sky.addColorStop(0, '#0b0e14');
      sky.addColorStop(1, '#2d1606');
    } else if (biome === 'igapo') {
      sky.addColorStop(0, '#061219');
      sky.addColorStop(1, '#0c3540');
    } else {
      sky.addColorStop(0, '#0b0e14');
      sky.addColorStop(1, '#451a03');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, groundY);

    const groundGrad = ctx.createLinearGradient(0, groundY, 0, height);
    groundGrad.addColorStop(0, '#1c1917');
    groundGrad.addColorStop(1, '#0b0e14');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, width, height - groundY);
  }
}

export function drawBiomeBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  biome: BiomeKind,
  time: number,
  bgUrl?: string
): void {
  const loadedBg = bgUrl ? getCachedImage(bgUrl) : null;
  const bgDimKey = loadedBg ? `${loadedBg.naturalWidth}x${loadedBg.naturalHeight}` : '0';
  const cacheKey = `${width}x${height}|${groundY}|${biome}|${bgUrl ?? ''}|${bgDimKey}`;

  if (typeof document !== 'undefined') {
    let off = bgCanvasCache.get(cacheKey);
    if (!off) {
      const candidate = document.createElement('canvas');
      candidate.width = width;
      candidate.height = height;
      const offCtx = candidate.getContext('2d');
      if (offCtx) {
        renderBiomeBackdropLayer(offCtx, width, height, groundY, biome, loadedBg);
        if (bgCanvasCache.size >= MAX_BG_CANVAS_CACHE) {
          const oldestKey = bgCanvasCache.keys().next().value;
          if (oldestKey !== undefined) bgCanvasCache.delete(oldestKey);
        }
        bgCanvasCache.set(cacheKey, candidate);
        off = candidate;
      }
    }
    if (off) {
      ctx.drawImage(off, 0, 0);
    } else {
      renderBiomeBackdropLayer(ctx, width, height, groundY, biome, loadedBg);
    }
  } else {
    renderBiomeBackdropLayer(ctx, width, height, groundY, biome, loadedBg);
  }

  ctx.fillStyle =
    biome === 'meadow'
      ? 'rgba(245, 158, 11, 0.48)'
      : biome === 'ruins'
        ? 'rgba(251, 191, 36, 0.45)'
        : biome === 'citadel'
          ? 'rgba(245, 158, 11, 0.58)'
          : 'rgba(56, 189, 248, 0.52)';
  for (let i = 0; i < 16; i++) {
    const px = (i * 73 + time * (12 + (i % 4) * 5)) % width;
    const py =
      biome === 'citadel' || biome === 'sanctum'
        ? groundY - ((time * 28 + i * 31) % 240)
        : 54 + ((i * 41 + Math.sin(time + i) * 20) % (groundY - 84));
    ctx.beginPath();
    ctx.arc(px, py, 1.8 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }
}

function resolveHeroClipAndSuffix(
  heroId: HeroId,
  time: number,
  lunge: number,
  hitFlash: number,
  hasShield: boolean,
  specialTimer: number,
  isDead: boolean,
  isMoving: boolean,
  dodgeTimer: number
): { clip: HeroClipName; suffix: string } {
  const clips = HERO_CLIPS[heroId];

  if (isDead) {
    return { clip: 'defeat', suffix: clips.defeat[0] ?? 'defeat' };
  }
  if (specialTimer > 0) {
    const progress = 1 - specialTimer / 0.85;
    return { clip: 'special', suffix: pickProgressFrame(clips.special, progress) };
  }
  if (dodgeTimer > 0) {
    const progress = 1 - dodgeTimer / 0.2;
    return { clip: 'dodge', suffix: pickProgressFrame(clips.dodge, progress) };
  }
  if (hitFlash > 0.03) {
    return { clip: 'hit', suffix: pickLoopFrame(clips.hit, time, 10) };
  }
  if (lunge > 0.05) {
    // heroLungeTimer starts around 0.22 and decays toward 0; normalized lunge = timer / 0.22
    const progress = 1 - Math.min(1, lunge);
    return { clip: 'attack', suffix: pickProgressFrame(clips.attack, progress) };
  }
  if (isMoving) {
    return { clip: 'walk', suffix: pickLoopFrame(clips.walk, time, 10) };
  }
  if (hasShield && Math.sin(time * 2.4) > 0.62) {
    return { clip: 'guard', suffix: pickLoopFrame(clips.guard, time, 6) };
  }
  return { clip: 'idle', suffix: pickLoopFrame(clips.idle, time, 6) };
}

function getHeroAnchorX(heroId: HeroId, clip: HeroClipName): number {
  if (clip === 'special') {
    if (heroId === 'curupira') return 0.34;
    if (heroId === 'cuca') return 0.34;
    if (heroId === 'iara') return 0.42;
    return 0.5;
  }
  if (clip === 'attack') {
    if (heroId === 'mapinguari') return 0.56;
    if (heroId === 'curupira') return 0.4;
    if (heroId === 'cuca') return 0.36;
    if (heroId === 'tupa_guara') return 0.34;
    if (heroId === 'iara') return 0.42;
  }
  if (clip === 'guard' && heroId === 'iara') {
    return 0.4;
  }
  return 0.5;
}

/**
 * Brilho aditivo sutil atrás do personagem para destacá-lo do fundo (rim-light).
 * Barato: um único gradiente radial por personagem/frame.
 */
function drawCharacterGlow(
  ctx: CanvasRenderingContext2D,
  color: string,
  radius: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const cy = -radius * 0.5;
  const g = ctx.createRadialGradient(0, cy, 1, 0, cy, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, cy, radius, radius * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStylizedHero(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  cx: number,
  groundY: number,
  time: number,
  lunge = 0,
  hitFlash = 0,
  hasShield = false,
  scale = 1,
  specialTimer = 0,
  isDead = false,
  isMoving = false,
  dodgeTimer = 0,
  colorblindMode = false,
  isGuarding = false,
  guardAnimTime = 0,
  attackAnimTimer = 0,
  deathAnimTime = 0
): void {
  const { clip, suffix } = resolveHeroClipAndSuffix(
    heroId,
    time,
    lunge,
    hitFlash,
    hasShield,
    specialTimer,
    isDead,
    isMoving,
    dodgeTimer
  );
  const sheetSpec = HERO_SPRITE_SHEETS[heroId];
  const sheetImg = getSheetImage(sheetSpec.url);
  const hasSheet = sheetImg !== null;
  const bob =
    clip === 'idle' || clip === 'guard'
      ? Math.sin(time * 4.2) * (hasSheet ? 0.9 : 1.6) * scale
      : 0;
  const lungeOffset =
    clip === 'special' ? 6 * scale : clip === 'attack' || attackAnimTimer > 0 ? lunge * 12 * scale : 0;
  const x = cx + lungeOffset;
  const y = groundY + bob;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Carved stone/Marajoara pedestal aligned strictly to fixed horizontal GROUND_Y
  const pedRx = heroId === 'mapinguari' ? 42 : 34;
  const pedRy = 9.5;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
  ctx.beginPath();
  ctx.ellipse(0, -bob + 7, pedRx + 4, pedRy + 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0b0e14';
  ctx.beginPath();
  ctx.ellipse(0, -bob + 6, pedRx, pedRy, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = getHeroPedestalGradient(ctx, bob);
  ctx.beginPath();
  ctx.ellipse(0, -bob + 2.5, pedRx, pedRy, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(217, 169, 98, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, -bob + 2, pedRx - 7, pedRy - 3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (specialTimer > 0) {
    const pulse = 0.25 + 0.15 * Math.sin(time * 18);
    ctx.fillStyle = `rgba(245, 158, 11, ${pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, -4, 58, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Unified shield ring is rendered by BattleCanvas.tsx so there is no double-stroking.
  void colorblindMode;

  if (hasSheet) drawCharacterGlow(ctx, HEROES[heroId].accentColor, 46, 0.1);

  let drewSheet = false;
  if (hasSheet) {
    let row = 0;
    let col = (Math.max(0, time) * SPRITE_ROW_FPS.idle) % 6;
    if (isDead) {
      row = 4;
      col = 3 + Math.min(2, Math.floor(Math.max(0, deathAnimTime) * 5));
    } else if (specialTimer > 0) {
      row = 4;
      col = Math.min(2, Math.floor((1 - Math.min(1, specialTimer / 0.85)) * 3));
    } else if (hitFlash > 0.03) {
      row = 4;
      col = 3;
    } else if (attackAnimTimer > 0 || lunge > 0.05) {
      row = 2;
      const progress =
        attackAnimTimer > 0
          ? 1 - Math.max(0, attackAnimTimer) / ATTACK_ANIM_DURATION
          : 1 - Math.min(1, lunge);
      col = Math.min(5, Math.floor(progress * ATTACK_ANIM_FRAMES));
    } else if (isGuarding) {
      row = 3;
      col = Math.min(5, Math.floor(Math.max(0, guardAnimTime) * SPRITE_ROW_FPS.defend));
    } else if (isMoving || dodgeTimer > 0) {
      row = 1;
      col = Math.floor(Math.max(0, time) * SPRITE_ROW_FPS.walk) % 6;
    }
    drewSheet = drawSpriteSheetFrame(
      ctx,
      sheetSpec,
      row,
      col,
      0,
      -bob + 3,
      1,
      hitFlash > 0,
      1,
      false,
      sheetImg,
      row === 0
    );
  }

  if (!drewSheet) {
    const spriteImg =
      getCachedImage(getHeroSpriteUrl(heroId, suffix)) ??
      getCachedImage(getHeroSpriteUrl(heroId, 'idle'));

    if (spriteImg) {
      const pxScale = HERO_PX_SCALE[heroId];
      const drawW = spriteImg.naturalWidth * pxScale;
      const drawH = spriteImg.naturalHeight * pxScale;
      const anchorX = getHeroAnchorX(heroId, clip);
      const drawX = -drawW * anchorX;
      const drawY = -drawH + 5;

      drawPixelSprite(ctx, spriteImg, drawX, drawY, drawW, drawH, hitFlash > 0);
    } else {
      ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(-18, -64, 36, 64, 12);
      ctx.fill();
    }
  }

  ctx.restore();
}

function resolveEnemyClipAndSuffix(
  enemy: Enemy,
  time: number,
  isWalking: boolean
): { clip: EnemyClipName; suffix: string } {
  const kind = enemy.kind as Exclude<EnemyKind, 'boss'>;
  const clips = ENEMY_CLIPS[kind];

  if (enemy.attackLungeTimer > 0 && clips.attack) {
    const progress = 1 - Math.min(1, enemy.attackLungeTimer / 0.24);
    return { clip: 'attack', suffix: pickProgressFrame(clips.attack, progress) };
  }

  if (enemy.hitFlashTimer > 0.04 && clips.hit) {
    return { clip: 'hit', suffix: pickLoopFrame(clips.hit, time, 10, enemy.id) };
  }

  if (
    enemy.kind === 'shaman' &&
    enemy.healCooldown !== undefined &&
    (enemy.healCooldown <= 0.65 || enemy.healCooldown >= 2.75) &&
    clips.heal
  ) {
    return { clip: 'heal', suffix: pickLoopFrame(clips.heal, time, 7, enemy.id) };
  }

  if (enemy.attackTimer <= 0.45 && enemy.attackTimer > 0 && clips.telegraph) {
    const progress = 1 - enemy.attackTimer / 0.45;
    return { clip: 'telegraph', suffix: pickProgressFrame(clips.telegraph, progress) };
  }

  if (enemy.kind === 'archer' && enemy.attackTimer <= 0.65 && clips.move) {
    return { clip: 'move', suffix: pickProgressFrame(clips.move, 1 - enemy.attackTimer / 0.65) };
  }

  if (enemy.kind === 'shieldbearer' && !isWalking && enemy.shield > 0 && clips.move) {
    return { clip: 'move', suffix: pickLoopFrame(clips.move, time, 4, enemy.id) };
  }

  if (isWalking && clips.move) {
    return { clip: 'move', suffix: pickLoopFrame(clips.move, time, 7.5, enemy.id) };
  }

  const idleFrames = clips.idle ?? ['idle'];
  return { clip: 'idle', suffix: pickLoopFrame(idleFrames, time, 4.5, enemy.id) };
}

function resolveBossClipAndSuffix(
  enemy: Enemy,
  chapterId: ChapterId,
  time: number,
  isWalking: boolean
): { clip: BossClipName; suffix: string } {
  const clips = BOSS_CLIPS[chapterId];
  if (enemy.attackLungeTimer > 0) {
    const progress = 1 - Math.min(1, enemy.attackLungeTimer / 0.24);
    return { clip: 'attack', suffix: pickProgressFrame(clips.attack, progress) };
  }
  if (enemy.attackTimer <= 0.62) {
    const progress = 1 - Math.max(0, enemy.attackTimer) / 0.62;
    return { clip: 'telegraph', suffix: pickProgressFrame(clips.telegraph, progress) };
  }
  if (isWalking && clips.move.length > 0) {
    return { clip: 'move', suffix: pickLoopFrame(clips.move, time, 6, enemy.id) };
  }
  return { clip: 'idle', suffix: pickLoopFrame(clips.idle, time, 4.5, enemy.id) };
}

function getEnemyAnchorX(
  enemy: Enemy,
  clip: EnemyClipName | BossClipName,
  chapterId: ChapterId
): number {
  if (enemy.isBoss) {
    if (chapterId === 2 && clip === 'attack') return 0.78;
    if (chapterId === 4 && clip === 'attack') return 0.62;
    if (chapterId === 1 && clip === 'telegraph') return 0.44;
    return 0.5;
  }

  if (clip === 'attack') {
    if (enemy.kind === 'archer') return 0.62;
    if (enemy.kind === 'dark_knight') return 0.62;
    if (enemy.kind === 'slime') return 0.58;
    if (enemy.kind === 'shieldbearer') return 0.56;
  }

  return 0.5;
}

export function drawDyingEnemy(ctx: CanvasRenderingContext2D, dying: DyingEnemy): void {
  const progress = Math.min(1, dying.timer / Math.max(0.01, dying.maxTimer));
  const alpha = progress < 0.45 ? 1 : Math.max(0, 1 - (progress - 0.45) / 0.55);
  const groundLocalY = dying.radius;
  const spec = dying.isBoss
    ? getBossSpriteSheet(dying.chapterId, dying.bossVariant)
    : ENEMY_SPRITE_SHEETS[dying.kind as Exclude<EnemyKind, 'boss'>];

  ctx.save();
  ctx.translate(dying.x, dying.y + (dying.isBoss ? progress * 6 : 0));
  ctx.globalAlpha = alpha;
  drawRoundedShadow(ctx, 0, groundLocalY, dying.radius * 0.9, 6);

  const deathCol = 3 + Math.min(2, Math.floor(progress * 3));
  const drewSheet = drawSpriteSheetFrame(ctx, spec, 4, deathCol, 0, groundLocalY + 3, 1, false, 1);

  if (!drewSheet) {
    const hasLegacy = dying.isBoss
      ? dying.bossVariant !== 'boiuna'
      : Boolean(ENEMY_CLIPS[dying.kind as Exclude<EnemyKind, 'boss'>]?.idle?.length);
    if (hasLegacy) {
      const spriteUrl = dying.isBoss
        ? getBossSpriteUrl(dying.chapterId, 'telegraph')
        : getEnemySpriteUrl(dying.kind as Exclude<EnemyKind, 'boss'>, 'defeat');
      const spriteImg = getCachedImage(spriteUrl);
      if (spriteImg) {
        const pxScale = ENEMY_PX_SCALE[dying.kind];
        const drawW = spriteImg.naturalWidth * pxScale;
        const drawH = spriteImg.naturalHeight * pxScale;
        drawPixelSprite(ctx, spriteImg, -drawW * 0.5, groundLocalY + 5 - drawH, drawW, drawH, false);
      }
    }
  }
  ctx.restore();
}

export function drawStylizedEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  time: number,
  chapterId: ChapterId = 1,
  heroStopOrigin = 146,
  colorblindMode = false,
  hpBarYOffset = 0
): void {
  const lunge =
    enemy.attackLungeTimer > 0
      ? -Math.sin((enemy.attackLungeTimer / ATTACK_ANIM_DURATION) * Math.PI) * 11
      : 0;
  const isWalking =
    enemy.combatState === 'MOVE' || enemy.x > heroStopOrigin + enemy.range + 2;
  const isTelegraphing =
    enemy.combatState === 'TELEGRAPH' || Boolean(enemy.telegraphedSpecialReady);
  const sheetSpec = enemy.isBoss
    ? getBossSpriteSheet(chapterId, enemy.bossVariant)
    : ENEMY_SPRITE_SHEETS[enemy.kind as Exclude<EnemyKind, 'boss'>];
  const sheetImg = getSheetImage(sheetSpec.url);
  const hasSheet = sheetImg !== null;
  const bob =
    !isWalking && enemy.attackLungeTimer <= 0 && !isTelegraphing
      ? Math.sin(time * 4.6 + enemy.id) * (hasSheet ? 0.7 : 1.4)
      : 0;
  const cx = enemy.x + lunge;
  const cy = enemy.y + bob;
  const flash = enemy.hitFlashTimer > 0;
  const groundLocalY = enemy.radius - bob;

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle grounded mossy stone pedestal aligned strictly to fixed horizontal GROUND_Y
  const ePedRx = enemy.isBoss ? enemy.radius * 1.32 : enemy.radius * 1.05;
  const ePedRy = enemy.isBoss ? 10 : 7;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
  ctx.beginPath();
  ctx.ellipse(0, groundLocalY + 5, ePedRx + 3, ePedRy + 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = getEnemyPedestalGradient(ctx, groundLocalY);
  ctx.beginPath();
  ctx.ellipse(0, groundLocalY + 2, ePedRx, ePedRy, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = enemy.isBoss ? 'rgba(245, 158, 11, 0.5)' : 'rgba(134, 160, 118, 0.34)';
  ctx.lineWidth = enemy.isBoss ? 1.8 : 1.2;
  ctx.stroke();
  ctx.restore();

  if (isTelegraphing) {
    const tPulse = 0.45 + 0.35 * Math.sin(time * 16);
    ctx.save();
    ctx.strokeStyle = `rgba(251, 113, 133, ${tPulse})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, groundLocalY + 2, ePedRx + 6, ePedRy + 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (enemy.isBoss) {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, groundLocalY + 1, enemy.radius * 1.35, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hasSheet) drawCharacterGlow(ctx, enemy.accentColor, enemy.radius * 1.7, 0.08);

  let spriteTopY = -enemy.radius;
  let drewSheet = false;

  if (hasSheet) {
    let row = 0;
    let col = (Math.max(0, time * SPRITE_ROW_FPS.idle + enemy.id)) % 6;

    if (enemy.attackLungeTimer > 0) {
      row = 2;
      const progress = 1 - Math.min(1, enemy.attackLungeTimer / ATTACK_ANIM_DURATION);
      col = Math.min(5, Math.floor(progress * ATTACK_ANIM_FRAMES));
    } else if (enemy.hitFlashTimer > 0.04) {
      row = 4;
      col = Math.floor(Math.max(0, time * 12)) % 3;
    } else if (isTelegraphing) {
      row = 3;
      col = 2 + (Math.floor(Math.max(0, time * 5)) % 2);
    } else if (
      (enemy.kind === 'shaman' || enemy.kind === 'cumadre_fulozinha') &&
      enemy.healCooldown !== undefined &&
      (enemy.healCooldown <= 0.65 || enemy.healCooldown >= 2.75)
    ) {
      row = 3;
      col = 2 + (Math.floor(Math.max(0, time * SPRITE_ROW_FPS.defend)) % 4);
    } else if (isWalking) {
      row = 1;
      col = Math.floor(Math.max(0, time * SPRITE_ROW_FPS.walk + enemy.id)) % 6;
    }

    const estDrawH = sheetSpec.frameH * sheetSpec.displayScale;
    spriteTopY = groundLocalY + 3 - estDrawH;

    if (enemy.isRolling) {
      ctx.save();
      ctx.translate(0, -enemy.radius * 0.15);
      ctx.rotate(-(enemy.rollAngle ?? 0));
      drewSheet = drawSpriteSheetFrame(
        ctx,
        sheetSpec,
        1,
        col,
        0,
        0,
        1,
        flash,
        1,
        true,
        sheetImg
      );
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, -enemy.radius * 0.15, enemy.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else {
      drewSheet = drawSpriteSheetFrame(
        ctx,
        sheetSpec,
        row,
        col,
        0,
        groundLocalY + 3,
        1,
        flash,
        1,
        false,
        sheetImg,
        row === 0
      );
    }
  }

  if (!drewSheet) {
    const hasLegacy = enemy.isBoss
      ? enemy.bossVariant !== 'boiuna'
      : Boolean(ENEMY_CLIPS[enemy.kind as Exclude<EnemyKind, 'boss'>]?.idle?.length);
    const resolved = hasLegacy
      ? enemy.isBoss
        ? resolveBossClipAndSuffix(enemy, chapterId, time, isWalking)
        : resolveEnemyClipAndSuffix(enemy, time, isWalking)
      : null;

    const spriteImg = resolved
      ? getCachedImage(
          enemy.isBoss
            ? getBossSpriteUrl(chapterId, resolved.suffix)
            : getEnemySpriteUrl(enemy.kind as Exclude<EnemyKind, 'boss'>, resolved.suffix)
        ) ??
        getCachedImage(
          enemy.isBoss
            ? getBossSpriteUrl(chapterId, 'idle')
            : getEnemySpriteUrl(enemy.kind as Exclude<EnemyKind, 'boss'>, 'idle')
        )
      : null;

    if (spriteImg && resolved) {
      const pxScale = ENEMY_PX_SCALE[enemy.kind];
      const drawW = spriteImg.naturalWidth * pxScale;
      const drawH = spriteImg.naturalHeight * pxScale;
      const anchorX = getEnemyAnchorX(enemy, resolved.clip, chapterId);
      const drawX = -drawW * anchorX;
      const drawY = groundLocalY + 5 - drawH;
      spriteTopY = drawY;

      if (enemy.isRolling) {
        ctx.save();
        ctx.translate(0, -enemy.radius * 0.15);
        ctx.rotate(-(enemy.rollAngle ?? 0));
        drawPixelSprite(ctx, spriteImg, -drawW * 0.5, -drawH * 0.5, drawW, drawH, flash);
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, -enemy.radius * 0.15, enemy.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        drawPixelSprite(ctx, spriteImg, drawX, drawY, drawW, drawH, flash);
      }
    } else {
      ctx.fillStyle = flash ? '#ffffff' : enemy.color;
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (enemy.poisonTimer > 0) {
    ctx.strokeStyle = colorblindMode ? '#e2e8f0' : 'rgba(163, 230, 53, 0.88)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(0, groundLocalY, enemy.radius + 8, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (enemy.turnAnimPhase === undefined && enemy.attackTimer <= 0.38 && enemy.attackTimer > 0) {
    ctx.strokeStyle = colorblindMode ? '#fef08a' : '#f59e0b';
    ctx.lineWidth = colorblindMode ? 2.8 : 2.2;
    if (colorblindMode) {
      ctx.setLineDash([5, 3]);
    }
    ctx.beginPath();
    ctx.ellipse(
      0,
      groundLocalY,
      enemy.radius + 6,
      8,
      0,
      0,
      Math.PI * 2 * (1 - enemy.attackTimer / 0.38)
    );
    ctx.stroke();
    ctx.setLineDash([]);

    if (colorblindMode) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(0, spriteTopY - 22);
      ctx.lineTo(5, spriteTopY - 17);
      ctx.lineTo(0, spriteTopY - 12);
      ctx.lineTo(-5, spriteTopY - 17);
      ctx.closePath();
      ctx.fill();
    }
  }

  void spriteTopY;
  // Grounded HP, Shield & Status row below enemy pedestal
  const barW = enemy.isBoss ? 104 : 78;
  const barH = enemy.isBoss ? 12 : 10;
  const barX = -barW / 2;
  const barY = groundLocalY + 13 + hpBarYOffset;
  const ratio = Math.max(0, Math.min(1, enemy.hp / Math.max(1, enemy.maxHp)));

  ctx.save();
  ctx.fillStyle = 'rgba(11, 14, 20, 0.95)';
  ctx.fillRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3);
  ctx.strokeStyle = enemy.isBoss ? '#f59e0b' : '#5c4328';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3);

  ctx.fillStyle = enemy.isBoss ? '#f59e0b' : colorblindMode ? '#ea580c' : '#dc2626';
  ctx.fillRect(barX, barY, Math.max(2, barW * ratio), barH);

  const hpText = enemy.isBoss
    ? `HP ${Math.ceil(enemy.hp)}/${enemy.maxHp}`
    : `${Math.ceil(enemy.hp)} / ${enemy.maxHp}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${enemy.isBoss ? 9 : 8.5}px "JetBrains Mono", monospace`;
  ctx.fillStyle = '#0b0e14';
  ctx.fillText(hpText, 0.8, barY + barH / 2 + 0.8);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(hpText, 0, barY + barH / 2 + 0.2);

  let statusY = barY + barH + 7;
  if (enemy.shield > 0 && enemy.maxShield > 0) {
    const shBarY = barY + barH + 2;
    const shBarH = 7;
    const shRatio = Math.max(0, Math.min(1, enemy.shield / enemy.maxShield));
    const shW = Math.max(2, barW * shRatio);

    ctx.fillStyle = 'rgba(11, 14, 20, 0.95)';
    ctx.fillRect(barX - 1, shBarY - 1, barW + 2, shBarH + 2);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX - 1, shBarY - 1, barW + 2, shBarH + 2);

    ctx.fillStyle = colorblindMode ? '#e0f2fe' : '#38bdf8';
    ctx.fillRect(barX, shBarY, shW, shBarH);
    if (colorblindMode && shW >= 6) {
      ctx.strokeStyle = '#0b0e14';
      ctx.lineWidth = 1;
      for (let hx = barX + 3; hx < barX + shW - 1; hx += 5) {
        ctx.beginPath();
        ctx.moveTo(hx, shBarY);
        ctx.lineTo(hx - 2, shBarY + shBarH);
        ctx.stroke();
      }
    }

    const shText = `${Math.ceil(enemy.shield)}`;
    ctx.font = '800 7.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#0b0e14';
    ctx.fillText(shText, 0.7, shBarY + shBarH / 2 + 0.7);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(shText, 0, shBarY + shBarH / 2 + 0.2);

    statusY = shBarY + shBarH + 7;
  }

  // Micro status row (element pip + active DoT/CC tokens)
  const chips: Array<{ text: string; color: string; bg: string }> = [];
  if (enemy.poisonTimer > 0) {
    chips.push({
      text: `☠${Math.max(1, enemy.poisonStacks || 1)}`,
      color: '#bef264',
      bg: 'rgba(26, 46, 5, 0.92)',
    });
  }
  if (enemy.slowTimer > 0 || enemy.stunTimer > 0) {
    chips.push({
      text: '❄',
      color: '#bae6fd',
      bg: 'rgba(8, 47, 73, 0.92)',
    });
  }
  if (enemy.abyssMark > 0) {
    chips.push({
      text: `◎${enemy.abyssMark}`,
      color: '#5eead4',
      bg: 'rgba(19, 78, 74, 0.92)',
    });
  }

  const elemColor = ELEM_COLOR_MAP[enemy.element ?? 'terra'] ?? '#d97706';
  const chipFont = '800 8px "JetBrains Mono", monospace';
  ctx.font = chipFont;
  let totalStatusW = 10;
  const chipWidths = chips.map(
    (c) => Math.max(16, Math.ceil(measureTextCached(ctx, chipFont, c.text)) + 8)
  );
  for (const cw of chipWidths) totalStatusW += cw + 3;

  let sx = -totalStatusW / 2;
  ctx.fillStyle = 'rgba(11, 14, 20, 0.9)';
  ctx.beginPath();
  ctx.arc(sx + 5, statusY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = elemColor;
  ctx.beginPath();
  ctx.arc(sx + 5, statusY, 2.8, 0, Math.PI * 2);
  ctx.fill();
  sx += 13;

  for (let i = 0; i < chips.length; i++) {
    const c = chips[i];
    const cw = chipWidths[i];
    ctx.fillStyle = c.bg;
    ctx.fillRect(sx, statusY - 5, cw, 10);
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(sx, statusY - 5, cw, 10);
    ctx.fillStyle = c.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.text, sx + cw / 2, statusY + 0.4);
    sx += cw + 3;
  }
  ctx.restore();

  ctx.restore();
}
