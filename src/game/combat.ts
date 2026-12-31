import {
  ASCENSION_DEFS,
  ELEMENTAL_REACTIONS,
  HEROES,
  HERO_TACTICAL_PROFILES,
  createSummonedEnemy,
  generateWaveEnemies,
  getActiveSynergies,
  getElementalMultiplier,
  getWaveAnomaly,
  getWaveReinforcements,
} from './data';
import { evaluateWaveDirector, type DirectorAssessment } from './director';
import { sound } from './sound';
import { ATTACK_ANIM_DURATION, ATTACK_DAMAGE_FRAME, SPRITE_ROW_FPS } from './sprites';
import type {
  BossBeam,
  BossVariant,
  CardCategory,
  ChapterDef,
  ChapterId,
  DyingEnemy,
  ElementId,
  ElementalReactionId,
  Enemy,
  EnemyKind,
  EnemyProjectileVfx,
  FloatingText,
  FlyingLootBall,
  FusionId,
  GroundHazard,
  HealBeam,
  HeroAfterimage,
  HeroId,
  HeroTurnAction,
  ImpactVfx,
  LightningArc,
  OathId,
  Particle,
  Projectile,
  RunDirectorMemory,
  RunHeroStats,
  RunTelemetry,
  Shockwave,
  TrailModifierId,
  TurnPhase,
  VfxStripKey,
  WaveAnomalyDef,
  WaveWindowEntry,
} from './types';

export const ARENA_WIDTH = 820;
export const ARENA_HEIGHT = 420;
export const GROUND_Y = 336;
export const TILE_COUNT = 6;
export const TILE_START_X = 124;
export const TILE_SPACING = 108;

export function tileToX(tile: number): number {
  return TILE_START_X + clamp(Math.round(tile), 0, TILE_COUNT - 1) * TILE_SPACING;
}

export function xToTile(x: number): number {
  return clamp(Math.round((x - TILE_START_X) / TILE_SPACING), 0, TILE_COUNT - 1);
}

export const HERO_X = tileToX(0);
export const HERO_MIN_X = 56;
export const HERO_MAX_X = ARENA_WIDTH - 190;
export const HERO_MOVE_SPEED = 215;
export const HERO_RADIUS = 24;
export const HERO_HURTBOX_RADIUS = 22;
export const CUP_HUD_X = ARENA_WIDTH - 36;
export const CUP_HUD_Y = 175;
/** Radius (px) of the boss Ancestral Slam impact zone */
export const BOSS_SLAM_RADIUS = 128;
export const BOSS_PILLAR_SPACING = 115;
export const BOSS_PILLAR_RADIUS = 56;

// v10.1 Golpes Pesados: inimigos comuns telegrafam um golpe forte a cada N ataques
// normais. O turno de preparação não causa dano, então a média de dano por turno
// segue igual — o que muda é que agora existe um momento certo para DEFENDER.
const HEAVY_ATTACKS: Partial<Record<EnemyKind, { every: number; mult: number; name: string }>> = {
  archer: { every: 2, mult: 2.0, name: 'Flecha Espectral' },
  brute: { every: 1, mult: 2.0, name: 'Golpe Sísmico' },
  necromancer: { every: 2, mult: 1.8, name: 'Sussurro Fúnebre' },
  dark_knight: { every: 1, mult: 2.0, name: 'Corte Ígneo' },
  caboclo_dagua: { every: 2, mult: 1.75, name: 'Arpão da Correnteza' },
  mao_de_cabelo: { every: 2, mult: 1.8, name: 'Garra do Pesadelo' },
  besta_fera: { every: 1, mult: 1.9, name: 'Galope Infernal' },
  salamandra_brasa: { every: 2, mult: 1.85, name: 'Bola de Magma' },
  golem_quartzo: { every: 1, mult: 2.0, name: 'Abalo de Quartzo' },
};

function getHeavyAttack(enemy: Enemy): { every: number; mult: number; name: string } | undefined {
  return enemy.isBoss ? undefined : HEAVY_ATTACKS[enemy.kind];
}

export function getBossPillarCount(bossPhase: 1 | 2): number {
  return bossPhase === 2 ? 3 : 2;
}

export function getBossPillarPositions(targetX: number, count: number): number[] {
  const safeCount = Math.max(1, count);
  const startX = targetX - ((safeCount - 1) * BOSS_PILLAR_SPACING) / 2;
  const positions: number[] = [];
  for (let i = 0; i < safeCount; i++) {
    const px = Math.round(clamp(startX + i * BOSS_PILLAR_SPACING, 72, ARENA_WIDTH - 72));
    if (!positions.some((existing) => Math.abs(existing - px) < 24)) {
      positions.push(px);
    }
  }
  return positions;
}

export interface BattleInput {
  left?: boolean;
  right?: boolean;
  dodge?: boolean;
  autoMove?: boolean;
  ultimate?: boolean;
  autoTurn?: boolean;
  manualTurn?: boolean;
}

export interface BattleState {
  wave: number;
  chapter: ChapterDef;
  heroStats: RunHeroStats;
  activeSynergies: CardCategory[];
  heroX: number;
  heroVx: number;
  heroDodgeTimer: number;
  heroDodgeCooldown: number;
  heroInvulnTimer: number;
  dodgeBufferTimer: number;
  ultBufferTimer: number;
  waveElapsed: number;
  hpAtWaveStart: number;
  onboarding: {
    moved: boolean;
    dodged: boolean;
    ulted: boolean;
  };
  autoEvadeTimer: number;
  ultNoTargetTimer: number;
  director: DirectorAssessment;
  anomaly: WaveAnomalyDef | null;
  isBossWave: boolean;
  heroAttackTimer: number;
  heroAttackCount: number;
  defenseRegenTimer: number;
  heroLungeTimer: number;
  heroHitFlashTimer: number;
  heroSpecialTimer: number;
  hitStopTimer: number;
  trauma: number;
  ultimateFlashTimer: number;
  ultimateCutInTimer: number;
  ultimateCutInHeroId: HeroId;
  ultimateCutInName: string;
  bossCutInTimer: number;
  bossCutInBossName: string;
  bossCutInTitle: string;
  bossCutInChapterId: ChapterId;
  bossCutInVariant?: BossVariant;
  enemies: Enemy[];
  dyingEnemies: DyingEnemy[];
  totalEnemiesInWave: number;
  defeatedCount: number;
  projectiles: Projectile[];
  flyingBalls: FlyingLootBall[];
  lightningArcs: LightningArc[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  healBeams: HealBeam[];
  bossBeams: BossBeam[];
  shockwaves: Shockwave[];
  impactVfx: ImpactVfx[];
  groundHazards: GroundHazard[];
  activeTrail?: TrailModifierId;
  afterimages: HeroAfterimage[];
  telemetry: RunTelemetry;
  goldEarned: number;
  ballsEarned: number;
  outcome: 'ongoing' | 'won' | 'lost';
  endDelayTimer: number;
  nextId: number;
  muralhaShockCooldown: number;
  tidalWaveTimer: number;
  // v10.0 Turn-Based State Machine
  turnPhase: TurnPhase;
  turnNumber: number;
  turnBannerText: string;
  turnBeatTimer: number;
  focusedEnemyId: number | null;
  enemyTurnQueue: number[];
  activeEnemyId: number | null;
  heroGuarding: boolean;
  /**
   * v10.2: origem da guarda. 'command' = DEFENDER decidido (jogador ou piloto),
   * habilita Bloqueio Perfeito; 'march' = guarda de avanço, só bloqueio comum.
   */
  heroGuardKind: 'command' | 'march' | null;
  heroActionTimer: number;
  guardCooldownTurns: number;
  heroAttackAnimTimer: number;
  pendingHeroAttack: boolean;
  heroGuardAnimTime: number;
  heroDeathAnimTime: number;
  heroTile: number;
  heroTargetTile: number;
  heroMovingToTile: boolean;
  /** v10.1: alvo do ATACAR manual quando foi preciso avançar (mantém o foco ao chegar) */
  heroAdvanceFocusId: number | null;
  /** v10.2: true quando o jogador escolheu o alvo (toque/setas) — o piloto respeita por um turno */
  focusPinned?: boolean;
  /** v10.2: defesas seguidas do piloto do Auto-Turno (zera quando ele ataca/avança/usa Supremo) */
  pilotGuardStreak: number;
  heroAdvancedThisTurn?: boolean;
  resolvingReaction?: boolean;
  pendingHeroStrikes: number;
  heroStrikeIndex: number;
  heroStrikeTotal: number;
  reinforcementQueue: Exclude<EnemyKind, 'boss'>[];
  reinforcementsTriggered: boolean;
  mulaChargeBonusReady?: number;
  botoCritBallsThisWave?: number;
  poisonedEnemiesInWave?: number;
}

export function mitigateDamageByArmor(raw: number, armor: number): number {
  const safeRaw = Math.max(1, raw);
  const safeArmor = Math.max(0, armor);
  const reduction = Math.min(0.65, safeArmor / (safeArmor + 28));
  return Math.max(2, Math.round(safeRaw * (1 - reduction)));
}

export function getMaxHeroShield(stats: RunHeroStats): number {
  return Math.max(40, Math.round(stats.maxHp * 0.65), Math.round(stats.waveShield * 1.5));
}

const piercedEnemiesMap = new WeakMap<Projectile, Set<number>>();
const collidedThisKnockback = new WeakSet<Enemy>();

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Distância do centro do Guardião até onde um projétil dele ainda conta como
 * saindo do corpo (bocal fica a 22–28 px; folga cobre o primeiro passo em dt alto).
 */
const HERO_PROJECTILE_BODY_RANGE = 110;

/**
 * Colisão do segmento A→B com o círculo (cx, cy, r). Devolve o parâmetro t
 * [0..1] do ponto do segmento mais próximo do centro quando há contato, ou -1.
 * Varrer o segmento (e não só a posição nova) impede que projéteis rápidos
 * atravessem inimigos entre dois passos de simulação.
 */
function segmentCircleHit(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  r: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) t = clamp(((cx - ax) * dx + (cy - ay) * dy) / lenSq, 0, 1);
  const px = ax + t * dx - cx;
  const py = ay + t * dy - cy;
  return px * px + py * py <= r * r ? t : -1;
}

function hasFusion(state: BattleState, id: FusionId): boolean {
  return (state.heroStats.activeFusions ?? []).includes(id);
}

function getEffectiveHeroAtk(stats: RunHeroStats): number {
  const shieldBonus =
    stats.shieldToAtkRatio > 0 ? Math.round(stats.shield * stats.shieldToAtkRatio) : 0;
  const base = stats.atk + shieldBonus;
  const farturaMult = (stats.activeFusions ?? []).includes('fusion_calice_fartura') ? 1.12 : 1;
  const missingPct =
    stats.heroId === 'lobisomem'
      ? Math.max(0, Math.min(1, 1 - stats.hp / Math.max(1, stats.maxHp)))
      : 0;
  const lunarMult = 1 + missingPct * 0.3;
  return Math.round(base * farturaMult * lunarMult);
}

function getEnemyTileProfile(
  enemy: Enemy,
  oaths: OathId[] = []
): { moveTiles: number; rangeTiles: number } {
  if (enemy.isBoss) {
    return { moveTiles: 1, rangeTiles: 2 };
  }
  if (enemy.kind === 'archer' || enemy.kind === 'necromancer' || enemy.kind === 'shaman') {
    return { moveTiles: 1, rangeTiles: 5 };
  }
  if (enemy.kind === 'romaozinho') {
    return { moveTiles: 2, rangeTiles: 4 };
  }
  if (enemy.kind === 'salamandra_brasa' || enemy.kind === 'cumadre_fulozinha') {
    return { moveTiles: 1, rangeTiles: 3 };
  }
  if (enemy.kind === 'caboclo_dagua' || enemy.kind === 'mao_de_cabelo') {
    return { moveTiles: 1, rangeTiles: 2 };
  }
  if (enemy.kind === 'saci_dourado') {
    return { moveTiles: 2, rangeTiles: 2 };
  }
  if (
    enemy.kind === 'shieldbearer' ||
    enemy.kind === 'besta_fera' ||
    enemy.kind === 'piranha_fantasma'
  ) {
    return { moveTiles: 2, rangeTiles: 1 };
  }
  if (enemy.kind === 'goblin') {
    return { moveTiles: oaths.includes('swift_horde') ? 2 : 1, rangeTiles: 1 };
  }
  return { moveTiles: 1, rangeTiles: 1 };
}

function getEnemyStartingTiles(count: number): number[] {
  if (count <= 1) return [4];
  if (count === 2) return [3, 4];
  if (count === 3) return [3, 4, 5];
  if (count === 4) return [3, 4, 4, 5];
  const base = [3, 3, 4, 4, 5];
  while (base.length < count) base.push(5);
  return base.slice(0, count);
}

function rebalanceEnemyTileOffsets(enemies: Enemy[]): void {
  const byTile = new Map<number, Enemy[]>();
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const t = clamp(Math.round(e.tile ?? xToTile(e.x)), 0, TILE_COUNT - 1);
    e.tile = t;
    const list = byTile.get(t) ?? [];
    list.push(e);
    byTile.set(t, list);
  }
  for (const [tile, group] of byTile.entries()) {
    const center = tileToX(tile);
    if (group.length === 1) {
      group[0].homeX = center;
    } else {
      group.sort((a, b) => a.id - b.id);
      const spread = group.length === 2 ? 20 : 16;
      for (let i = 0; i < group.length; i++) {
        const offset = (i - (group.length - 1) / 2) * spread * 1.4;
        group[i].homeX = Math.round(clamp(center + offset, 72, ARENA_WIDTH - 48));
      }
    }
  }
}

function assignTurnSlots(enemies: Enemy[], snapToHome = false, oaths: OathId[] = []): void {
  const frontlineKinds = new Set([
    'shieldbearer',
    'brute',
    'goblin',
    'slime',
    'dark_knight',
    'golem_quartzo',
    'besta_fera',
    'piranha_fantasma',
  ]);
  const ordered = [...enemies].sort((a, b) => {
    if (a.isBoss !== b.isBoss) return a.isBoss ? 1 : -1;
    const aFront = frontlineKinds.has(a.kind) ? 0 : 1;
    const bFront = frontlineKinds.has(b.kind) ? 0 : 1;
    if (aFront !== bFront) return aFront - bFront;
    return a.id - b.id;
  });
  const tiles = getEnemyStartingTiles(ordered.length);
  for (let i = 0; i < ordered.length; i++) {
    const e = ordered[i];
    const profile = getEnemyTileProfile(e, oaths);
    e.moveTiles = profile.moveTiles;
    e.rangeTiles = profile.rangeTiles;
    e.tile = tiles[i];
    e.turnAnimPhase = e.turnAnimPhase ?? 'idle';
    e.turnAnimTimer = e.turnAnimTimer ?? 0;
  }
  rebalanceEnemyTileOffsets(ordered);
  for (let i = 0; i < ordered.length; i++) {
    const e = ordered[i];
    const targetX = e.homeX ?? tileToX(e.tile ?? 4);
    if (snapToHome) {
      e.x = targetX;
    } else if (e.x > targetX + 210) {
      e.x = targetX + 190 + (i % 3) * 18;
    }
  }
}

function refreshEnemyIntents(state: BattleState): void {
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    if (e.stunTimer > 0) {
      e.intentKind = 'stunned';
      e.intentValue = 0;
      e.intentSubLabel = 'Atordoado';
      e.intentLabel = 'Atordoado';
      continue;
    }
    const heavy = getHeavyAttack(e);
    if (heavy && e.heavyReady) {
      e.intentKind = 'special_ready';
      e.intentValue = Math.round(e.atk * heavy.mult);
      e.intentSubLabel = heavy.name;
      e.intentLabel = 'PESADO';
      continue;
    }
    const eTile = e.tile ?? xToTile(e.x);
    const tileDist = Math.abs(eTile - state.heroTile);
    const eMove = e.moveTiles ?? 1;
    const eRange = e.rangeTiles ?? 1;
    if (e.isBoss) {
      if (e.telegraphedSpecialReady) {
        e.intentKind = 'special_ready';
        if (e.specialKind === 'summon') {
          e.intentValue = undefined;
          e.intentSubLabel = 'Invocação';
        } else if (e.specialKind === 'rune_volley') {
          e.intentValue = Math.round(e.atk * 0.72) * (e.bossPhase === 2 ? 3 : 2);
          e.intentSubLabel = 'Rajada Rúnica';
        } else if (e.specialKind === 'cursed_pool') {
          e.intentValue = Math.round(e.atk * 1.4);
          e.intentSubLabel = 'Lavra Maldita';
        } else if (e.specialKind === 'fire_pillars') {
          e.intentValue = Math.round(e.atk * 1.45);
          e.intentSubLabel = 'Brasa';
        } else if (e.specialKind === 'hydro_beam') {
          e.intentValue = Math.round(e.atk * 1.45);
          e.intentSubLabel = 'Jato Abissal';
        } else if (e.specialKind === 'tidal_coil') {
          e.intentValue = Math.round(e.atk * 0.85);
          e.intentSubLabel = 'Couraça Fluvial';
        } else if (e.specialKind === 'spectral_hunt') {
          e.intentValue = Math.round(e.atk * 1.45);
          e.intentSubLabel = 'Caçada Espectral';
        } else {
          e.intentValue = Math.round(e.atk * 1.55);
          e.intentSubLabel = 'Golpe Especial';
        }
        e.intentLabel = 'ESPECIAL';
      } else if (e.specialCooldown <= 0) {
        e.intentKind = 'special_prep';
        e.intentValue = undefined;
        e.intentSubLabel = 'Preparando';
        e.intentLabel = 'PREPARA';
      } else if (tileDist > eRange) {
        e.intentKind = 'advance';
        e.intentValue = eMove;
        e.intentSubLabel = 'Avança 1 casa';
        e.intentLabel = 'AVANÇA';
      } else {
        e.intentKind = 'attack';
        e.intentValue = e.atk;
        e.intentSubLabel = 'Dano Previsto';
        e.intentLabel = `${e.atk}`;
      }
    } else if (e.kind === 'shaman') {
      const injured = mostInjuredAlly(state, e, 0.92);
      if (injured) {
        const healValue = supportHealAmount(e, injured, 0.18);
        e.intentKind = 'heal';
        e.intentValue = healValue;
        e.intentSubLabel = 'Cura Aliado';
        e.intentLabel = `+${healValue}`;
      } else {
        e.intentKind = 'ranged';
        e.intentValue = e.atk;
        e.intentSubLabel = 'Dano Mágico';
        e.intentLabel = `${e.atk}`;
      }
    } else if (e.kind === 'cumadre_fulozinha') {
      const injured = mostInjuredAlly(state, e, 0.88);
      if (injured) {
        e.intentKind = 'heal';
        e.intentValue = supportVineShield(e, injured);
        e.intentSubLabel = 'Barreira de Cipó';
        e.intentLabel = '+Escudo';
      } else if (tileDist <= eRange) {
        e.intentKind = 'ranged';
        e.intentValue = e.atk;
        e.intentSubLabel = 'Chicote de Cipó';
        e.intentLabel = `${e.atk}`;
      } else {
        e.intentKind = 'advance';
        e.intentValue = eMove;
        e.intentSubLabel = 'Avança 1 casa';
        e.intentLabel = 'AVANÇA';
      }
    } else if (e.kind === 'golem_quartzo') {
      if (tileDist <= eRange) {
        e.intentKind = 'shield_attack';
        e.intentValue = e.atk;
        e.intentSubLabel = 'Égide + Golpe';
        e.intentLabel = `${e.atk}`;
      } else {
        e.intentKind = 'advance';
        e.intentValue = eMove;
        e.intentSubLabel = 'Avança 1 casa';
        e.intentLabel = 'AVANÇA';
      }
    } else if (e.kind === 'besta_fera') {
      if (tileDist <= eMove + eRange) {
        e.intentKind = 'attack';
        e.intentValue = e.atk;
        e.intentSubLabel = 'Galope Ígneo';
        e.intentLabel = `${e.atk}`;
      } else {
        e.intentKind = 'advance';
        e.intentValue = eMove;
        e.intentSubLabel = `Galopa +${eMove} casas`;
        e.intentLabel = 'AVANÇA';
      }
    } else if (
      e.kind === 'caboclo_dagua' ||
      e.kind === 'mao_de_cabelo' ||
      e.kind === 'salamandra_brasa' ||
      e.kind === 'romaozinho' ||
      e.kind === 'saci_dourado'
    ) {
      if (tileDist <= eRange) {
        const subMap: Record<string, string> = {
          caboclo_dagua: "Arpão d'Água",
          mao_de_cabelo: 'Garra Sombria',
          salamandra_brasa: 'Bola de Fogo',
          romaozinho: 'Pedra Maldita',
          saci_dourado: 'Lufada Dourada',
        };
        e.intentKind = 'ranged';
        e.intentValue = e.atk;
        e.intentSubLabel = subMap[e.kind] ?? 'À Distância';
        e.intentLabel = `${e.atk}`;
      } else {
        e.intentKind = 'advance';
        e.intentValue = eMove;
        e.intentSubLabel = eMove > 1 ? `Avança ${eMove} casas` : 'Avança 1 casa';
        e.intentLabel = 'AVANÇA';
      }
    } else if (e.kind === 'shieldbearer') {
      if (tileDist <= eMove + eRange) {
        e.intentKind = 'shield_attack';
        e.intentValue = e.atk;
        e.intentSubLabel = 'Escudo + Golpe';
        e.intentLabel = `${e.atk}`;
      } else {
        e.intentKind = 'advance';
        e.intentValue = eMove;
        e.intentSubLabel = `Rola +${eMove} casas`;
        e.intentLabel = 'AVANÇA';
      }
    } else if (e.kind === 'archer' || e.kind === 'necromancer') {
      e.intentKind = 'ranged';
      e.intentValue = e.atk;
      e.intentSubLabel = 'À Distância';
      e.intentLabel = `${e.atk}`;
    } else if (tileDist > eRange) {
      e.intentKind = 'advance';
      e.intentValue = eMove;
      e.intentSubLabel = eMove > 1 ? `Avança ${eMove} casas` : 'Avança 1 casa';
      e.intentLabel = 'AVANÇA';
    } else {
      e.intentKind = 'attack';
      e.intentValue = e.atk;
      e.intentSubLabel = 'Dano Previsto';
      e.intentLabel = `${e.atk}`;
    }

    // Golpe pesado carregado: neste turno o inimigo só telegrafa (armHeavyAttack
    // gasta a ação dele sem causar dano). Anunciar "ataque" aqui induzia o
    // jogador a Defender num round em que nenhum golpe chega.
    if (
      heavy &&
      !e.heavyReady &&
      (e.heavyTurnCount ?? 0) >= heavy.every &&
      (e.intentKind === 'attack' || e.intentKind === 'ranged' || e.intentKind === 'shield_attack')
    ) {
      e.intentKind = 'special_prep';
      e.intentValue = Math.round(e.atk * heavy.mult);
      e.intentSubLabel = heavy.name;
      e.intentLabel = 'PREPARA';
    }
  }
}

function ensureFocusedEnemy(state: BattleState): void {
  const stillAlive = state.enemies.some((e) => e.id === state.focusedEnemyId && e.hp > 0);
  if (stillAlive) return;
  const front = state.enemies
    .filter((e) => e.hp > 0)
    .sort((a, b) => a.x - b.x)[0];
  state.focusedEnemyId = front ? front.id : null;
}

export function setFocusedEnemy(state: BattleState, enemyId: number): void {
  if (state.enemies.some((e) => e.id === enemyId && e.hp > 0)) {
    state.focusedEnemyId = enemyId;
    // Alvo escolhido pelo jogador: o piloto do Auto-Turno respeita por um turno.
    state.focusPinned = true;
  }
}

export function cycleFocusedEnemy(state: BattleState, dir: -1 | 1): void {
  const alive = state.enemies.filter((e) => e.hp > 0).sort((a, b) => a.x - b.x);
  if (alive.length === 0) {
    state.focusedEnemyId = null;
    return;
  }
  const idx = Math.max(0, alive.findIndex((e) => e.id === state.focusedEnemyId));
  const next = alive[(idx + dir + alive.length) % alive.length];
  state.focusedEnemyId = next.id;
  state.focusPinned = true;
}

function beginEnemyTurnQueue(state: BattleState): void {
  const queue = state.enemies
    .filter((e) => e.hp > 0)
    .sort((a, b) => a.x - b.x)
    .map((e) => e.id);
  state.enemyTurnQueue = queue;
  state.activeEnemyId = null;
  state.turnPhase = queue.length > 0 ? 'enemy_queue' : 'round_end';
  state.turnBeatTimer = 0.14;
  state.turnBannerText = `TURNO ${state.turnNumber} · INIMIGOS`;
}

export function createBattleState(
  wave: number,
  stats: RunHeroStats,
  chapter: ChapterDef,
  directorMemory?: RunDirectorMemory,
  dailySeed = 0,
  activeTrail?: TrailModifierId
): BattleState {
  const bonusStartUlt =
    (stats.runRelics?.includes('saci_pipe') ? 15 : 0) + (stats.nextWaveBonusUlt ?? 0);
  const heroDef = HEROES[stats.heroId];
  const preparedStats: RunHeroStats = {
    ...stats,
    moveTiles: Math.max(1, stats.moveTiles ?? heroDef.baseMoveTiles),
    attackRangeTiles: Math.max(1, stats.attackRangeTiles ?? heroDef.baseRangeTiles),
    hitsPerTurn: Math.max(1, stats.hitsPerTurn ?? heroDef.baseHitsPerTurn),
    shield: stats.waveShield,
    ultimateCharge: Math.min(100, stats.ultimateCharge + bonusStartUlt),
    nextWaveBonusUlt: 0,
    oaths: [...(stats.oaths ?? [])],
    acquiredSkills: { ...(stats.acquiredSkills ?? {}) },
    runRelics: [...(stats.runRelics ?? [])],
    dailyMutators: [...(stats.dailyMutators ?? [])],
    activeFusions: [...(stats.activeFusions ?? [])],
    dissonantCount: stats.dissonantCount ?? 0,
    corruptedMutationActive: Boolean(stats.corruptedMutationActive),
    audacityBonusActive: Boolean(stats.audacityBonusActive),
  };
  const mode = preparedStats.mode ?? 'campaign';
  if (activeTrail === 'safe_clearing' && preparedStats.hp < preparedStats.maxHp) {
    preparedStats.hp = Math.min(
      preparedStats.maxHp,
      preparedStats.hp + Math.round(preparedStats.maxHp * 0.22)
    );
  }
  const anomaly = getWaveAnomaly(wave, chapter.id, mode, dailySeed);
  if (anomaly?.id === 'pedra_afiar') {
    preparedStats.atk = Math.round(preparedStats.atk * 1.15);
  } else if (anomaly?.id === 'neblina_protetora') {
    preparedStats.waveShield += 20;
    preparedStats.shield += 20;
  }
  const director = evaluateWaveDirector(wave, chapter, preparedStats, directorMemory);
  const enemies = generateWaveEnemies(
    wave,
    ARENA_WIDTH,
    GROUND_Y,
    chapter,
    director,
    preparedStats.oaths,
    mode,
    preparedStats.dailyMutators,
    anomaly,
    preparedStats.ascensionLevel ?? 0
  );
  if (activeTrail === 'gold_ambush') {
    for (const e of enemies) {
      e.hp = Math.round(e.hp * 1.2);
      e.maxHp = e.hp;
      e.goldReward = Math.round(e.goldReward * 1.65);
    }
  } else if (activeTrail === 'chalice_nest') {
    for (const e of enemies) {
      e.atk = Math.round(e.atk * 1.15);
      e.ballReward += 1;
    }
  } else if (activeTrail === 'ancient_shrine') {
    for (const e of enemies) {
      e.hp = Math.round(e.hp * 1.2);
      e.maxHp = e.hp;
      e.atk = Math.round(e.atk * 1.1);
    }
  }
  assignTurnSlots(enemies, false, preparedStats.oaths);
  for (const e of enemies) {
    e.combatState = 'IDLE';
    if (e.isBoss) {
      e.specialCooldown = 1; // 1 normal attack turn, then telegraph, then unleash
      e.telegraphedSpecialReady = false;
    }
  }
  const activeSynergies = getActiveSynergies(preparedStats.acquiredSkills);
  const isBossWave = enemies.some((e) => e.isBoss);
  const firstEnemy = enemies[0];
  const reinforcementQueue = getWaveReinforcements(
    wave,
    chapter,
    mode,
    preparedStats.ascensionLevel ?? 0
  );

  const battleState: BattleState = {
    wave,
    chapter,
    heroStats: preparedStats,
    activeSynergies,
    heroX: HERO_X,
    heroVx: 0,
    heroDodgeTimer: 0,
    heroDodgeCooldown: 0,
    heroInvulnTimer: 0,
    dodgeBufferTimer: 0,
    ultBufferTimer: 0,
    waveElapsed: 0,
    hpAtWaveStart: preparedStats.hp,
    onboarding: {
      moved: false,
      dodged: false,
      ulted: false,
    },
    autoEvadeTimer: 0,
    ultNoTargetTimer: 0,
    director,
    anomaly,
    isBossWave,
    heroAttackTimer: 0.25,
    heroAttackCount: 0,
    defenseRegenTimer: 5.0,
    heroLungeTimer: 0,
    heroHitFlashTimer: 0,
    heroSpecialTimer: 0,
    hitStopTimer: 0,
    trauma: 0,
    ultimateFlashTimer: 0,
    ultimateCutInTimer: 0,
    ultimateCutInHeroId: preparedStats.heroId,
    ultimateCutInName: HEROES[preparedStats.heroId].ultimateName,
    bossCutInTimer: 0,
    bossCutInBossName: '',
    bossCutInTitle: '',
    bossCutInChapterId: chapter.id,
    bossCutInVariant: undefined,
    enemies,
    dyingEnemies: [],
    totalEnemiesInWave: enemies.length + reinforcementQueue.length,
    defeatedCount: 0,
    reinforcementQueue,
    reinforcementsTriggered: false,
    projectiles: [],
    flyingBalls: [],
    lightningArcs: [],
    particles: [],
    floatingTexts: [],
    healBeams: [],
    bossBeams: [],
    shockwaves: [],
    impactVfx: [],
    groundHazards: [],
    activeTrail,
    afterimages: [],
    telemetry: {
      totalDamageDealt: 0,
      highestCrit: 0,
      totalKills: 0,
      ultimatesUsed: 0,
      bestCupDrop: 0,
      dodgesPerformed: 0,
      durationSeconds: 0,
      bossesDefeated: 0,
      pulsesUsed: 0,
      maxSynergies: activeSynergies.length,
      goldenSpiritsSlain: 0,
      perfectBlocks: 0,
      reactionsTriggered: 0,
    },
    goldEarned: 0,
    ballsEarned: 0,
    outcome: 'ongoing',
    endDelayTimer: 0,
    nextId: 1000,
    muralhaShockCooldown: 0,
    tidalWaveTimer: 0,
    turnPhase: 'wave_intro',
    turnNumber: 1,
    turnBannerText: `TURNO 1 · ${HEROES[preparedStats.heroId].name.toUpperCase()}`,
    turnBeatTimer: 0.55,
    focusedEnemyId: firstEnemy ? firstEnemy.id : null,
    enemyTurnQueue: [],
    activeEnemyId: null,
    heroGuarding: false,
    heroGuardKind: null,
    heroActionTimer: 0,
    guardCooldownTurns: 0,
    heroAttackAnimTimer: 0,
    pendingHeroAttack: false,
    heroGuardAnimTime: 0,
    heroDeathAnimTime: 0,
    heroTile: 0,
    heroTargetTile: 0,
    heroMovingToTile: false,
    heroAdvanceFocusId: null,
    pilotGuardStreak: 0,
    resolvingReaction: false,
    pendingHeroStrikes: 0,
    heroStrikeIndex: 0,
    heroStrikeTotal: 0,
    mulaChargeBonusReady: 0,
    botoCritBallsThisWave: 0,
    poisonedEnemiesInWave: 0,
  };
  refreshEnemyIntents(battleState);
  return battleState;
}

const MAX_COMBAT_PARTICLES = 220;
const MAX_COMBAT_FLOATING_TEXTS = 40;
const MAX_COMBAT_SHOCKWAVES = 16;
const MAX_COMBAT_IMPACT_VFX = 24;
const MAX_COMBAT_AFTERIMAGES = 16;
const MAX_COMBAT_LIGHTNING_ARCS = 24;
const BOOMERANG_ARC_RADIUS_SQ = 110 * 110;
const BOOMERANG_CATCH_RADIUS_SQ = 24 * 24;

function removeSwapLast<T>(arr: T[], index: number): void {
  const last = arr.length - 1;
  if (index < last) {
    arr[index] = arr[last];
  }
  arr.pop();
}

function pushLightningArc(
  state: BattleState,
  arc: BattleState['lightningArcs'][number]
): void {
  if (state.lightningArcs.length >= MAX_COMBAT_LIGHTNING_ARCS) {
    let oldestIdx = 0;
    let minTimer = state.lightningArcs[0].timer;
    for (let i = 1; i < state.lightningArcs.length; i++) {
      if (state.lightningArcs[i].timer < minTimer) {
        minTimer = state.lightningArcs[i].timer;
        oldestIdx = i;
      }
    }
    state.lightningArcs[oldestIdx] = arc;
    return;
  }
  state.lightningArcs.push(arc);
}

function addTrauma(state: BattleState, amount: number): void {
  state.trauma = Math.min(1, state.trauma + amount);
}

function addFloatingText(
  state: BattleState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1
): void {
  let nearbyCount = 0;
  for (const ft of state.floatingTexts) {
    if (ft.life < 0.22 && Math.abs(ft.x - x) < 38 && Math.abs(ft.y - y) < 24) {
      nearbyCount += 1;
    }
  }
  const staggeredY = y - Math.min(4, nearbyCount) * 18;

  if (state.floatingTexts.length >= MAX_COMBAT_FLOATING_TEXTS) {
    state.floatingTexts.shift();
  }
  state.floatingTexts.push({
    id: state.nextId++,
    x: x + (Math.random() - 0.5) * 18,
    y: staggeredY,
    vy: -46,
    text,
    color,
    scale,
    life: 0,
    maxLife: 0.78,
  });
}

function spawnParticles(
  state: BattleState,
  x: number,
  y: number,
  color: string,
  count: number,
  speedScale = 1
): void {
  const allowed = Math.min(count, MAX_COMBAT_PARTICLES - state.particles.length);
  if (allowed <= 0) return;
  for (let i = 0; i < allowed; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (50 + Math.random() * 145) * speedScale;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 42,
      radius: 2 + Math.random() * 3.2,
      color,
      alpha: 1,
      life: 0,
      maxLife: 0.35 + Math.random() * 0.3,
    });
  }
}

function spawnShockwave(
  state: BattleState,
  x: number,
  y: number,
  maxRadius: number,
  color: string,
  lineWidth = 3,
  duration = 0.36
): void {
  const sw = {
    id: state.nextId++,
    x,
    y,
    radius: 10,
    maxRadius,
    color,
    lineWidth,
    timer: duration,
    maxTimer: duration,
  };
  if (state.shockwaves.length >= MAX_COMBAT_SHOCKWAVES) {
    let oldestIdx = 0;
    let minTimer = state.shockwaves[0].timer;
    for (let i = 1; i < state.shockwaves.length; i++) {
      if (state.shockwaves[i].timer < minTimer) {
        minTimer = state.shockwaves[i].timer;
        oldestIdx = i;
      }
    }
    state.shockwaves[oldestIdx] = sw;
    return;
  }
  state.shockwaves.push(sw);
}

function spawnImpactVfx(
  state: BattleState,
  stripKey: VfxStripKey,
  x: number,
  y: number,
  width: number,
  height: number,
  duration = 0.42,
  opts?: { additive?: boolean; anchorBottom?: boolean; flipX?: boolean }
): void {
  const safeDuration = Math.max(0.08, duration);
  if (state.impactVfx.length >= MAX_COMBAT_IMPACT_VFX) {
    state.impactVfx.shift();
  }
  state.impactVfx.push({
    id: state.nextId++,
    stripKey,
    x,
    y,
    width,
    height,
    timer: safeDuration,
    maxTimer: safeDuration,
    additive: opts?.additive,
    anchorBottom: opts?.anchorBottom,
    flipX: opts?.flipX,
  });
}

function spawnGroundHazard(
  state: BattleState,
  kind: GroundHazard['kind'],
  x: number,
  radius: number,
  dps: number,
  duration: number,
  hostile = false
): void {
  const clampedX = clamp(x, 40, ARENA_WIDTH - 24);
  const existing = state.groundHazards.find(
    (h) => h.kind === kind && Boolean(h.hostile) === hostile && Math.abs(h.x - clampedX) <= 32
  );
  if (existing) {
    existing.dps = Math.max(existing.dps, dps);
    existing.radius = Math.max(existing.radius, radius);
    existing.timer = Math.max(existing.timer, duration);
    existing.maxTimer = Math.max(existing.maxTimer, duration);
    return;
  }

  if (state.groundHazards.length >= 12) {
    state.groundHazards.shift();
  }

  state.groundHazards.push({
    id: state.nextId++,
    kind,
    x: clampedX,
    radius,
    dps,
    timer: duration,
    maxTimer: duration,
    hostile,
    tickTimer: hostile ? 0.2 : undefined,
  });
}

/**
 * Perigo hostil no chão só fere o Guardião se ele estiver em cima no momento do
 * tique: sair da casa antes do fim do round esquiva o fogo.
 */
function isHeroOnHazard(state: BattleState, hazard: GroundHazard): boolean {
  return Math.abs(hazard.x - state.heroX) <= hazard.radius + 20;
}

/**
 * Cura de curandeiro (Pajé, Cumadre) sobre um aliado: % da vida do aliado, mas
 * limitada pelo poder de quem cura (SUPPORT_HEAL_ATK_CAP). Em chefe a cura ainda
 * pesa SUPPORT_HEAL_BOSS_MULT: com a vida grande deles, 12–18% por turno anulava
 * qualquer dano do Guardião e transformava a luta em impasse.
 */
const SUPPORT_HEAL_BOSS_MULT = 0.35;
const SUPPORT_HEAL_ATK_CAP = { boss: 0.6, ally: 1.2 };
function supportHealAmount(source: Enemy, target: Enemy, maxHpRatio: number): number {
  const bossMult = target.isBoss ? SUPPORT_HEAL_BOSS_MULT : 1;
  const capMult = target.isBoss ? SUPPORT_HEAL_ATK_CAP.boss : SUPPORT_HEAL_ATK_CAP.ally;
  const byHp = target.maxHp * maxHpRatio * bossMult;
  return Math.max(8, Math.round(Math.min(byHp, source.atk * capMult)));
}

/**
 * Escudo da Barreira de Cipó: 110% do ATQ da Cumadre, até somar
 * VINE_SHIELD_CAP_ATK_MULT vezes o ATQ dela no aliado. O teto segue o poder da
 * curandeira (não a vida do aliado) — sem teto, acumulava sem limite turno após
 * turno e um chefe blindado virava impasse.
 */
const VINE_SHIELD_CAP_ATK_MULT = 3;
function supportVineShield(source: Enemy, target: Enemy): number {
  const raw = Math.max(12, Math.round(source.atk * 1.1));
  const cap = Math.round(source.atk * VINE_SHIELD_CAP_ATK_MULT);
  const room = Math.max(0, cap - Math.round(target.vineShield ?? 0));
  return Math.min(raw, room);
}

/**
 * Aliado mais ferido de um suporte (Pajé, Cumadre), abaixo de `hpRatio` da vida.
 * O próprio curandeiro fica de fora: a lista era "qualquer inimigo vivo ferido"
 * e incluía ele mesmo — sozinho na onda, ele se curava e se blindava turno após
 * turno, e contra um Guardião de dano baixo a luta não terminava nunca
 * (impasse real do Lobisomem na onda 4, 143 turnos com a vida cheia).
 */
function mostInjuredAlly(
  state: BattleState,
  source: Enemy,
  hpRatio: number
): Enemy | undefined {
  return state.enemies
    .filter((e) => e.id !== source.id && e.hp > 0 && e.hp < e.maxHp * hpRatio)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
}

/**
 * Brasa do Cálice (v10.2): válvula contra impasse. Cada onda tem uma carência
 * de turnos sem bônus; passado dela o Guardião causa +20% de dano por turno,
 * crescido a cada round, até a onda acabar. O bônus é derivado do turno (nada
 * para resetar) e some na onda seguinte.
 *
 * Por que existe: qualquer inimigo que recupera vida/escudo (Cumadre, Pajé,
 * Quartzo do Golem, Couraça da Boiúna, dreno do Corpo-Seco) empata com um
 * Guardião de dano baixo e sustentação alta — o Lobisomem ficava com a vida
 * cheia na onda 4 por 143 turnos, sem a luta nunca terminar. Cura e escudo
 * têm teto, mas o par "herói imortal × inimigo imortal" pode voltar com
 * qualquer herói novo; a Brasa garante que toda onda termina.
 */
export const STALEMATE_GRACE_TURNS = 18;
export const STALEMATE_GRACE_PER_WAVE = 3;
export const CHALICE_EMBER_BONUS_PER_STACK = 0.2;
export const CHALICE_EMBER_MAX_STACKS = 50;

export function getChaliceEmberStacks(turnNumber: number, waveInChapter: number): number {
  const grace = STALEMATE_GRACE_TURNS + STALEMATE_GRACE_PER_WAVE * Math.max(1, waveInChapter);
  return Math.max(0, Math.min(CHALICE_EMBER_MAX_STACKS, Math.round(turnNumber) - grace));
}

function chaliceEmberStacksOf(state: BattleState): number {
  const perChapter = Math.max(1, state.chapter.wavesPerChapter || 10);
  return getChaliceEmberStacks(state.turnNumber, ((state.wave - 1) % perChapter) + 1);
}

/** Multiplicador de dano do Guardião vigente (1 fora da Brasa do Cálice). */
export function getChaliceEmberMult(state: BattleState): number {
  return 1 + CHALICE_EMBER_BONUS_PER_STACK * chaliceEmberStacksOf(state);
}

/** Escudo que um inimigo pode acumular por efeitos próprios/de suporte, em fração da vida. */
const ENEMY_EFFECT_SHIELD_CAP_RATIO = 0.4;

function maybeEnrageBoss(state: BattleState, enemy: Enemy): void {
  const phase2Threshold =
    (ASCENSION_DEFS[state.heroStats.ascensionLevel ?? 0] ?? ASCENSION_DEFS[0]).bossPhase2Threshold;
  if (
    !enemy.isBoss ||
    enemy.bossPhase !== 1 ||
    enemy.hp <= 0 ||
    enemy.hp / enemy.maxHp > phase2Threshold
  ) {
    return;
  }

  enemy.bossPhase = 2;
  state.hitStopTimer = Math.max(state.hitStopTimer, 0.06);
  addTrauma(state, 0.45);
  sound.playBossEnrage();
  state.bossCutInTimer = 1.15;
  state.bossCutInBossName = enemy.name;
  state.bossCutInChapterId = state.chapter.id;
  state.bossCutInVariant = enemy.bossVariant;
  state.bossCutInTitle =
    enemy.bossVariant === 'boiuna'
      ? 'MARÉ ABISSAL'
      : state.chapter.id === 1
        ? 'FÚRIA DA MATA'
        : state.chapter.id === 2
          ? 'ÉGIDE RÚNICA'
          : state.chapter.id === 3
            ? 'LAVRA MALDITA'
            : state.chapter.id === 4
              ? 'BRASA SOBERANA'
              : state.chapter.id === 5
                ? 'DOMÍNIO DO ABISMO'
                : 'FÚRIA ANCESTRAL';
  if (enemy.bossVariant === 'boiuna' || state.chapter.id === 5) {
    spawnImpactVfx(state, 'iaraVortex', enemy.x, enemy.y - 8, 128, 128, 0.54, { additive: true });
  } else if (state.chapter.id === 1) {
    spawnImpactVfx(state, 'bossRoots', enemy.x, GROUND_Y + 8, 148, 92, 0.54, { anchorBottom: true });
  } else if (state.chapter.id === 2) {
    spawnImpactVfx(state, 'tupaRing', enemy.x, enemy.y - 8, 132, 122, 0.52, { additive: true });
  } else if (state.chapter.id === 3) {
    spawnImpactVfx(state, 'cucaSplash', enemy.x, enemy.y - 6, 132, 132, 0.52, { additive: true });
  } else if (state.chapter.id === 4) {
    spawnImpactVfx(state, 'fireBurst', enemy.x, enemy.y - 6, 136, 136, 0.54, { additive: true });
  } else {
    spawnImpactVfx(state, 'fireBurst', enemy.x, enemy.y - 6, 124, 124, 0.5, { additive: true });
  }
  addFloatingText(
    state,
    enemy.x,
    enemy.y - enemy.radius - 36,
    'FÚRIA ANCESTRAL!',
    '#fb7185',
    1.25
  );
  spawnParticles(state, enemy.x, enemy.y, '#f59e0b', 22, 1.5);
  spawnParticles(state, enemy.x, enemy.y, '#ef4444', 14, 1.3);
  spawnShockwave(state, enemy.x, enemy.y, 130, '#fb7185', 4.5, 0.48);

  const isChapterBoss = state.wave % state.chapter.wavesPerChapter === 0;
  if (!isChapterBoss) {
    enemy.specialCooldown = Math.max(1.2, Number((enemy.specialCooldown * 0.85).toFixed(2)));
  } else if (state.chapter.id === 1) {
    const shieldBoost = Math.max(30, Math.round((enemy.maxShield || enemy.maxHp * 0.15) * 0.2));
    enemy.shield += shieldBoost;
    enemy.maxShield = Math.max(enemy.maxShield, enemy.shield);
    enemy.attackInterval = Math.max(0.85, Number((enemy.attackInterval * 0.85).toFixed(2)));
  } else if (state.chapter.id === 2) {
    const shieldBoost = Math.max(50, Math.round((enemy.maxShield || enemy.maxHp * 0.2) * 0.35));
    enemy.shield += shieldBoost;
    enemy.maxShield = Math.max(enemy.maxShield, enemy.shield);
    addFloatingText(
      state,
      enemy.x,
      enemy.y - enemy.radius - 56,
      'ÉGIDE RÚNICA!',
      '#38bdf8',
      1.1
    );
  } else if (state.chapter.id === 3) {
    enemy.attackInterval = Math.max(0.85, Number((enemy.attackInterval * 0.84).toFixed(2)));
  } else if (state.chapter.id === 4) {
    enemy.attackInterval = Math.max(0.85, Number((enemy.attackInterval * 0.86).toFixed(2)));
    enemy.specialCooldown = Math.min(enemy.specialCooldown, 1.8);
  } else if (state.chapter.id === 5) {
    const shieldBoost = Math.max(60, Math.round((enemy.maxShield || enemy.maxHp * 0.22) * 0.4));
    enemy.shield += shieldBoost;
    enemy.maxShield = Math.max(enemy.maxShield, enemy.shield);
    enemy.attackInterval = Math.max(0.82, Number((enemy.attackInterval * 0.84).toFixed(2)));
    enemy.specialCooldown = Math.min(enemy.specialCooldown, 1.6);
    addFloatingText(
      state,
      enemy.x,
      enemy.y - enemy.radius - 56,
      'DOMÍNIO DO ABISMO!',
      '#22d3ee',
      1.15
    );
  }
}

function spawnDodgeAfterimages(state: BattleState, dir: -1 | 1): void {
  for (let i = 0; i < 4; i++) {
    const offsetX = clamp(state.heroX + dir * i * 14, HERO_MIN_X, HERO_MAX_X);
    const maxLife = 0.22 + i * 0.045;
    const entry = {
      x: offsetX,
      y: GROUND_Y,
      heroId: state.heroStats.heroId,
      alpha: 0.58 - i * 0.08,
      life: 0,
      maxLife,
    };
    if (state.afterimages.length >= MAX_COMBAT_AFTERIMAGES) {
      let oldestIdx = 0;
      let minRem = state.afterimages[0].maxLife - state.afterimages[0].life;
      for (let j = 1; j < state.afterimages.length; j++) {
        const rem = state.afterimages[j].maxLife - state.afterimages[j].life;
        if (rem < minRem) {
          minRem = rem;
          oldestIdx = j;
        }
      }
      state.afterimages[oldestIdx] = entry;
      continue;
    }
    state.afterimages.push(entry);
  }
}

export function buildWaveWindowEntry(state: BattleState): WaveWindowEntry {
  return {
    wave: state.wave,
    hpLostRatio: clamp(
      (state.hpAtWaveStart - state.heroStats.hp) / Math.max(1, state.heroStats.maxHp),
      0,
      1
    ),
    waveClearSeconds: Number(state.waveElapsed.toFixed(1)),
    endHpRatio: clamp(state.heroStats.hp / Math.max(1, state.heroStats.maxHp), 0, 1),
    dodges: state.telemetry.dodgesPerformed,
  };
}

export function triggerHeroDodge(state: BattleState, dir: -1 | 1 = -1): boolean {
  if (state.outcome !== 'ongoing' || state.heroStats.hp <= 0) {
    return false;
  }
  if (state.turnPhase === 'hero_ready' || state.turnPhase === 'wave_intro') {
    return executeHeroTurnAction(state, 'guard');
  }
  if (state.heroDodgeCooldown > 0) {
    return false;
  }

  state.heroDodgeCooldown = state.heroStats.dodgeCooldown > 0 ? state.heroStats.dodgeCooldown : 2.4;
  state.heroDodgeTimer = 0.2;
  state.heroInvulnTimer = 0.24;
  state.heroLungeTimer = 0; // Dodge Cancel
  state.heroVx = dir * 640; // 640 * 0.20 = 128 px
  state.onboarding.dodged = true;
  state.telemetry.dodgesPerformed += 1;

  spawnDodgeAfterimages(state, dir);
  spawnParticles(state, state.heroX, GROUND_Y - 18, '#bae6fd', 8, 0.85);
  sound.playDash();

  if (state.heroStats.fireTrailDps > 0) {
    spawnGroundHazard(state, 'fire', state.heroX, 56, state.heroStats.fireTrailDps, 3.2);
  }

  if (state.heroStats.runRelics.includes('harpia_feather')) {
    const targets = state.enemies
      .filter((e) => e.hp > 0 && e.x <= ARENA_WIDTH + 30)
      .sort((a, b) => Math.abs(a.x - state.heroX) - Math.abs(b.x - state.heroX));
    const heroDef = HEROES[state.heroStats.heroId];
    const heroAtk = getEffectiveHeroAtk(state.heroStats);
    for (let k = 0; k < 2 && targets.length > 0; k++) {
      const target = targets[Math.min(k, targets.length - 1)];
      const startX = state.heroX + (target.x >= state.heroX ? 18 : -18);
      const startY = GROUND_Y - 38 + (k === 0 ? -6 : 6);
      const dx = target.x - startX;
      const dy = target.y - startY;
      const len = Math.max(1, Math.hypot(dx, dy));
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: (dx / len) * 650,
        vy: (dy / len) * 650,
        radius: 6,
        damage: heroAtk * 0.85,
        isCrit: false,
        color: '#fde047',
        style: heroDef.projectileStyle,
        splashRadius: 0,
        targetId: target.id,
        trail: [],
      });
    }
  }

  return true;
}

function healHeroWithOverheal(state: BattleState, healAmount: number, scale = 0.95): void {
  if (healAmount <= 0 || state.heroStats.hp <= 0) return;
  const prevHp = state.heroStats.hp;
  const nextHp = Math.min(state.heroStats.maxHp, prevHp + healAmount);
  const actualHeal = nextHp - prevHp;
  const overheal = Math.max(0, prevHp + healAmount - state.heroStats.maxHp);
  state.heroStats.hp = nextHp;

  if (actualHeal > 0) {
    addFloatingText(state, state.heroX, GROUND_Y - 76, `+${actualHeal}`, '#4ade80', scale);
  }
  if (overheal > 0 && hasFusion(state, 'fusion_sangue_vivo')) {
    const shieldCap = Math.round(state.heroStats.maxHp * 0.6);
    const converted = Math.max(1, Math.round(overheal * 0.75));
    const nextShield = Math.min(shieldCap, state.heroStats.shield + converted);
    const gained = nextShield - state.heroStats.shield;
    if (gained > 0) {
      state.heroStats.shield = nextShield;
      addFloatingText(
        state,
        state.heroX,
        GROUND_Y - 94,
        `+${gained} Escudo`,
        '#f43f5e',
        0.92
      );
    }
  }
}

function triggerAbyssalVortex(state: BattleState, originX: number, originY: number, heroAtk: number): void {
  spawnParticles(state, originX, originY, '#2dd4bf', 18, 1.35);
  addFloatingText(state, originX, originY - 26, 'VÓRTICE!', '#2dd4bf', 1.05);
  for (const other of state.enemies) {
    if (other.hp <= 0) continue;
    const dist = Math.abs(other.x - originX);
    if (dist <= 110) {
      const pullDir = other.x > originX ? -1 : 1;
      const pullDist = Math.min(28, dist);
      other.x = clamp(other.x + pullDir * pullDist, HERO_MIN_X + 20, ARENA_WIDTH - 24);
      damageEnemy(state, other, heroAtk * 0.55, false, false, 0);
    }
  }
}

function spawnHomingShard(
  state: BattleState,
  originX: number,
  originY: number,
  heroAtk: number,
  excludeId?: number
): void {
  const candidates = state.enemies
    .filter((e) => e.hp > 0 && e.id !== excludeId && e.x <= ARENA_WIDTH + 30)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
  const target = candidates[0];
  if (!target) return;
  const dirSign = target.x >= originX ? 1 : -1;
  state.projectiles.push({
    id: state.nextId++,
    fromHero: true,
    x: originX,
    y: originY - 10,
    vx: dirSign * 300,
    vy: -190,
    radius: 7,
    damage: heroAtk * 0.6,
    isCrit: false,
    color: '#2dd4bf',
    style: 'scythe',
    splashRadius: 16,
    targetId: target.id,
    trail: [],
    behavior: 'homing_scythe',
    homingStrength: 7.4,
    isSupreme: true,
  });
}

export function tryTriggerElementalReaction(
  state: BattleState,
  enemy: Enemy,
  heroElem: ElementId,
  rawDamage: number
): ElementalReactionId | null {
  if (state.resolvingReaction || enemy.hp <= 0 || (enemy.reactionCooldown ?? 0) > 0) {
    return null;
  }

  const hasFireHazard = state.groundHazards.some(
    (h) => !h.hostile && h.kind === 'fire' && Math.abs(h.x - enemy.x) <= h.radius + enemy.radius
  );

  let reaction: ElementalReactionId | null = null;
  if (
    (heroElem === 'fogo' && enemy.poisonTimer > 0) ||
    (heroElem === 'veneno' && (enemy.element === 'fogo' || hasFireHazard))
  ) {
    reaction = 'fogo_veneno';
  } else if (
    (heroElem === 'tempestade' && (enemy.abyssMark > 0 || enemy.element === 'agua')) ||
    (heroElem === 'agua' && (state.heroStats.chainLightning > 0 || enemy.element === 'tempestade'))
  ) {
    reaction = 'agua_raio';
  } else if (
    (heroElem === 'terra' && (enemy.element === 'fogo' || hasFireHazard)) ||
    (heroElem === 'fogo' && enemy.shield > 0)
  ) {
    reaction = 'terra_fogo';
  } else if (
    (heroElem === 'agua' && enemy.poisonTimer > 0) ||
    (heroElem === 'veneno' && enemy.abyssMark > 0)
  ) {
    reaction = 'veneno_abismo';
  }

  if (!reaction) return null;

  enemy.reactionCooldown = 1.2;
  state.resolvingReaction = true;
  state.telemetry.reactionsTriggered = (state.telemetry.reactionsTriggered ?? 0) + 1;

  try {
    const heroAtk = getEffectiveHeroAtk(state.heroStats);
    const def = ELEMENTAL_REACTIONS[reaction];

    if (reaction === 'fogo_veneno') {
      const aoeDmg = Math.max(
        12,
        Math.round(heroAtk * 1.15 + Math.max(1, enemy.poisonStacks || 1) * 12)
      );
      for (const other of state.enemies) {
        if (other.hp <= 0) continue;
        if (Math.abs(other.x - enemy.x) <= 85) {
          damageEnemy(state, other, aoeDmg, false, false, 14);
        }
      }
      spawnShockwave(state, enemy.x, enemy.y, 92, '#a3e635', 3.5, 0.36);
      spawnImpactVfx(state, 'fireBurst', enemy.x, enemy.y - 6, 94, 94, 0.42, { additive: true });
      spawnParticles(state, enemy.x, enemy.y, '#a3e635', 10, 1.1);
      spawnParticles(state, enemy.x, enemy.y, '#fb923c', 8, 1.0);
    } else if (reaction === 'agua_raio') {
      const others = state.enemies
        .filter((e) => e.hp > 0 && e.id !== enemy.id)
        .sort((a, b) => Math.abs(a.x - enemy.x) - Math.abs(b.x - enemy.x))
        .slice(0, 2);
      const targets = others.length > 0 ? others : [enemy];
      const arcDmg = Math.max(10, Math.round(heroAtk * 0.8));
      for (const target of targets) {
        const midX = (enemy.x + target.x) / 2;
        const midY = Math.min(enemy.y, target.y) - 24;
        pushLightningArc(state, {
          id: state.nextId++,
          points: [
            { x: enemy.x, y: enemy.y - 12 },
            { x: midX, y: midY },
            { x: target.x, y: target.y - 8 },
          ],
          timer: 0.28,
          maxTimer: 0.28,
          color: '#22d3ee',
        });
        target.slowTimer = Math.max(target.slowTimer, 1.8);
        damageEnemy(state, target, arcDmg, false, false, 10);
      }
      spawnShockwave(state, enemy.x, enemy.y, 82, '#22d3ee', 3, 0.32);
      spawnImpactVfx(state, 'tupaRing', enemy.x, enemy.y - 6, 94, 88, 0.38, { additive: true });
    } else if (reaction === 'terra_fogo') {
      if (enemy.shield > 0) {
        const bonusShieldDmg = Math.max(1, Math.round(rawDamage * 0.6));
        enemy.shield = Math.max(0, enemy.shield - bonusShieldDmg);
      }
      spawnGroundHazard(state, 'quake', enemy.x, 60, Math.max(14, Math.round(heroAtk * 0.55)), 2.5);
      spawnShockwave(state, enemy.x, enemy.y, 86, '#f97316', 3.5, 0.35);
      spawnImpactVfx(state, 'mapinguariSpikes', enemy.x, GROUND_Y + 6, 96, 82, 0.44, { anchorBottom: true });
    } else if (reaction === 'veneno_abismo') {
      const spreadDps = Math.max(4, enemy.poisonDps || state.heroStats.poisonDps || 6);
      const spreadStacks = Math.max(1, Math.ceil((enemy.poisonStacks || 1) / 2));
      for (const other of state.enemies) {
        if (other.hp <= 0) continue;
        if (Math.abs(other.x - enemy.x) <= 130) {
          other.poisonDps = Math.max(other.poisonDps, spreadDps);
          other.poisonTimer = Math.max(other.poisonTimer, 3.5);
          other.poisonStacks = Math.min(
            Math.max(1, state.heroStats.poisonMaxStacks || 1),
            Math.max(other.poisonStacks || 0, spreadStacks)
          );
        }
      }
      if (state.heroStats.hp > 0) {
        const healAmt = Math.max(6, Math.round(state.heroStats.maxHp * 0.05));
        state.heroStats.hp = Math.min(state.heroStats.maxHp, state.heroStats.hp + healAmt);
        addFloatingText(state, state.heroX, GROUND_Y - 94, `+${healAmt} HP`, '#2dd4bf', 0.96);
      }
      spawnShockwave(state, enemy.x, enemy.y, 98, '#2dd4bf', 3, 0.35);
      spawnImpactVfx(state, 'cucaSplash', enemy.x, enemy.y - 6, 90, 90, 0.42, { additive: true });
    }

    addFloatingText(state, enemy.x, enemy.y - enemy.radius - 42, def.callout, def.color, 1.08);
    addTrauma(state, 0.18);
    sound.playCrit();
  } finally {
    state.resolvingReaction = false;
  }

  return reaction;
}

function damageEnemy(
  state: BattleState,
  enemy: Enemy,
  rawDamage: number,
  isCrit: boolean,
  applyEffects: boolean,
  knockback = 0
): void {
  if (enemy.hp <= 0) return;

  const isFirstFullHpHit = !enemy.firstHitTaken && enemy.hp >= enemy.maxHp;
  const urucumForcedCrit =
    isFirstFullHpHit && state.heroStats.runRelics.includes('urucum_amulet');
  const effectiveIsCrit = isCrit || urucumForcedCrit;
  const urucumMult = urucumForcedCrit && !isCrit ? state.heroStats.critMult : 1;
  enemy.firstHitTaken = true;

  const isEliteTarget =
    enemy.isBoss ||
    enemy.kind === 'dark_knight' ||
    enemy.kind === 'brute' ||
    enemy.kind === 'shieldbearer' ||
    enemy.kind === 'golem_quartzo' ||
    enemy.kind === 'besta_fera';
  const oncaMult =
    isEliteTarget && state.heroStats.runRelics.includes('onca_fang') ? 1.3 : 1;

  const markMult =
    state.heroStats.abyssMarkBonus > 0 && enemy.abyssMark > 0
      ? 1 + enemy.abyssMark * state.heroStats.abyssMarkBonus
      : 1;

  const esporaMult =
    state.heroAdvancedThisTurn && state.heroStats.runRelics.includes('espora_curupira') ? 1.2 : 1;
  if (esporaMult > 1) {
    state.heroAdvancedThisTurn = false;
    addFloatingText(state, state.heroX, GROUND_Y - 122, 'ESPORA +20%', '#fbbf24', 0.96);
  }

  const lobisomemWoundedBonus =
    state.heroStats.heroId === 'lobisomem' &&
    hasFusion(state, 'supreme_lobisomem') &&
    enemy.hp / Math.max(1, enemy.maxHp) < 0.5
      ? 1.35
      : 1;
  const botoCharmedCritBonus =
    state.heroStats.heroId === 'boto_cor_de_rosa' &&
    effectiveIsCrit &&
    (enemy.charmedTurns ?? 0) > 0
      ? 1 +
        (hasFusion(state, 'supreme_boto_cor_de_rosa') ? 0.25 : 0) +
        (state.heroStats.corruptedMutationActive ? 0.25 : 0)
      : 1;
  const heroElem = HERO_TACTICAL_PROFILES[state.heroStats.heroId].element;
  const elemMatch = getElementalMultiplier(heroElem, enemy.element ?? 'terra');
  const damage = Math.max(
    1,
    Math.round(
      rawDamage *
        urucumMult *
        oncaMult *
        markMult *
        esporaMult *
        lobisomemWoundedBonus *
        botoCharmedCritBonus *
        elemMatch.mult *
        getChaliceEmberMult(state)
    )
  );
  enemy.hitFlashTimer = 0.14;
  if (knockback > 0) {
    enemy.knockbackX = Math.max(enemy.knockbackX, enemy.isBoss ? knockback * 0.35 : knockback);
  }

  let remaining = damage;
  const prevShield = enemy.shield;
  if (enemy.shield > 0) {
    const pierceHp = elemMatch.shieldPierce > 0 ? Math.round(remaining * elemMatch.shieldPierce) : 0;
    const shieldPoolDmg = remaining - pierceHp;
    const absorbed = Math.min(enemy.shield, shieldPoolDmg);
    enemy.shield -= absorbed;
    remaining = pierceHp + (shieldPoolDmg - absorbed);
    if (prevShield > 0 && enemy.shield <= 0) {
      // Escudo quebrado: a Barreira de Cipó pode ser erguida de novo do zero.
      enemy.vineShield = 0;
      addFloatingText(
        state,
        enemy.x,
        enemy.y - enemy.radius - 28,
        'ESCUDO QUEBRADO!',
        '#38bdf8',
        1.12
      );
      spawnParticles(state, enemy.x, enemy.y, '#fcd34d', 12, 1.15);
      spawnShockwave(state, enemy.x, enemy.y, 68, '#38bdf8', 3, 0.32);
      spawnImpactVfx(state, 'tupaRing', enemy.x, enemy.y - 6, 86, 80, 0.36, { additive: true });
      sound.playShieldBreak();
    }
  }

  if (applyEffects && elemMatch.relation !== 'neutral' && elemMatch.label) {
    addFloatingText(
      state,
      enemy.x,
      enemy.y - enemy.radius - 42,
      elemMatch.label,
      elemMatch.relation === 'strong' ? '#fde047' : '#94a3b8',
      elemMatch.relation === 'strong' ? 0.96 : 0.82
    );
  }

  if (remaining > 0) {
    enemy.hp -= remaining;
    maybeEnrageBoss(state, enemy);
  }

  state.telemetry.totalDamageDealt += damage;
  if (effectiveIsCrit) {
    state.telemetry.highestCrit = Math.max(state.telemetry.highestCrit, damage);
  }

  if (applyEffects && state.heroStats.abyssMarkBonus > 0 && enemy.hp > 0) {
    enemy.abyssMark = Math.min(5, enemy.abyssMark + 1);
  }

  if (applyEffects && !state.resolvingReaction && enemy.hp > 0) {
    tryTriggerElementalReaction(state, enemy, heroElem, damage);
  }

  if (applyEffects && state.heroStats.heroId === 'saci_perere') {
    const bonusGold = effectiveIsCrit && state.heroStats.corruptedMutationActive ? 5 : 2;
    state.goldEarned += bonusGold;
    if (enemy.hp <= 0 && effectiveIsCrit && hasFusion(state, 'supreme_saci_perere')) {
      state.ballsEarned += 2;
      addFloatingText(state, enemy.x, enemy.y - enemy.radius - 30, '+2 ● CICLONE', '#facc15', 1.0);
    }
  }

  // Iara Execute: common enemies below threshold (and elites if threshold >= 0.25)
  const isElite =
    enemy.kind === 'brute' ||
    enemy.kind === 'dark_knight' ||
    enemy.kind === 'shieldbearer' ||
    enemy.kind === 'necromancer' ||
    enemy.kind === 'shaman' ||
    enemy.kind === 'golem_quartzo' ||
    enemy.kind === 'besta_fera';
  const canExecute =
    state.heroStats.executeThreshold > 0 &&
    !enemy.isBoss &&
    (!isElite || state.heroStats.executeThreshold >= 0.25);

  if (canExecute && enemy.hp > 0 && enemy.hp / enemy.maxHp <= state.heroStats.executeThreshold) {
    enemy.hp = 0;
    addFloatingText(state, enemy.x, enemy.y - enemy.radius - 26, 'EXECUTADO!', '#2dd4bf', 1.18);
    spawnShockwave(state, enemy.x, enemy.y, 76, '#2dd4bf', 3.5, 0.38);
    spawnImpactVfx(state, 'iaraVortex', enemy.x, enemy.y, 92, 92, 0.44, { additive: true });
    if (state.heroStats.executeHealPct > 0 && state.heroStats.hp > 0) {
      const iaraCorruptHealMult =
        state.heroStats.heroId === 'iara' && state.heroStats.corruptedMutationActive ? 0.85 : 1;
      const healAmt = Math.max(
        1,
        Math.round(state.heroStats.maxHp * state.heroStats.executeHealPct * iaraCorruptHealMult)
      );
      healHeroWithOverheal(state, healAmt, 1.02);
      state.heroStats.ultimateCharge = Math.min(100, state.heroStats.ultimateCharge + 10);
    }
    if (state.heroStats.heroId === 'iara') {
      triggerAbyssalVortex(state, enemy.x, enemy.y, getEffectiveHeroAtk(state.heroStats));
      if (hasFusion(state, 'supreme_iara')) {
        spawnHomingShard(state, enemy.x, enemy.y, getEffectiveHeroAtk(state.heroStats), enemy.id);
      }
    }
  }

  addFloatingText(
    state,
    enemy.x,
    enemy.y - enemy.radius - 12,
    effectiveIsCrit ? `${damage}!` : `${damage}`,
    effectiveIsCrit ? '#f59e0b' : '#f8fafc',
    effectiveIsCrit ? 1.3 : 1
  );

  if (effectiveIsCrit) {
    sound.playCrit();
    addTrauma(state, 0.28);
    state.hitStopTimer = Math.max(state.hitStopTimer, 0.035);
    spawnImpactVfx(state, 'critSpark', enemy.x, enemy.y - 10, 62, 62, 0.3, { additive: true });
    if (hasFusion(state, 'fusion_danca_onca')) {
      state.heroDodgeCooldown = Math.max(0, state.heroDodgeCooldown - 0.35);
    }
    if (applyEffects && state.heroStats.heroId === 'iara' && hasFusion(state, 'supreme_iara')) {
      spawnHomingShard(state, enemy.x, enemy.y, getEffectiveHeroAtk(state.heroStats), enemy.id);
    }
    if (applyEffects && state.heroStats.heroId === 'boto_cor_de_rosa') {
      enemy.charmedTurns = Math.max(enemy.charmedTurns ?? 0, 1);
      addFloatingText(state, enemy.x, enemy.y - enemy.radius - 28, 'ENFEITIÇADO!', '#f472b6', 0.96);
      if ((state.botoCritBallsThisWave ?? 0) < 2) {
        state.botoCritBallsThisWave = (state.botoCritBallsThisWave ?? 0) + 1;
        state.ballsEarned += 1;
        addFloatingText(state, state.heroX, GROUND_Y - 102, '+1 ● BOTO', '#f472b6', 0.98);
      }
    }
    if (state.activeSynergies.includes('Crítico')) {
      const bonusCritUlt = 6;
      const swiftMult = state.heroStats.dailyMutators.includes('swift_ult') ? 1.5 : 1;
      state.heroStats.ultimateCharge = Math.min(
        100,
        state.heroStats.ultimateCharge + Math.round(bonusCritUlt * swiftMult)
      );
    }
  }

  const inFury = state.heroStats.hp / state.heroStats.maxHp < 0.6;
  if (applyEffects && state.heroStats.heroId === 'boto_cor_de_rosa' && enemy.hp > 0) {
    enemy.charmedTurns = Math.max(enemy.charmedTurns ?? 0, 1);
  }
  const missingHpRatio = Math.max(0, Math.min(1, 1 - state.heroStats.hp / Math.max(1, state.heroStats.maxHp)));
  const lobisomemDrainRate =
    state.heroStats.heroId === 'lobisomem' && state.heroStats.corruptedMutationActive ? 0.14 : 0.08;
  const lobisomemPassiveDrain =
    state.heroStats.heroId === 'lobisomem' ? missingHpRatio * lobisomemDrainRate : 0;
  const effectiveLifesteal =
    state.heroStats.lifesteal + (inFury ? state.heroStats.furyLifesteal : 0) + lobisomemPassiveDrain;
  if (applyEffects && effectiveLifesteal > 0 && state.heroStats.hp > 0) {
    const heal = Math.max(1, Math.round(damage * effectiveLifesteal));
    healHeroWithOverheal(state, heal, 0.95);
  }

  if (
    applyEffects &&
    state.heroStats.heroId === 'iara' &&
    state.heroStats.corruptedMutationActive &&
    enemy.hp > 0
  ) {
    const vaporBonus = Math.max(8, Math.round(getEffectiveHeroAtk(state.heroStats) * 0.2));
    enemy.poisonDps = Math.max(enemy.poisonDps, state.heroStats.poisonDps + vaporBonus);
    enemy.poisonTimer = Math.max(enemy.poisonTimer, 3.2);
  }

  if (
    applyEffects &&
    state.heroStats.heroId === 'lobisomem' &&
    state.heroStats.corruptedMutationActive &&
    enemy.hp > 0 &&
    missingHpRatio > 0
  ) {
    const bleedDps = Math.max(
      6,
      Math.round(getEffectiveHeroAtk(state.heroStats) * (0.18 + missingHpRatio * 0.42))
    );
    enemy.poisonDps = Math.max(enemy.poisonDps, state.heroStats.poisonDps + bleedDps);
    enemy.poisonTimer = Math.max(enemy.poisonTimer, 3.0);
  }

  if (applyEffects && state.heroStats.poisonDps > 0 && enemy.hp > 0) {
    if (enemy.poisonTimer <= 0) {
      state.poisonedEnemiesInWave = (state.poisonedEnemiesInWave ?? 0) + 1;
    }
    enemy.poisonDps = Math.max(enemy.poisonDps, state.heroStats.poisonDps);
    enemy.poisonTimer = 3.2;
    const maxStacks = Math.max(1, state.heroStats.poisonMaxStacks || 1);
    enemy.poisonStacks = Math.min(maxStacks, (enemy.poisonStacks || 0) + 1);
    if (state.heroStats.poisonSlow > 0) {
      enemy.slowTimer = Math.max(enemy.slowTimer, 3.2);
    }
  }

  if (applyEffects && state.heroStats.chainLightning > 0) {
    const others = state.enemies
      .filter((e) => e.id !== enemy.id && e.hp > 0)
      .sort((a, b) => Math.abs(a.x - enemy.x) - Math.abs(b.x - enemy.x))
      .slice(0, state.heroStats.chainLightning);

    let prev = enemy;
    for (const target of others) {
      const midX = (prev.x + target.x) / 2;
      const midY = (prev.y + target.y) / 2 - 20 + (Math.random() - 0.5) * 16;
      const isChainCrit =
        state.heroStats.chainCritChance > 0 && Math.random() < state.heroStats.chainCritChance;
      if (isChainCrit) {
        target.stunTimer = Math.max(target.stunTimer, 0.25);
      }

      pushLightningArc(state, {
        id: state.nextId++,
        points: [
          { x: prev.x, y: prev.y },
          { x: midX, y: midY },
          { x: target.x, y: target.y },
        ],
        timer: 0.2,
        maxTimer: 0.2,
        color: isChainCrit ? '#fde047' : '#22d3ee',
      });

      const chainDmg = damage * 0.55 * (isChainCrit ? state.heroStats.critMult : 1);
      damageEnemy(state, target, chainDmg, isChainCrit, false, 6);
      prev = target;
    }
  }
}

function resolveDeadEnemies(state: BattleState): void {
  const elementalExplosion = state.activeSynergies.includes('Elemental');
  const hasCururuCloud = (state.heroStats.acquiredSkills['cuca_cururu'] ?? 0) > 0;
  const hasCucaOverflow = (state.heroStats.acquiredSkills['cuca_overflow'] ?? 0) > 0;
  const newlyKilled: Enemy[] = [];

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const enemy = state.enemies[i];
    if (enemy.hp > 0) continue;

    state.defeatedCount += 1;
    state.telemetry.totalKills += 1;
    if (enemy.isBoss) {
      state.telemetry.bossesDefeated = (state.telemetry.bossesDefeated ?? 0) + 1;
    }
    if (enemy.isGoldenSpirit) {
      state.telemetry.goldenSpiritsSlain = (state.telemetry.goldenSpiritsSlain ?? 0) + 1;
    }

    if (state.anomaly?.id === 'iara_tide' && state.heroStats.hp > 0) {
      const tideHeal = Math.max(4, Math.round(state.heroStats.maxHp * 0.04));
      const before = state.heroStats.hp;
      state.heroStats.hp = Math.min(state.heroStats.maxHp, state.heroStats.hp + tideHeal);
      if (state.heroStats.hp > before) {
        addFloatingText(
          state,
          state.heroX,
          GROUND_Y - 104,
          `+${state.heroStats.hp - before} HP MARÉ`,
          '#2dd4bf',
          0.95
        );
      }
    }

    const goldAnomalyMult = state.anomaly?.id === 'gold_fog' ? 1.4 : 1;
    const tupaCorruptGoldBonus =
      state.heroStats.heroId === 'tupa_guara' &&
      state.heroStats.corruptedMutationActive &&
      state.heroStats.chainLightning > 0
        ? 2
        : 0;
    const botoCorruptGoldBonus =
      state.heroStats.heroId === 'boto_cor_de_rosa' &&
      state.heroStats.corruptedMutationActive &&
      (enemy.charmedTurns ?? 0) > 0
        ? 3
        : 0;
    const goldGain = enemy.isGoldenSpirit
      ? enemy.goldReward + tupaCorruptGoldBonus + botoCorruptGoldBonus
      : Math.round(enemy.goldReward * state.heroStats.goldBonusMult * goldAnomalyMult) +
        tupaCorruptGoldBonus +
        botoCorruptGoldBonus;
    const ddaBonusBall =
      state.director.bonusDropChance > 0 && Math.random() < state.director.bonusDropChance
        ? 1
        : 0;
    const eliteOverflowBall =
      hasCucaOverflow &&
      (enemy.isBoss ||
        enemy.kind === 'dark_knight' ||
        enemy.kind === 'brute' ||
        enemy.kind === 'golem_quartzo' ||
        enemy.kind === 'besta_fera')
        ? 2
        : 0;
    const frenzyBonusBall = state.anomaly?.id === 'chalice_frenzy' ? 1 : 0;
    const ballGain =
      enemy.ballReward +
      state.heroStats.bonusBallsPerKill +
      ddaBonusBall +
      eliteOverflowBall +
      frenzyBonusBall;

    state.goldEarned += goldGain;
    state.ballsEarned += ballGain;
    const ultMult = state.heroStats.dailyMutators.includes('swift_ult') ? 1.5 : 1;
    state.heroStats.ultimateCharge = Math.min(
      100,
      state.heroStats.ultimateCharge + Math.round((12 + state.heroStats.bonusUltPerKill) * ultMult)
    );

    if (enemy.isGoldenSpirit) {
      spawnParticles(state, enemy.x, enemy.y, '#fde047', 26, 1.5);
      addFloatingText(
        state,
        enemy.x,
        enemy.y - 46,
        `SACI ABATIDO! +${goldGain} OURO`,
        '#fde047',
        1.18
      );
      sound.playGoldPeg();
    } else {
      spawnParticles(state, enemy.x, enemy.y, enemy.color, enemy.isBoss ? 30 : 14, 1.25);
    }
    addFloatingText(state, enemy.x, enemy.y - 28, `+${ballGain} ●`, '#f59e0b', 1.1);

    if (hasCururuCloud) {
      spawnGroundHazard(
        state,
        'acid',
        enemy.x,
        64,
        Math.max(12, state.heroStats.poisonDps),
        3.6
      );
    }

    const visualBalls = Math.min(3, ballGain);
    for (let b = 0; b < visualBalls; b++) {
      state.flyingBalls.push({
        id: state.nextId++,
        x: enemy.x,
        y: enemy.y,
        startX: enemy.x + (Math.random() - 0.5) * 20,
        startY: enemy.y - 10,
        targetX: CUP_HUD_X,
        targetY: CUP_HUD_Y,
        t: 0,
        duration: 0.55 + b * 0.08,
        value: b === 0 ? ballGain : 0,
      });
    }

    if (enemy.isBoss) {
      addTrauma(state, 0.72);
      state.hitStopTimer = Math.max(state.hitStopTimer, 0.09);
    }

    state.dyingEnemies.push({
      id: enemy.id,
      kind: enemy.kind,
      isBoss: enemy.isBoss,
      bossVariant: enemy.bossVariant,
      chapterId: state.chapter.id,
      x: enemy.x,
      y: enemy.y,
      radius: enemy.radius,
      timer: 0,
      maxTimer: enemy.isBoss ? 0.85 : 0.6,
    });

    newlyKilled.push(enemy);
    state.enemies.splice(i, 1);
  }

  // Praga do Boitatá Synergy: poisoned enemies explode on death dealing 1.2x ATK
  if (elementalExplosion && newlyKilled.length > 0) {
    const heroAtk = getEffectiveHeroAtk(state.heroStats);
    for (const dead of newlyKilled) {
      if (dead.poisonTimer <= 0) continue;
      spawnParticles(state, dead.x, dead.y, '#a3e635', 14, 1.3);
      for (const other of state.enemies) {
        if (other.hp <= 0) continue;
        if (Math.abs(other.x - dead.x) <= 135) {
          damageEnemy(state, other, heroAtk * 1.2, false, false, 8);
        }
      }
    }
  }

  // Brasa Venenosa Fusion: poisoned enemies explode in fiery-toxic burst (75px, 85% ATK)
  if (hasFusion(state, 'fusion_brasa_venenosa') && newlyKilled.length > 0) {
    const heroAtk = getEffectiveHeroAtk(state.heroStats);
    for (const dead of newlyKilled) {
      if (dead.poisonTimer <= 0) continue;
      spawnParticles(state, dead.x, dead.y, '#84cc16', 14, 1.3);
      spawnParticles(state, dead.x, dead.y, '#fb923c', 10, 1.15);
      for (const other of state.enemies) {
        if (other.hp <= 0) continue;
        if (Math.abs(other.x - dead.x) <= 75) {
          damageEnemy(state, other, heroAtk * 0.85, false, false, 6);
        }
      }
    }
  }

  // Lanterna de Fogo-Fátuo Run Relic: all slain enemies explode dealing 85% ATK (90px)
  if (state.heroStats.runRelics.includes('boitata_lantern') && newlyKilled.length > 0) {
    const heroAtk = getEffectiveHeroAtk(state.heroStats);
    for (const dead of newlyKilled) {
      spawnParticles(state, dead.x, dead.y, '#fb923c', 12, 1.25);
      for (const other of state.enemies) {
        if (other.hp <= 0) continue;
        if (Math.abs(other.x - dead.x) <= 90) {
          damageEnemy(state, other, heroAtk * 0.85, false, false, 6);
        }
      }
    }
  }
  if (newlyKilled.length > 0 && state.enemies.length > 0) {
    rebalanceEnemyTileOffsets(state.enemies);
  }
}

function fireCounterAttack(state: BattleState, scale = 1): void {
  const target = state.enemies
    .filter((e) => e.hp > 0 && e.x <= ARENA_WIDTH + 20)
    .sort((a, b) => Math.abs(a.x - state.heroX) - Math.abs(b.x - state.heroX))[0];
  if (!target) return;

  const heroDef = HEROES[state.heroStats.heroId];
  const heroAtk = getEffectiveHeroAtk(state.heroStats);
  const startX = state.heroX + (target.x >= state.heroX ? 18 : -18);
  const startY = GROUND_Y - 38;
  const dx = target.x - startX;
  const dy = target.y - startY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const speed = 640;

  state.projectiles.push({
    id: state.nextId++,
    fromHero: true,
    x: startX,
    y: startY,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    radius: 7,
    damage: heroAtk * state.heroStats.critMult * scale,
    isCrit: true,
    color: heroDef.accentColor,
    style: heroDef.projectileStyle,
    splashRadius: state.heroStats.splashRadius,
    targetId: target.id,
    trail: [],
  });
}

function damageHero(
  state: BattleState,
  rawDamage: number,
  attacker?: Enemy,
  isHeavy = false
): boolean {
  if (state.heroStats.hp <= 0) return false;

  if (state.heroInvulnTimer > 0) {
    addFloatingText(state, state.heroX, GROUND_Y - 78, 'ESQUIVA!', '#22d3ee', 1.05);
    return false;
  }

  if (state.heroStats.autoEvadeCooldown > 0 && state.autoEvadeTimer <= 0) {
    state.autoEvadeTimer = state.heroStats.autoEvadeCooldown;
    state.heroInvulnTimer = 0.24;
    state.heroDodgeTimer = 0.16;
    const evadeDir: -1 | 1 = state.heroX > HERO_MIN_X + 42 ? -1 : 1;
    state.heroVx = evadeDir * 440;
    state.telemetry.dodgesPerformed += 1;

    spawnDodgeAfterimages(state, evadeDir);
    sound.playDash();
    addFloatingText(state, state.heroX, GROUND_Y - 82, 'PASSOS TROCADOS!', '#fb923c', 1.05);

    if (state.heroStats.fireTrailDps > 0) {
      spawnGroundHazard(state, 'fire', state.heroX, 56, state.heroStats.fireTrailDps, 3.2);
    }

    fireCounterAttack(state);
    return false;
  }

  let effectiveRaw = rawDamage;
  if (state.heroGuarding) {
    const swiftUlt = state.heroStats.dailyMutators.includes('swift_ult');
    // Golpe comum: corta 55% e devolve carga por ter sido lido.
    // Golpe pesado telegrafado (especial de chefe ou HEAVY_ATTACKS): Bloqueio
    // Perfeito — só para defesa decidida; a guarda de avanço bloqueia como golpe comum.
    const perfect = isHeavy && state.heroGuardKind === 'command';
    effectiveRaw = rawDamage * (perfect ? 0.25 : 0.45);
    const blockUltGain = perfect ? (swiftUlt ? 36 : 30) : swiftUlt ? 10 : 8;
    state.heroStats.ultimateCharge = Math.min(
      100,
      state.heroStats.ultimateCharge + blockUltGain
    );
    spawnParticles(state, state.heroX + 18, GROUND_Y - 34, perfect ? '#fde047' : '#14b8a6', perfect ? 18 : 10, 1.0);
    if (perfect) {
      state.telemetry.perfectBlocks = (state.telemetry.perfectBlocks ?? 0) + 1;
      addFloatingText(state, state.heroX, GROUND_Y - 126, 'BLOQUEIO PERFEITO!', '#fde047', 1.15);
      addFloatingText(
        state,
        state.heroX,
        GROUND_Y - 98,
        `+${blockUltGain} CARGA · CONTRA-ATAQUE`,
        '#ccfbf1',
        1.0
      );
      fireCounterAttack(state, 0.7);
      spawnShockwave(state, state.heroX + 18, GROUND_Y - 34, 86, '#fde047', 4, 0.38);
      sound.playPerfectBlock();
    } else {
      addFloatingText(state, state.heroX, GROUND_Y - 116, 'BLOQUEADO!', '#5eead4', 1.05);
      addFloatingText(state, state.heroX, GROUND_Y - 101, `+${blockUltGain} CARGA`, '#5eead4', 0.9);
    }
  }

  const mitigated = mitigateDamageByArmor(effectiveRaw, state.heroStats.armor);
  let remaining = mitigated;

  if (state.heroStats.shield > 0) {
    const absorbed = Math.min(state.heroStats.shield, remaining);
    state.heroStats.shield -= absorbed;
    remaining -= absorbed;
    if (absorbed > 0 && hasFusion(state, 'fusion_muralha_ita') && state.muralhaShockCooldown <= 0) {
      state.muralhaShockCooldown = 2.5;
      const shockDmg = Math.max(12, Math.round(getEffectiveHeroAtk(state.heroStats) * 0.9));
      spawnParticles(state, state.heroX, GROUND_Y - 20, '#60a5fa', 18, 1.35);
      addFloatingText(state, state.heroX, GROUND_Y - 90, 'MURALHA DE ITA!', '#60a5fa', 1.1);
      for (const enemy of state.enemies) {
        if (enemy.hp <= 0) continue;
        if (Math.abs(enemy.x - state.heroX) <= 135) {
          damageEnemy(state, enemy, shockDmg, false, false, 28);
        }
      }
    }
  }

  if (remaining > 0) {
    state.heroStats.hp = Math.max(0, state.heroStats.hp - remaining);
  }

  state.heroHitFlashTimer = 0.16;
  addTrauma(state, 0.24);
  sound.playEnemyHit();

  addFloatingText(
    state,
    state.heroX,
    GROUND_Y - 88,
    `-${mitigated}`,
    remaining > 0 ? '#f87171' : '#f59e0b',
    1
  );

  if (
    state.heroStats.heroId === 'curupira' &&
    state.heroStats.corruptedMutationActive &&
    attacker &&
    attacker.hp > 0 &&
    (attacker.range < 150 || Math.abs(attacker.x - state.heroX) <= 130)
  ) {
    spawnGroundHazard(state, 'fire', attacker.x, 42, 25, 2.2);
    spawnParticles(state, attacker.x, attacker.y, '#fb923c', 7, 0.85);
  }

  if (
    state.heroStats.thornsRatio > 0 &&
    attacker &&
    attacker.hp > 0 &&
    (attacker.range < 150 || Math.abs(attacker.x - state.heroX) <= 130)
  ) {
    const thornsDmg = Math.max(1, Math.round(mitigated * state.heroStats.thornsRatio));
    if (state.heroStats.heroId === 'vitoria_regia') {
      if (attacker.poisonTimer <= 0) {
        state.poisonedEnemiesInWave = (state.poisonedEnemiesInWave ?? 0) + 1;
      }
      const reflectDps = Math.max(6, Math.round(thornsDmg * 0.85) + state.heroStats.poisonDps);
      attacker.poisonDps = Math.max(attacker.poisonDps, reflectDps);
      attacker.poisonTimer = Math.max(attacker.poisonTimer, 3.6);
      const maxStacks = Math.max(1, state.heroStats.poisonMaxStacks || 1);
      attacker.poisonStacks = Math.min(maxStacks, (attacker.poisonStacks || 0) + 1);
      addFloatingText(state, attacker.x, attacker.y - attacker.radius - 20, `ESPINHOS +${reflectDps}/s`, '#4ade80', 0.92);
      spawnParticles(state, attacker.x, attacker.y, '#4ade80', 6, 0.78);
    } else {
      damageEnemy(state, attacker, thornsDmg, false, false, 6);
      spawnParticles(state, attacker.x, attacker.y, '#f59e0b', 5, 0.7);
    }
  }

  return true;
}

export function triggerUltimate(state: BattleState): boolean {
  if (state.outcome !== 'ongoing' || state.heroStats.ultimateCharge < 100) {
    return false;
  }

  const visibleEnemies = state.enemies.filter((e) => e.hp > 0 && e.x <= ARENA_WIDTH + 30);
  if (visibleEnemies.length === 0) {
    state.ultNoTargetTimer = 1.2;
    addFloatingText(state, state.heroX, GROUND_Y - 86, 'Sem alvos na arena!', '#fbbf24', 1.05);
    return false;
  }

  const heroId = state.heroStats.heroId;
  const heroDef = HEROES[heroId];
  const heroAtk = getEffectiveHeroAtk(state.heroStats);

  state.heroStats.ultimateCharge = 0;
  state.onboarding.ulted = true;
  state.telemetry.ultimatesUsed += 1;
  state.ultimateFlashTimer = 0.45;
  state.ultimateCutInTimer = 1.15;
  state.ultimateCutInHeroId = heroId;
  state.ultimateCutInName = heroDef.ultimateName;
  state.heroSpecialTimer = 0.85;
  state.heroLungeTimer = 0.28;
  state.hitStopTimer = 0.07;
  addTrauma(state, 0.65);
  sound.playUltimate();

  const dmgMult = state.activeSynergies.includes('Ataque') ? 1.25 : 1.0;

  if (heroId === 'mapinguari') {
    // Rugido da Boca Ventral: 260% ATK AoE + knockback + restore Shield + 3 quake fissures
    const shieldRestore = Math.max(22, Math.round(state.heroStats.waveShield * 0.35));
    state.heroStats.shield = Math.min(
      getMaxHeroShield(state.heroStats),
      state.heroStats.shield + shieldRestore
    );
    addFloatingText(state, state.heroX, GROUND_Y - 68, `+${shieldRestore} Escudo`, '#f59e0b', 1.08);

    const updatedAtk = getEffectiveHeroAtk(state.heroStats);
    for (let q = 0; q < 3; q++) {
      const target = visibleEnemies[q % visibleEnemies.length];
      const qx = target ? target.x : clamp(state.heroX + 160 + q * 110, 120, ARENA_WIDTH - 80);
      spawnGroundHazard(state, 'quake', qx, 62, Math.round(updatedAtk * 0.65), 3.0);
      spawnImpactVfx(state, 'mapinguariFissure', qx, GROUND_Y + 6, 130, 104, 0.56, { anchorBottom: true });
    }
    for (let i = 0; i < visibleEnemies.length; i++) {
      const enemy = visibleEnemies[i];
      if (i < 4) {
        spawnImpactVfx(state, 'mapinguariSpikes', enemy.x, GROUND_Y + 6, 96, 80, 0.46, { anchorBottom: true });
      }
      damageEnemy(state, enemy, updatedAtk * 2.6 * dmgMult, true, true, 48);
      spawnParticles(state, enemy.x, enemy.y, '#f59e0b', 10, 1.15);
    }
  } else if (heroId === 'curupira') {
    // Saraivada de Brasas: 10 ember arrows raining diagonally from upper-left sky + 2 fire patches
    const midEnemy = visibleEnemies[Math.floor(visibleEnemies.length / 2)] ?? visibleEnemies[0];
    if (midEnemy) {
      spawnImpactVfx(state, 'curupiraSup', midEnemy.x, midEnemy.y - 26, 128, 112, 0.58, { additive: true });
    }
    for (let f = 0; f < 2; f++) {
      const fTarget = visibleEnemies[Math.min(f, visibleEnemies.length - 1)];
      if (fTarget) {
        spawnGroundHazard(state, 'fire', fTarget.x, 58, Math.max(18, Math.round(heroAtk * 0.55)), 3.2);
      }
    }
    for (let i = 0; i < Math.min(3, visibleEnemies.length); i++) {
      const tEnemy = visibleEnemies[i];
      spawnImpactVfx(state, 'fireBurst', tEnemy.x, tEnemy.y - 6, 76, 76, 0.44, { additive: true });
    }
    for (let i = 0; i < 10; i++) {
      const target = visibleEnemies[i % visibleEnemies.length];
      const isCrit = Math.random() < Math.min(0.95, state.heroStats.critChance + 0.3);
      const dmg = heroAtk * 1.4 * dmgMult * (isCrit ? state.heroStats.critMult : 1);
      const startX = clamp(target.x - 190 + (i % 5) * 26, 20, ARENA_WIDTH - 60);
      const startY = 40 + (i % 4) * 22;
      const dx = target.x - startX;
      const dy = target.y - startY + (Math.random() - 0.5) * 12;
      const len = Math.max(1, Math.hypot(dx, dy));
      const speed = 740;

      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: (dx / len) * speed,
        vy: (dy / len) * speed,
        radius: 7.5,
        damage: dmg,
        isCrit,
        color: '#fb923c',
        style: 'arrow',
        splashRadius: 0,
        targetId: target.id,
        trail: [],
        behavior: 'ember_arrow',
        pierceLeft: 1,
        leaveFireTrail: i % 3 === 0,
        solarBurst: hasFusion(state, 'supreme_curupira') && isCrit,
        isSupreme: hasFusion(state, 'supreme_curupira'),
      });
    }
  } else if (heroId === 'cuca') {
    // Elixir do Pântano: AoE impact + heavy acidic burn + 2 bubbling acid pools
    // + 20% max HP heal (v10.2: ela era a Guardiã mais fraca — sem nenhuma
    // recuperação de vida, sangrava da onda 2 até cair antes do mini-chefe).
    healHeroWithOverheal(state, Math.round(state.heroStats.maxHp * 0.2), 1.1);
    const center =
      visibleEnemies[Math.min(visibleEnemies.length - 1, Math.floor(visibleEnemies.length / 2))];
    spawnParticles(state, center.x, center.y, '#a3e635', 26, 1.5);
    spawnParticles(state, center.x, center.y, '#f59e0b', 18, 1.2);
    spawnImpactVfx(state, 'cucaSplash', center.x, center.y - 8, 126, 126, 0.54);
    for (let i = 0; i < Math.min(3, visibleEnemies.length); i++) {
      const tEnemy = visibleEnemies[i];
      spawnImpactVfx(state, 'cucaCloud', tEnemy.x, GROUND_Y + 4, 92, 78, 0.52, { anchorBottom: true });
    }
    spawnGroundHazard(
      state,
      'acid',
      clamp(center.x - 65, 90, ARENA_WIDTH - 90),
      72,
      Math.max(16, state.heroStats.poisonDps + Math.round(heroAtk * 0.4)),
      4.2
    );
    spawnGroundHazard(
      state,
      'acid',
      clamp(center.x + 65, 90, ARENA_WIDTH - 90),
      72,
      Math.max(16, state.heroStats.poisonDps + Math.round(heroAtk * 0.4)),
      4.2
    );
    for (const enemy of visibleEnemies) {
      if (Math.abs(enemy.x - center.x) <= 220) {
        damageEnemy(state, enemy, heroAtk * 2.4 * dmgMult, true, true, 20);
        enemy.poisonDps = Math.max(enemy.poisonDps, state.heroStats.poisonDps + 14);
        enemy.poisonTimer = 4.0;
        const maxStacks = Math.max(1, state.heroStats.poisonMaxStacks || 1);
        enemy.poisonStacks = Math.min(maxStacks, (enemy.poisonStacks || 0) + 1);
        if (state.heroStats.poisonSlow > 0) {
          enemy.slowTimer = Math.max(enemy.slowTimer, 4.0);
        }
      }
    }
  } else if (heroId === 'tupa_guara') {
    // Tempestade de Raios: 6 twin-forked sky bolts with 0.45s stun + 20% max HP heal
    healHeroWithOverheal(state, Math.round(state.heroStats.maxHp * 0.2), 1.1);
    spawnImpactVfx(state, 'tupaRing', state.heroX, GROUND_Y - 30, 116, 108, 0.48, { additive: true });

    for (let i = 0; i < 6; i++) {
      const target = visibleEnemies[i % visibleEnemies.length];
      target.stunTimer = Math.max(target.stunTimer, 0.45);
      pushLightningArc(state, {
        id: state.nextId++,
        points: [
          { x: target.x + (Math.random() - 0.5) * 30, y: 18 },
          { x: target.x + (Math.random() - 0.5) * 24, y: target.y * 0.5 },
          { x: target.x, y: target.y },
        ],
        timer: 0.3,
        maxTimer: 0.3,
        color: '#22d3ee',
      });
      pushLightningArc(state, {
        id: state.nextId++,
        points: [
          { x: target.x + (Math.random() - 0.5) * 44, y: 18 },
          { x: target.x + (Math.random() - 0.5) * 18, y: target.y * 0.55 },
          { x: target.x, y: target.y },
        ],
        timer: 0.24,
        maxTimer: 0.24,
        color: '#f8fafc',
      });
      damageEnemy(state, target, heroAtk * 1.65 * dmgMult, true, true, 16);
    }
  } else if (heroId === 'saci_perere') {
    // Ciclone do Gorro Escarlate: 210% ATK AoE + strong knockback + 1.2s stun + 3 balls + 25 shield
    state.ballsEarned += 3;
    state.heroStats.shield += 25;
    spawnShockwave(state, state.heroX + 80, GROUND_Y - 26, 160, '#facc15', 4, 0.48);
    spawnShockwave(state, state.heroX + 120, GROUND_Y - 26, 120, '#22d3ee', 3, 0.42);
    for (let s = 0; s < 3; s++) {
      const tEnemy = visibleEnemies[s % visibleEnemies.length];
      const sx = tEnemy ? tEnemy.x : clamp(state.heroX + 120 + s * 110, 120, ARENA_WIDTH - 80);
      spawnImpactVfx(state, 'saciWhirlwind', sx, GROUND_Y - 26, 104, 104, 0.52, { additive: true });
    }
    addFloatingText(state, state.heroX, GROUND_Y - 88, '+3 ● +25 ESCUDO', '#facc15', 1.08);
    for (const enemy of visibleEnemies) {
      enemy.stunTimer = Math.max(enemy.stunTimer, 1.2);
      damageEnemy(state, enemy, heroAtk * 2.1 * dmgMult, true, true, 52);
      spawnParticles(state, enemy.x, enemy.y, '#facc15', 10, 1.2);
      spawnParticles(state, enemy.x, enemy.y, '#22d3ee', 8, 1.05);
    }
  } else if (heroId === 'lobisomem') {
    // Uivo da Lua Sangrenta: 275% ATK AoE + crimson shockwave + 1.0s stun + 22% max HP heal
    spawnShockwave(state, state.heroX + 60, GROUND_Y - 28, 175, '#fb7185', 4.5, 0.5);
    for (let i = 0; i < visibleEnemies.length; i++) {
      const enemy = visibleEnemies[i];
      if (i < 4) {
        spawnImpactVfx(state, 'lobisomemClaw', enemy.x, enemy.y - 8, 116, 116, 0.48, { additive: true });
      }
      enemy.stunTimer = Math.max(enemy.stunTimer, 1.0);
      damageEnemy(state, enemy, heroAtk * 2.75 * dmgMult, true, true, 30);
      spawnParticles(state, enemy.x, enemy.y, '#fb7185', 12, 1.25);
    }
    healHeroWithOverheal(state, Math.round(state.heroStats.maxHp * 0.22), 1.15);
  } else if (heroId === 'mula_sem_cabeca') {
    // Estouro da Meia-Noite: 250% ATK global + persistent fire trail + 20 capped shield
    state.heroStats.shield = Math.min(getMaxHeroShield(state.heroStats), state.heroStats.shield + 20);
    spawnShockwave(state, state.heroX + 90, GROUND_Y - 24, 185, '#fb923c', 4.5, 0.48);
    addFloatingText(state, state.heroX, GROUND_Y - 92, '+20 ESCUDO ÍGNEO', '#fb923c', 1.05);
    for (let i = 0; i < visibleEnemies.length; i++) {
      const enemy = visibleEnemies[i];
      if (i < 4) {
        spawnImpactVfx(state, 'mulaFlame', enemy.x, enemy.y - 8, 118, 118, 0.5, { additive: true });
        spawnImpactVfx(state, 'fireBurst', enemy.x, enemy.y - 6, 86, 86, 0.44, { additive: true });
      }
      damageEnemy(state, enemy, heroAtk * 2.5 * dmgMult, true, true, 26);
      spawnGroundHazard(state, 'fire', enemy.x, 54, Math.max(16, state.heroStats.fireTrailDps + Math.round(heroAtk * 0.4)), 3.2);
      spawnParticles(state, enemy.x, enemy.y, '#fb923c', 10, 1.2);
    }
  } else if (heroId === 'boto_cor_de_rosa') {
    // Baile das Águas Profundas: 220% ATK global + charm all + 18% HP heal + 3 balls
    state.ballsEarned += 3;
    spawnShockwave(state, state.heroX + 80, GROUND_Y - 28, 175, '#f472b6', 4, 0.48);
    spawnImpactVfx(state, 'iaraDroplets', state.heroX, GROUND_Y - 30, 84, 84, 0.48, { additive: true });
    addFloatingText(state, state.heroX, GROUND_Y - 92, '+3 ● ENCANTO', '#f472b6', 1.05);
    for (let i = 0; i < visibleEnemies.length; i++) {
      const enemy = visibleEnemies[i];
      if (i < 4) {
        spawnImpactVfx(state, 'botoCharm', enemy.x, enemy.y - 8, 112, 112, 0.5, { additive: true });
      }
      enemy.charmedTurns = Math.max(enemy.charmedTurns ?? 0, 2);
      damageEnemy(state, enemy, heroAtk * 2.2 * dmgMult, true, true, 16);
      spawnParticles(state, enemy.x, enemy.y, '#f472b6', 10, 1.15);
    }
    healHeroWithOverheal(state, Math.round(state.heroStats.maxHp * 0.18), 1.1);
  } else if (heroId === 'vitoria_regia') {
    // Desabrochar do Igapó: 235% ATK global + heavy poison + +35% max shield cap
    const bonusShield = Math.max(16, Math.round(state.heroStats.maxHp * 0.22));
    state.heroStats.shield = Math.min(getMaxHeroShield(state.heroStats), state.heroStats.shield + bonusShield);
    spawnShockwave(state, state.heroX + 75, GROUND_Y - 24, 180, '#4ade80', 4.5, 0.5);
    const groundX = visibleEnemies[0]?.x ?? clamp(state.heroX + 160, 120, ARENA_WIDTH - 80);
    spawnImpactVfx(state, 'cucaCloud', groundX, GROUND_Y + 4, 86, 74, 0.52, { anchorBottom: true });
    addFloatingText(state, state.heroX, GROUND_Y - 92, `+${bonusShield} ESCUDO PÉTALA`, '#4ade80', 1.05);
    for (let i = 0; i < visibleEnemies.length; i++) {
      const enemy = visibleEnemies[i];
      if (i < 4) {
        spawnImpactVfx(state, 'vitoriaThorns', enemy.x, enemy.y - 8, 116, 116, 0.5, { additive: true });
      }
      if (enemy.poisonTimer <= 0) {
        state.poisonedEnemiesInWave = (state.poisonedEnemiesInWave ?? 0) + 1;
      }
      damageEnemy(state, enemy, heroAtk * 2.35 * dmgMult, true, true, 20);
      enemy.poisonDps = Math.max(enemy.poisonDps, state.heroStats.poisonDps + 14);
      enemy.poisonTimer = 4.5;
      const maxStacks = Math.max(1, state.heroStats.poisonMaxStacks || 1);
      enemy.poisonStacks = Math.min(maxStacks, (enemy.poisonStacks || 0) + 2);
      spawnParticles(state, enemy.x, enemy.y, '#4ade80', 10, 1.15);
    }
  } else {
    // Iara: Afogamento Astral — sweeping tidal wave + global dark cut + venom + vortexes + 25% max HP heal
    state.tidalWaveTimer = 0.65;
    for (let i = 0; i < visibleEnemies.length; i++) {
      const enemy = visibleEnemies[i];
      if (i < 3) {
        spawnImpactVfx(state, 'iaraVortex', enemy.x, enemy.y - 6, 92, 92, 0.5, { additive: true });
      }
      const dealt = heroAtk * 2.15 * dmgMult;
      damageEnemy(state, enemy, dealt, true, true, 24);
      enemy.poisonDps = Math.max(enemy.poisonDps, state.heroStats.poisonDps + 12);
      enemy.poisonTimer = 4.5;
      const maxStacks = Math.max(1, state.heroStats.poisonMaxStacks || 1);
      enemy.poisonStacks = Math.min(maxStacks, (enemy.poisonStacks || 0) + 1);
      if (state.heroStats.poisonSlow > 0) {
        enemy.slowTimer = Math.max(enemy.slowTimer, 4.5);
      }
      spawnParticles(state, enemy.x, enemy.y, '#2dd4bf', 10, 1.1);
    }
    healHeroWithOverheal(state, Math.round(state.heroStats.maxHp * 0.25), 1.1);
  }

  if (state.heroStats.runRelics.includes('escama_boiuna')) {
    state.heroStats.shield += 40;
    addFloatingText(state, state.heroX, GROUND_Y - 96, '+40 ESCUDO ESCAMA', '#22d3ee', 1.04);
    state.bossBeams.push({
      id: state.nextId++,
      fromX: state.heroX + 20,
      fromY: GROUND_Y - 38,
      toX: ARENA_WIDTH - 40,
      toY: GROUND_Y - 34,
      color: '#06b6d4',
      coreColor: '#cffafe',
      width: 24,
      timer: 0.48,
      maxTimer: 0.48,
    });
    spawnShockwave(state, state.heroX + 36, GROUND_Y - 34, 115, '#22d3ee', 3.5, 0.36);
    for (const enemy of visibleEnemies) {
      damageEnemy(state, enemy, heroAtk * 1.1 * dmgMult, false, false, 18);
    }
  }

  resolveDeadEnemies(state);
  return true;
}

function startHeroAttackChain(state: BattleState, deferToFrame3 = false): void {
  const totalHits = Math.max(1, state.heroStats.hitsPerTurn ?? 1);
  state.heroGuarding = false;
  state.heroGuardKind = null;
  state.heroStrikeTotal = totalHits;
  state.heroStrikeIndex = 1;
  state.pendingHeroStrikes = totalHits - 1;
  state.heroAttackCount += 1;
  state.heroLungeTimer = ATTACK_ANIM_DURATION;
  state.heroAttackAnimTimer = ATTACK_ANIM_DURATION;
  state.turnPhase = 'hero_acting';
  state.heroActionTimer = 1.65 + (totalHits - 1) * 0.52;
  const heroUpper = HEROES[state.heroStats.heroId].name.toUpperCase();
  state.turnBannerText =
    totalHits > 1
      ? `TURNO ${state.turnNumber} · ${heroUpper} (${totalHits}×)`
      : `TURNO ${state.turnNumber} · ${heroUpper}`;
  if (deferToFrame3) {
    state.pendingHeroAttack = true;
  } else {
    state.pendingHeroAttack = false;
    releaseHeroAttackVolley(state, 1);
  }
}

/**
 * Tipos que sustentam a vida do bando. Em alcance, o piloto derruba curandeiros
 * antes: cada turno de cura deles anula mais dano do que um ataque comum causa.
 */
const PILOT_PRIORITY_KINDS: ReadonlySet<string> = new Set(['cumadre_fulozinha', 'shaman']);

/**
 * Regras do piloto do Auto-Turno (v10.2).
 * - heavyGuard: defender contra golpe pesado telegrafado (Bloqueio Perfeito);
 * - maxGuardStreak: defesas seguidas no máximo — defender sempre vira casca de
 *   tartaruga que apanha sem vencer, então o piloto sempre volta a atacar;
 * - panicRatio: ameaça do round, em fração da vida+escudo, a partir da qual
 *   defender é questão de sobrevivência (ignora o limite acima).
 */
export const AUTO_PILOT_TUNING = {
  heavyGuard: true,
  maxGuardStreak: 2,
  panicRatio: 0.5,
};

/** true quando um ATACAR neste turno abateria este inimigo (e ele está em alcance). */
function isPilotLethalTarget(state: BattleState, enemy: Enemy, rangeTiles: number): boolean {
  if (Math.abs((enemy.tile ?? xToTile(enemy.x)) - state.heroTile) > rangeTiles) return false;
  const previousFocus = state.focusedEnemyId;
  state.focusedEnemyId = enemy.id;
  const lethal = estimateHeroStrike(state).lethal;
  state.focusedEnemyId = previousFocus;
  return lethal;
}

/**
 * Dano que o inimigo deve causar no próximo round, segundo a intenção visível.
 * Quem só avança ou prepara golpe conta pela metade (ameaça próxima).
 */
function enemyIncomingDamage(enemy: Enemy): number {
  switch (enemy.intentKind) {
    case 'attack':
    case 'ranged':
    case 'shield_attack':
      return enemy.intentValue ?? enemy.atk;
    case 'special_ready':
      return enemy.intentValue ?? Math.round(enemy.atk * 1.5);
    case 'special_prep':
    case 'advance':
      return Math.round(enemy.atk * 0.5);
    default:
      return 0;
  }
}

/**
 * Piloto do Auto-Turno. Além de avançar e atacar, tem instinto de sobrevivência:
 * lê a ameaça do round (predictRoundThreat) e defiende contra golpe pesado
 * telegrafado (Bloqueio Perfeito) ou quando a ameaça é letal. Em alcance, mira
 * abates, depois curandeiros, depois quem rende mais ameaça por ponto de vida.
 * Defesas seguidas têm limite (AUTO_PILOT_TUNING.maxGuardStreak) para o piloto
 * nunca parar de atacar.
 */
export function executeAutoHeroTurn(
  state: BattleState,
  deferToFrame3 = true,
  allowAutoUlt = true
): boolean {
  if (state.outcome !== 'ongoing' || state.heroStats.hp <= 0) return false;
  if (state.turnPhase !== 'hero_ready' && state.turnPhase !== 'wave_intro') return false;

  const alive = state.enemies
    .filter((e) => e.hp > 0)
    .sort((a, b) => (a.tile ?? xToTile(a.x)) - (b.tile ?? xToTile(b.x)));
  if (alive.length === 0) return false;

  const guard = (): boolean => {
    state.pilotGuardStreak += 1;
    return executeHeroTurnAction(state, 'guard');
  };

  if (allowAutoUlt && state.heroStats.ultimateCharge >= 100) {
    state.pilotGuardStreak = 0;
    return executeHeroTurnAction(state, 'ultimate');
  }

  ensureFocusedEnemy(state);
  const heroDef = HEROES[state.heroStats.heroId];
  const rangeTiles = Math.max(1, state.heroStats.attackRangeTiles ?? heroDef.baseRangeTiles);
  const reachable = alive.filter(
    (e) => Math.max(0, (e.tile ?? xToTile(e.x)) - state.heroTile) <= rangeTiles
  );
  const isLethal = (e: Enemy) => isPilotLethalTarget(state, e, rangeTiles);

  // 1) Golpe pesado telegrafado: o Bloqueio Perfeito poupa 75% do dano, devolve
  //    30 de carga e dá um contra-ataque — vale mais que um turno de ataque,
  //    a menos que todo autor de golpe pesado caia com o ataque deste turno.
  const threat = predictRoundThreat(state);
  const pool = state.heroStats.hp + state.heroStats.shield;
  const lethalReady = reachable.some(isLethal);
  const streakCapped = state.pilotGuardStreak >= AUTO_PILOT_TUNING.maxGuardStreak;
  const panic = threat.hits > 0 && threat.total >= pool * AUTO_PILOT_TUNING.panicRatio;

  // 1) Golpe pesado telegrafado: o Bloqueio Perfeito poupa 75% do dano, devolve
  //    30 de carga e dá um contra-ataque — vale mais que um turno de ataque,
  //    a menos que todo autor de golpe pesado caia com o ataque deste turno.
  if (AUTO_PILOT_TUNING.heavyGuard && threat.heavy > 0) {
    const heavyAuthors = alive.filter((e) => e.intentKind === 'special_ready');
    const allAuthorsDie = heavyAuthors.length > 0 && heavyAuthors.every(isLethal);
    if (!allAuthorsDie && (!streakCapped || panic)) {
      return guard();
    }
  }

  // 2) Ameaça que derrubaria o Guardião se ele atacasse: defender é sobreviver
  //    (corta 55% do dano e recarrega o Supremo para virar o jogo).
  if (!lethalReady && panic) {
    return guard();
  }

  state.pilotGuardStreak = 0;

  // 3) Alvo em alcance: escolha do jogador > abate > curandeiro > maior ameaça
  //    por ponto de vida (derruba quem bate forte e está perto de morrer — um
  //    inimigo encouraçado com escudo regenerando pode esperar).
  const pinned = state.focusPinned
    ? alive.find((e) => e.id === state.focusedEnemyId) ?? null
    : null;
  state.focusPinned = false;
  if (reachable.length > 0) {
    const score = (e: Enemy): number => {
      if (isLethal(e)) return Infinity;
      if (PILOT_PRIORITY_KINDS.has(e.kind)) return Number.MAX_SAFE_INTEGER;
      return enemyIncomingDamage(e) / Math.max(1, e.hp + e.shield);
    };
    const best = reachable.reduce((cur, e) => (score(e) > score(cur) ? e : cur), reachable[0]);
    state.focusedEnemyId = (pinned && reachable.includes(pinned) ? pinned : best).id;
    startHeroAttackChain(state, deferToFrame3);
    return true;
  }

  const advanceTile = getAdvanceTileToward(state, pinned ?? alive[0]);
  if (advanceTile !== null) {
    beginHeroAdvance(state, advanceTile);
  } else {
    startHeroAttackChain(state, deferToFrame3);
  }
  return true;
}

function getHeroRangeTiles(state: BattleState): number {
  return Math.max(
    1,
    state.heroStats.attackRangeTiles ?? HEROES[state.heroStats.heroId].baseRangeTiles
  );
}

/**
 * Casa de destino de um avanço em direção a um alvo: sempre para a frente, até
 * PASSO casas e parando adjacente ao alvo. Inimigos no caminho bloqueiam — o
 * Guardião para na última casa livre em vez de dividir a casa com um deles.
 * null quando não há para onde avançar.
 */
function getAdvanceTileToward(state: BattleState, target: Enemy): number | null {
  const heroDef = HEROES[state.heroStats.heroId];
  const moveTiles = Math.max(1, state.heroStats.moveTiles ?? heroDef.baseMoveTiles);
  const targetTile = target.tile ?? xToTile(target.x);
  const maxAdvanceTile = Math.max(state.heroTile, targetTile - 1);
  let nextTile = Math.min(maxAdvanceTile, state.heroTile + moveTiles);
  while (
    nextTile > state.heroTile &&
    state.enemies.some((e) => e.hp > 0 && (e.tile ?? xToTile(e.x)) === nextTile)
  ) {
    nextTile -= 1;
  }
  return nextTile > state.heroTile ? nextTile : null;
}

/**
 * Gasta o turno avançando para a casa indicada. Ao chegar (fase hero_acting) o
 * Guardião ataca o que estiver em alcance ou recebe o escudo de avanço.
 * keepFocusId: alvo do ATACAR manual — ao chegar, só ataca esse inimigo.
 */
function beginHeroAdvance(
  state: BattleState,
  targetTile: number,
  keepFocusId: number | null = null
): void {
  const deltaTiles = targetTile - state.heroTile;
  state.heroGuarding = false;
  state.heroGuardKind = null;
  state.heroAdvanceFocusId = keepFocusId;
  state.heroAdvancedThisTurn = true;
  state.heroTargetTile = targetTile;
  state.heroMovingToTile = true;
  state.turnPhase = 'hero_acting';
  state.heroActionTimer = 1.9;
  state.turnBannerText =
    deltaTiles > 1
      ? `TURNO ${state.turnNumber} · AVANÇO +${deltaTiles} CASAS`
      : `TURNO ${state.turnNumber} · AVANÇO`;
}

export function executeHeroTurnAction(
  state: BattleState,
  action: HeroTurnAction,
  deferToFrame3 = false
): boolean {
  if (state.outcome !== 'ongoing' || state.heroStats.hp <= 0) return false;
  if (state.turnPhase !== 'hero_ready' && state.turnPhase !== 'wave_intro') return false;

  const hasVisibleEnemy = state.enemies.some((e) => e.hp > 0);
  if (!hasVisibleEnemy) return false;

  ensureFocusedEnemy(state);

  if (action === 'guard') {
    state.heroGuarding = true;
    state.heroGuardKind = 'command';
    state.heroGuardAnimTime = 0;
    const maxShield = getMaxHeroShield(state.heroStats);
    const rawGuardShield = Math.max(
      16,
      Math.round(
        state.heroStats.waveShield * 0.35 +
          state.heroStats.maxHp * 0.1 +
          Math.min(36, state.heroStats.armor * 1.5)
      )
    );
    const guardShield = Math.max(0, Math.min(rawGuardShield, maxShield - state.heroStats.shield));
    state.heroStats.shield += guardShield;
    // Carga base modesta: defender "no vazio" rende pouco. Cada golpe bloqueado
    // devolve carga (damageHero), e golpe pesado telegrafado dá Bloqueio Perfeito.
    const ultGain = state.heroStats.dailyMutators.includes('swift_ult') ? 13 : 10;
    state.heroStats.ultimateCharge = Math.min(100, state.heroStats.ultimateCharge + ultGain);
    state.onboarding.dodged = true;
    state.telemetry.dodgesPerformed += 1;
    spawnParticles(state, state.heroX, GROUND_Y - 30, '#14b8a6', 14, 1.0);
    addFloatingText(
      state,
      state.heroX,
      GROUND_Y - 110,
      guardShield > 0 ? `+${guardShield} ESCUDO` : 'ESCUDO MÁX.',
      '#5eead4',
      0.9
    );
    sound.playDash();
    state.turnPhase = 'hero_acting';
    state.heroActionTimer = 0.36;
    state.turnBannerText = `TURNO ${state.turnNumber} · DEFESA`;
    return true;
  }

  if (action === 'ultimate') {
    if (!triggerUltimate(state)) return false;
    state.heroGuarding = false;
    state.heroGuardKind = null;
    state.turnPhase = 'hero_acting';
    state.heroActionTimer = 1.25;
    state.turnBannerText = `TURNO ${state.turnNumber} · SUPREMO`;
    return true;
  }

  // ATACAR mira o alvo focado. Fora de alcance o turno vira avanço na direção
  // dele — alcance e posição passam a ser uma decisão do jogador.
  const focused = state.enemies.find((e) => e.id === state.focusedEnemyId && e.hp > 0);
  let advancing = false;
  if (focused) {
    const focusedTile = focused.tile ?? xToTile(focused.x);
    if (Math.abs(focusedTile - state.heroTile) > getHeroRangeTiles(state)) {
      const advanceTile = getAdvanceTileToward(state, focused);
      if (advanceTile !== null) {
        beginHeroAdvance(state, advanceTile, focused.id);
        advancing = true;
      } else {
        // Outro inimigo bloqueia o caminho: sem casa livre até o alvo, o golpe
        // cai em quem está na frente (se houver algum em alcance).
        const blocker = state.enemies
          .filter((e) => e.hp > 0)
          .sort((a, b) => (a.tile ?? xToTile(a.x)) - (b.tile ?? xToTile(b.x)))[0];
        if (blocker) state.focusedEnemyId = blocker.id;
      }
    }
  }
  if (!advancing) {
    startHeroAttackChain(state, deferToFrame3);
  }
  return true;
}

function releaseHeroAttackVolley(state: BattleState, strikeNumber = 1): void {
  if (state.outcome !== 'ongoing' || state.heroStats.hp <= 0) return;
  const alive = state.enemies.filter((e) => e.hp > 0);
  if (alive.length === 0) return;
  ensureFocusedEnemy(state);

  const heroDef = HEROES[state.heroStats.heroId];
  const heroAtk = getEffectiveHeroAtk(state.heroStats);
  const atkSynergy = state.activeSynergies.includes('Ataque');
  const guaraFury =
    state.heroStats.heroId === 'tupa_guara' && state.heroStats.hp / state.heroStats.maxHp < 0.6;
  const tupaTotemHaste = state.heroStats.runRelics.includes('tupa_totem') ? 0.8 : 1;
  const effectiveInterval =
    state.heroStats.attackInterval *
    (atkSynergy ? 0.9 : 1) *
    (guaraFury ? 0.8 : 1) *
    tupaTotemHaste;
  const dmgSynergyMult = atkSynergy ? 1.25 : 1.0;

  const baseUltGain =
    strikeNumber > 1
      ? state.heroStats.dailyMutators.includes('swift_ult')
        ? 12
        : 8
      : state.heroStats.dailyMutators.includes('swift_ult')
        ? 26
        : 18;
  const tupaCorruptUltMult =
    state.heroStats.heroId === 'tupa_guara' && state.heroStats.corruptedMutationActive ? 1.18 : 1;
  state.heroStats.ultimateCharge = Math.min(
    100,
    state.heroStats.ultimateCharge + Math.round(baseUltGain * tupaCorruptUltMult)
  );
  sound.playAttack();

  if (state.heroStrikeTotal > 1) {
    addFloatingText(
      state,
      state.heroX,
      GROUND_Y - 114,
      `GOLPE ${strikeNumber}/${state.heroStrikeTotal}`,
      '#fef08a',
      0.86
    );
  }

  const curupiraGuaranteedCrit =
    state.heroStats.heroId === 'curupira' && state.heroAttackCount % 4 === 0;
  const anomalyCritBonus = state.anomaly?.id === 'ember_rain' ? 0.25 : 0;
  const effectiveCritChance = Math.min(0.98, state.heroStats.critChance + anomalyCritBonus);

  const heroId = state.heroStats.heroId;
  const isCorrupted = Boolean(state.heroStats.corruptedMutationActive);

  // Haste bonus strike from attackInterval upgrades / relics / synergies
  const speedRatio = heroDef.baseAttackInterval / Math.max(0.2, effectiveInterval);
  let strikes = state.heroStats.multiStrike;
  if (strikeNumber === 1) {
    if (speedRatio >= 1.55) {
      strikes += 1;
      addFloatingText(state, state.heroX, GROUND_Y - 96, 'GOLPE RÁPIDO!', '#fde047', 0.95);
    } else if (speedRatio > 1.05) {
      const extraChance = Math.min(0.85, (speedRatio - 1) * 1.15);
      if (Math.random() < extraChance) {
        strikes += 1;
        addFloatingText(state, state.heroX, GROUND_Y - 96, 'GOLPE RÁPIDO!', '#fde047', 0.95);
      }
    }
  }

  const rangeTiles = Math.max(1, state.heroStats.attackRangeTiles ?? heroDef.baseRangeTiles);
  const inRange = alive.filter(
    (e) => Math.abs((e.tile ?? xToTile(e.x)) - state.heroTile) <= rangeTiles
  );
  const pool = inRange.length > 0 ? inRange : alive;
  const focused = pool.find((e) => e.id === state.focusedEnemyId);
  const others = pool
    .filter((e) => e.id !== state.focusedEnemyId)
    .sort((a, b) =>
      heroId === 'iara' ? a.hp / a.maxHp - b.hp / b.maxHp : Math.abs(a.x - state.heroX) - Math.abs(b.x - state.heroX)
    );
  const targetable = focused ? [focused, ...others] : others;

  for (let s = 0; s < strikes; s++) {
    const target = targetable[Math.min(s, targetable.length - 1)];
    const isCrit = curupiraGuaranteedCrit || Math.random() < effectiveCritChance;
    const baseStrikeDmg = heroAtk * dmgSynergyMult * (isCrit ? state.heroStats.critMult : 1);
    const dirSign = target.x >= state.heroX ? 1 : -1;

    if (heroId === 'mapinguari') {
      const isSupreme = hasFusion(state, 'supreme_mapinguari');
      const shieldWaveBonus = isSupreme ? Math.round(state.heroStats.shield * 0.2) : 0;
      const startX = state.heroX + 26 * dirSign;
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: GROUND_Y - 12 - s * 4,
        vx: dirSign * 460,
        vy: 0,
        radius: isSupreme ? 18 : 13,
        damage: baseStrikeDmg + shieldWaveBonus,
        isCrit,
        color: isCorrupted ? '#c084fc' : isSupreme ? '#fde047' : heroDef.accentColor,
        style: heroDef.projectileStyle,
        splashRadius: state.heroStats.splashRadius + (isCorrupted ? 55 : 0),
        targetId: target.id,
        trail: [],
        behavior: 'seismic_wave',
        pierceLeft: isSupreme ? 4 : 2,
        knockbackForce: isSupreme ? 30 : 20,
        stunDuration: isSupreme ? 0.45 : 0,
        isSupreme,
        isCorrupted,
      });
    } else if (heroId === 'curupira') {
      const isSupreme = hasFusion(state, 'supreme_curupira');
      const startX = state.heroX + 24 * dirSign;
      const startY = GROUND_Y - 36 + (s - (strikes - 1) / 2) * 8;
      const dx = target.x - startX;
      const dy = target.y - startY;
      const baseAngle = Math.atan2(dy, dx);
      const fanOffset = strikes > 1 ? (s - (strikes - 1) / 2) * 0.06 : 0;
      const speed = 740;
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: Math.cos(baseAngle + fanOffset) * speed,
        vy: Math.sin(baseAngle + fanOffset) * speed,
        radius: curupiraGuaranteedCrit ? 8.5 : 6.5,
        damage: baseStrikeDmg,
        isCrit,
        color: isSupreme && isCrit ? '#fef08a' : heroDef.accentColor,
        style: heroDef.projectileStyle,
        splashRadius: state.heroStats.splashRadius,
        targetId: target.id,
        trail: [],
        behavior: 'ember_arrow',
        pierceLeft: curupiraGuaranteedCrit ? (isSupreme ? 3 : 2) : 0,
        leaveFireTrail: curupiraGuaranteedCrit,
        solarBurst: isSupreme && isCrit,
        isSupreme,
        isCorrupted,
      });
    } else if (heroId === 'cuca') {
      const isSupreme = hasFusion(state, 'supreme_cuca');
      const startX = state.heroX + 22 * dirSign;
      const startY = GROUND_Y - 40 + (s - (strikes - 1) / 2) * 6;
      const dx = target.x - startX;
      const dy = target.y - startY;
      const gravity = 920;
      const flightTime = clamp(Math.abs(dx) / 480, 0.36, 0.68);
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: dx / flightTime,
        vy: (dy - 0.5 * gravity * flightTime * flightTime) / flightTime,
        radius: 9.5,
        damage: baseStrikeDmg,
        isCrit,
        color: isSupreme ? '#bef264' : heroDef.accentColor,
        style: heroDef.projectileStyle,
        splashRadius: Math.max(58, state.heroStats.splashRadius),
        targetId: target.id,
        trail: [],
        behavior: 'alchemy_bomb',
        gravity,
        spawnAcidPool: true,
        splitCount: isSupreme ? 1 : 0,
        knockbackForce: isCorrupted ? 22 : 0,
        isSupreme,
        isCorrupted,
      });
    } else if (heroId === 'tupa_guara') {
      const isSupreme = hasFusion(state, 'supreme_tupa_guara');
      const startX = state.heroX + 24 * dirSign;
      const startY = GROUND_Y - 36 + (s - (strikes - 1) / 2) * 10;
      const dx = target.x - startX;
      const dy = target.y - startY;
      const len = Math.max(1, Math.hypot(dx, dy));
      const speed = 540;
      const spawnAxe = (yOffset: number) => {
        state.projectiles.push({
          id: state.nextId++,
          fromHero: true,
          x: startX,
          y: startY + yOffset,
          vx: (dx / len) * speed,
          vy: (dy / len) * speed * 0.45,
          radius: isSupreme ? 12 : 10,
          damage: baseStrikeDmg,
          isCrit,
          color: isSupreme ? '#67e8f9' : heroDef.accentColor,
          style: heroDef.projectileStyle,
          splashRadius: state.heroStats.splashRadius,
          targetId: target.id,
          trail: [],
          behavior: 'boomerang',
          pierceLeft: 99,
          returning: false,
          elapsed: 0,
          maxOutTime: 0.52,
          isSupreme,
          isCorrupted,
        });
      };
      spawnAxe(isSupreme ? -14 : 0);
      if (isSupreme && s === 0) {
        spawnAxe(14);
      }
    } else if (heroId === 'saci_perere') {
      const isSupreme = hasFusion(state, 'supreme_saci_perere');
      const startX = state.heroX + 24 * dirSign;
      const startY = GROUND_Y - 30 + (s - (strikes - 1) / 2) * 8;
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: dirSign * 490,
        vy: 0,
        radius: isSupreme ? 15 : 12,
        damage: baseStrikeDmg * (isCorrupted ? 1.22 : 1),
        isCrit,
        color: isSupreme ? '#facc15' : '#22d3ee',
        style: heroDef.projectileStyle,
        splashRadius: state.heroStats.splashRadius + (isSupreme ? 20 : 0),
        targetId: target.id,
        trail: [],
        behavior: 'whirlwind_bolt',
        pierceLeft: isSupreme ? 3 : 1,
        knockbackForce: isSupreme ? 42 : 28,
        isSupreme,
        isCorrupted,
      });
    } else if (heroId === 'lobisomem') {
      const isSupreme = hasFusion(state, 'supreme_lobisomem');
      const startX = state.heroX + 28 * dirSign;
      const startY = GROUND_Y - 26 + (s - (strikes - 1) / 2) * 10;
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: dirSign * 520,
        vy: 0,
        radius: isSupreme ? 16 : 13,
        damage: baseStrikeDmg,
        isCrit,
        color: isSupreme ? '#f43f5e' : '#fb7185',
        style: heroDef.projectileStyle,
        splashRadius: state.heroStats.splashRadius + (isSupreme ? 32 : 0),
        targetId: target.id,
        trail: [],
        behavior: 'lunar_claw',
        pierceLeft: isSupreme ? 2 : 1,
        knockbackForce: 18,
        isSupreme,
        isCorrupted,
      });
    } else if (heroId === 'mula_sem_cabeca') {
      const isSupreme = hasFusion(state, 'supreme_mula_sem_cabeca');
      const chargeTiles = state.mulaChargeBonusReady ?? 0;
      if (s === strikes - 1) {
        state.mulaChargeBonusReady = 0;
      }
      const chargeMult = 1 + chargeTiles * 0.22;
      if (chargeTiles > 0 && s === 0) {
        addFloatingText(state, state.heroX, GROUND_Y - 98, `GALOPE +${Math.round(chargeTiles * 22)}%!`, '#fb923c', 1.0);
      }
      const startX = state.heroX + 26 * dirSign;
      const startY = GROUND_Y - 28 + (s - (strikes - 1) / 2) * 8;
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: dirSign * 500,
        vy: 0,
        radius: isSupreme ? 16 : 13,
        damage: Math.round(baseStrikeDmg * chargeMult * (isCorrupted ? 1.28 : 1)),
        isCrit,
        color: isSupreme ? '#fde047' : '#fb923c',
        style: heroDef.projectileStyle,
        splashRadius: state.heroStats.splashRadius + (isSupreme ? 38 : 0),
        targetId: target.id,
        trail: [],
        behavior: 'flame_charge',
        pierceLeft: isSupreme ? 2 : 1,
        knockbackForce: 26,
        leaveFireTrail: true,
        isSupreme,
        isCorrupted,
      });
    } else if (heroId === 'boto_cor_de_rosa') {
      const isSupreme = hasFusion(state, 'supreme_boto_cor_de_rosa');
      const startX = state.heroX + 24 * dirSign;
      const startY = GROUND_Y - 34 + (s - (strikes - 1) / 2) * 9;
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: dirSign * 470,
        vy: 0,
        radius: isSupreme ? 14 : 11,
        damage: baseStrikeDmg,
        isCrit,
        color: isSupreme ? '#f9a8d4' : '#f472b6',
        style: heroDef.projectileStyle,
        splashRadius: state.heroStats.splashRadius,
        targetId: target.id,
        trail: [],
        behavior: 'charm_wave',
        pierceLeft: isSupreme ? 2 : 1,
        knockbackForce: 14,
        isSupreme,
        isCorrupted,
      });
    } else if (heroId === 'vitoria_regia') {
      const isSupreme = hasFusion(state, 'supreme_vitoria_regia');
      const startX = state.heroX + 26 * dirSign;
      const startY = GROUND_Y - 30 + (s - (strikes - 1) / 2) * 10;
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: dirSign * 455,
        vy: 0,
        radius: isSupreme ? 16 : 13,
        damage: Math.round(baseStrikeDmg * (isSupreme ? 1.25 : 1)),
        isCrit,
        color: isSupreme ? '#a3e635' : '#4ade80',
        style: heroDef.projectileStyle,
        splashRadius: state.heroStats.splashRadius + (isSupreme ? 26 : 0),
        targetId: target.id,
        trail: [],
        behavior: 'thorn_whip',
        pierceLeft: isSupreme ? 2 : 1,
        knockbackForce: 18,
        isSupreme,
        isCorrupted,
      });
    } else {
      // Iara: Homing Abyssal Scythe
      const isSupreme = hasFusion(state, 'supreme_iara');
      const startX = state.heroX + 24 * dirSign;
      const startY = GROUND_Y - 38;
      state.projectiles.push({
        id: state.nextId++,
        fromHero: true,
        x: startX,
        y: startY,
        vx: dirSign * 420,
        vy: -140 + (s - (strikes - 1) / 2) * 45,
        radius: isSupreme ? 11 : 9,
        damage: baseStrikeDmg,
        isCrit,
        color: isSupreme ? '#5eead4' : heroDef.accentColor,
        style: heroDef.projectileStyle,
        splashRadius: state.heroStats.splashRadius,
        targetId: target.id,
        trail: [],
        behavior: 'homing_scythe',
        homingStrength: 6.2,
        vortexOnKill: true,
        isSupreme,
        isCorrupted,
      });
    }
  }

  // Rajada da Tempestade Fusion: extra sky spark on every attack turn (65% ATK)
  if (hasFusion(state, 'fusion_rajada_tempestade') && targetable.length > 0) {
    const sparkTarget = targetable[Math.floor(Math.random() * targetable.length)];
    pushLightningArc(state, {
      id: state.nextId++,
      points: [
        { x: sparkTarget.x + (Math.random() - 0.5) * 16, y: 24 },
        { x: sparkTarget.x + (Math.random() - 0.5) * 14, y: sparkTarget.y * 0.52 },
        { x: sparkTarget.x, y: sparkTarget.y },
      ],
      timer: 0.22,
      maxTimer: 0.22,
      color: '#38bdf8',
    });
    damageEnemy(state, sparkTarget, heroAtk * dmgSynergyMult * 0.65, false, false, 6);
  }

  // Tupã-Guará: Garras de Raio heavy sky bolt every 5th hero attack
  if (
    (state.heroStats.acquiredSkills['tupa_claws'] ?? 0) > 0 &&
    state.heroAttackCount % 5 === 0 &&
    targetable.length > 0
  ) {
    const boltTarget = targetable[0];
    pushLightningArc(state, {
      id: state.nextId++,
      points: [
        { x: boltTarget.x + (Math.random() - 0.5) * 18, y: 12 },
        { x: boltTarget.x + (Math.random() - 0.5) * 14, y: boltTarget.y * 0.5 },
        { x: boltTarget.x, y: boltTarget.y },
      ],
      timer: 0.3,
      maxTimer: 0.3,
      color: '#38bdf8',
    });
    damageEnemy(state, boltTarget, heroAtk * dmgSynergyMult * 1.85, true, true, 16);
    spawnParticles(state, boltTarget.x, boltTarget.y, '#22d3ee', 12, 1.2);
    addFloatingText(
      state,
      boltTarget.x,
      boltTarget.y - boltTarget.radius - 32,
      'RAIO CELESTE!',
      '#22d3ee',
      1.12
    );
  }
}

/**
 * Gasta o turno do inimigo telegrafando um golpe pesado (sem dano). Retorna true
 * quando o golpe foi armado — ele cai no próximo turno de ataque deste inimigo.
 */
function armHeavyAttack(state: BattleState, enemy: Enemy): boolean {
  const heavy = getHeavyAttack(enemy);
  if (!heavy || enemy.heavyReady || (enemy.heavyTurnCount ?? 0) < heavy.every) return false;
  enemy.heavyReady = true;
  enemy.combatState = 'TELEGRAPH';
  addFloatingText(
    state,
    enemy.x,
    enemy.y - enemy.radius - 34,
    `⚠ PREPARA: ${heavy.name.toUpperCase()}`,
    '#fde047',
    1.1
  );
  sound.playHeavyTelegraph();
  refreshEnemyIntents(state);
  return true;
}

/**
 * Dano do golpe que o inimigo desfere agora. Golpes pesados telegrafados causam
 * múltiplo do ATK e contam como acerto pesado para o Bloqueio Perfeito.
 */
function resolveEnemyStrike(state: BattleState, enemy: Enemy): { damage: number; isHeavy: boolean } {
  const charmMult = (enemy.charmedTurns ?? 0) > 0 ? 0.65 : 1;
  if ((enemy.charmedTurns ?? 0) > 0) {
    enemy.charmedTurns = Math.max(0, (enemy.charmedTurns ?? 0) - 1);
    addFloatingText(state, enemy.x, enemy.y - enemy.radius - 26, 'ENFEITIÇADO -35%', '#f472b6', 0.9);
  }
  const heavy = getHeavyAttack(enemy);
  if (heavy && enemy.heavyReady) {
    enemy.heavyReady = false;
    enemy.heavyTurnCount = 0;
    addFloatingText(
      state,
      enemy.x,
      enemy.y - enemy.radius - 40,
      `${heavy.name.toUpperCase()}!`,
      '#fb7185',
      1.05
    );
    addTrauma(state, 0.3);
    sound.playBossSlam();
    return { damage: Math.round(enemy.atk * heavy.mult * charmMult), isHeavy: true };
  }
  enemy.heavyTurnCount = (enemy.heavyTurnCount ?? 0) + 1;
  return { damage: Math.round(enemy.atk * charmMult), isHeavy: false };
}

function executeBossSpecialNow(state: BattleState, enemy: Enemy): void {
  const isChapterBoss = state.wave % state.chapter.wavesPerChapter === 0;
  const impactX = state.heroX;
  enemy.telegraphedSpecialReady = false;
  enemy.specialTelegraph = 0;
  enemy.specialCooldown = enemy.bossPhase === 2 ? 0 : 1;
  enemy.bossCycleIndex += 1;

  if (enemy.specialKind === 'summon') {
    const desired = enemy.bossPhase === 2 ? 2 : 1;
    let spawned = 0;
    for (let k = 0; k < desired; k++) {
      if (state.enemies.length >= 5) break;
      const spawnX = clamp(enemy.x - 60 - k * 54, 420, ARENA_WIDTH - 40);
      const minion = createSummonedEnemy(
        'goblin',
        spawnX,
        GROUND_Y,
        state.wave,
        state.chapter,
        state.director,
        state.heroStats.oaths,
        state.nextId++
      );
      minion.homeX = spawnX;
      minion.turnAnimPhase = 'idle';
      minion.turnAnimTimer = 0;
      minion.combatState = 'IDLE';
      state.enemies.push(minion);
      spawnParticles(state, spawnX, GROUND_Y - 18, '#34d399', 10, 1.0);
      spawnImpactVfx(state, 'bossRoots', spawnX, GROUND_Y + 6, 112, 72, 0.5, { anchorBottom: true });
      spawned += 1;
    }
    if (spawned > 0) {
      state.totalEnemiesInWave += spawned;
      assignTurnSlots(state.enemies, true, state.heroStats.oaths);
      refreshEnemyIntents(state);
      addFloatingText(
        state,
        enemy.x - 42,
        GROUND_Y - 64,
        `+${spawned} ANHANGÁ!`,
        '#34d399',
        1.08
      );
    }
    sound.playHealBeam();
  } else if (enemy.specialKind === 'rune_volley') {
    enemy.pendingVolleyShots = enemy.bossPhase === 2 ? 3 : 2;
    enemy.pendingVolleyTimer = 0.01;
    spawnParticles(state, enemy.x - enemy.radius, enemy.y - 6, '#c084fc', 16, 1.2);
    addTrauma(state, 0.28);
    sound.playBossSlam();
  } else if (enemy.specialKind === 'cursed_pool') {
    spawnParticles(state, impactX, GROUND_Y - 8, '#a855f7', 22, 1.5);
    spawnParticles(state, impactX, GROUND_Y - 8, '#be123c', 12, 1.2);
    spawnShockwave(state, impactX, GROUND_Y - 10, 110, '#c084fc', 4, 0.42);
    spawnImpactVfx(state, 'iaraVortex', impactX, GROUND_Y - 12, 116, 96, 0.52, { additive: true });
    addTrauma(state, 0.5);
    state.hitStopTimer = Math.max(state.hitStopTimer, 0.05);
    sound.playBossSlam();
    const hit = damageHero(state, enemy.atk * 1.4, enemy, true);
    if (hit && enemy.hp > 0) {
      const drainHeal = Math.max(1, Math.round(enemy.maxHp * 0.08));
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + drainHeal);
      addFloatingText(
        state,
        enemy.x,
        enemy.y - enemy.radius - 28,
        `+${drainHeal} DRENO`,
        '#c084fc',
        1.05
      );
    }
    spawnGroundHazard(state, 'lavra_maldita', impactX, 82, enemy.atk * 0.5, 2.0, true);
  } else if (enemy.specialKind === 'fire_pillars') {
    const positions = getBossPillarPositions(impactX, getBossPillarCount(enemy.bossPhase));
    addTrauma(state, 0.58);
    state.hitStopTimer = Math.max(state.hitStopTimer, 0.05);
    sound.playBossSlam();
    for (const px of positions) {
      spawnParticles(state, px, GROUND_Y - 12, '#f97316', 16, 1.5);
      spawnParticles(state, px, GROUND_Y - 38, '#fde047', 8, 1.1);
      spawnShockwave(state, px, GROUND_Y - 12, 74, '#fb923c', 3.5, 0.4);
      spawnImpactVfx(state, 'fireBurst', px, GROUND_Y - 36, 108, 108, 0.5, { additive: true });
      spawnImpactVfx(state, 'fireRing', px, GROUND_Y + 6, 96, 48, 0.48, { anchorBottom: true, additive: true });
    }
    damageHero(state, enemy.atk * 1.45, enemy, true);
    spawnGroundHazard(state, 'brasa_boitata', impactX, 80, enemy.atk * 0.45, 2.0, true);
  } else if (enemy.specialKind === 'hydro_beam') {
    const startX = enemy.x - enemy.radius * 0.8;
    const endX = state.heroX;
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      const px = startX + ((endX - startX) * s) / steps;
      spawnParticles(state, px, GROUND_Y - 36, s % 2 === 0 ? '#22d3ee' : '#38bdf8', 3, 1.15);
    }
    addTrauma(state, 0.48);
    state.hitStopTimer = Math.max(state.hitStopTimer, 0.05);
    state.bossBeams.push({
      id: state.nextId++,
      fromX: enemy.x - enemy.radius * 0.6,
      fromY: enemy.y - 12,
      toX: state.heroX,
      toY: GROUND_Y - 34,
      color: '#06b6d4',
      coreColor: '#ecfeff',
      width: 24,
      timer: 0.48,
      maxTimer: 0.48,
    });
    spawnShockwave(state, state.heroX, GROUND_Y - 30, 88, '#22d3ee', 3.5, 0.42);
    spawnImpactVfx(state, 'iaraDroplets', state.heroX, GROUND_Y - 30, 98, 98, 0.48, { additive: true });
    sound.playBossSlam();
    addFloatingText(state, enemy.x - 36, enemy.y - enemy.radius - 30, 'JATO ABISSAL!', '#22d3ee', 1.18);
    damageHero(state, enemy.atk * 1.45, enemy, true);
  } else if (enemy.specialKind === 'tidal_coil') {
    // Couraça Fluvial: +12% da vida como escudo, até um teto fixo. Antes somava
    // 45% do escudo máximo e subia o teto a cada uso — crescia em progressão
    // geométrica e blindava a Boiúna em qualquer luta longa.
    const couracaCap = Math.max(
      Math.round(enemy.maxHp * ENEMY_EFFECT_SHIELD_CAP_RATIO),
      Math.round(enemy.maxShield)
    );
    const shieldGain = enemy.shield >= couracaCap
      ? 0
      : Math.min(Math.max(35, Math.round(enemy.maxHp * 0.12)), couracaCap - enemy.shield);
    enemy.shield += shieldGain;
    enemy.maxShield = Math.max(enemy.maxShield, enemy.shield);
    spawnParticles(state, enemy.x, enemy.y, '#38bdf8', 16, 1.25);
    spawnParticles(state, enemy.x, enemy.y, '#2dd4bf', 10, 1.0);
    spawnImpactVfx(state, 'iaraVortex', enemy.x, enemy.y - 10, 110, 110, 0.5, { additive: true });
    addFloatingText(
      state,
      enemy.x,
      enemy.y - enemy.radius - 28,
      shieldGain > 0 ? `+${shieldGain} COURAÇA!` : 'COURAÇA NO LIMITE',
      '#38bdf8',
      1.12
    );
    sound.playShieldBreak();
    const boltDir = enemy.x >= state.heroX ? -1 : 1;
    state.projectiles.push({
      id: state.nextId++,
      fromHero: false,
      x: enemy.x + boltDir * enemy.radius,
      y: enemy.y - 10,
      vx: 500 * boltDir,
      vy: 0,
      radius: 8,
      damage: Math.round(enemy.atk * 0.85),
      isCrit: false,
      color: '#22d3ee',
      style: 'enemy_bolt',
      enemyVfx: 'hydro_jet',
      splashRadius: 0,
      trail: [],
      // O prato anuncia ESPECIAL: defender tem que valer Bloqueio Perfeito.
      isHeavy: true,
    });
  } else if (enemy.specialKind === 'spectral_hunt') {
    state.bossBeams.push({
      id: state.nextId++,
      fromX: enemy.x - enemy.radius * 0.6,
      fromY: enemy.y - 16,
      toX: Math.max(40, state.heroX - 24),
      toY: GROUND_Y - 30,
      color: '#06b6d4',
      coreColor: '#fecdd3',
      width: 30,
      timer: 0.52,
      maxTimer: 0.52,
    });
    spawnShockwave(state, state.heroX, GROUND_Y - 30, 102, '#2dd4bf', 4, 0.45);
    spawnImpactVfx(state, 'iaraSlash', state.heroX, GROUND_Y - 30, 114, 104, 0.46, { additive: true, flipX: true });
    spawnImpactVfx(state, 'tupaThunder', state.heroX, GROUND_Y + 4, 96, 140, 0.48, { anchorBottom: true, additive: true });
    spawnParticles(state, state.heroX, GROUND_Y - 28, '#22d3ee', 14, 1.3);
    addTrauma(state, 0.5);
    sound.playBossSlam();
    addFloatingText(state, enemy.x - 36, enemy.y - enemy.radius - 30, 'CAÇADA ESPECTRAL!', '#22d3ee', 1.18);
    damageHero(state, enemy.atk * 1.45, enemy, true);
  } else {
    spawnParticles(state, impactX, GROUND_Y - 8, '#f59e0b', 24, 1.7);
    spawnParticles(state, impactX, GROUND_Y - 8, '#f87171', 12, 1.3);
    spawnShockwave(state, impactX, GROUND_Y - 12, 128, '#f59e0b', 4.5, 0.44);
    spawnImpactVfx(
      state,
      state.chapter.id === 1 && !enemy.bossVariant ? 'bossRoots' : 'mapinguariFissure',
      impactX,
      GROUND_Y + 6,
      state.chapter.id === 1 && !enemy.bossVariant ? 126 : 124,
      state.chapter.id === 1 && !enemy.bossVariant ? 82 : 98,
      0.52,
      { anchorBottom: true }
    );
    addTrauma(state, 0.55);
    state.hitStopTimer = Math.max(state.hitStopTimer, 0.055);
    sound.playBossSlam();
    damageHero(state, enemy.atk * 1.55, enemy, true);
    if (isChapterBoss && state.chapter.id === 4) {
      spawnGroundHazard(state, 'brasa_boitata', impactX, 88, enemy.atk * 0.5, 2.0, true);
    }
  }
}

export function stepBattleState(
  state: BattleState,
  dt: number,
  autoUltimate = false,
  input?: BattleInput
): void {
  const clampedDt = Math.min(dt, 0.05);

  if (state.trauma > 0) state.trauma = Math.max(0, state.trauma - clampedDt * 1.8);
  if (state.ultimateFlashTimer > 0) {
    state.ultimateFlashTimer = Math.max(0, state.ultimateFlashTimer - clampedDt);
  }
  if (state.ultimateCutInTimer > 0) {
    state.ultimateCutInTimer = Math.max(0, state.ultimateCutInTimer - clampedDt);
  }
  if (state.bossCutInTimer > 0) {
    state.bossCutInTimer = Math.max(0, state.bossCutInTimer - clampedDt);
  }
  if (state.ultNoTargetTimer > 0) {
    state.ultNoTargetTimer = Math.max(0, state.ultNoTargetTimer - clampedDt);
  }

  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - clampedDt);
    return;
  }

  for (let i = state.bossBeams.length - 1; i >= 0; i--) {
    state.bossBeams[i].timer -= clampedDt;
    if (state.bossBeams[i].timer <= 0) removeSwapLast(state.bossBeams, i);
  }
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i];
    sw.timer -= clampedDt;
    const progress = 1 - Math.max(0, sw.timer) / Math.max(0.01, sw.maxTimer);
    sw.radius = 10 + (sw.maxRadius - 10) * (1 - Math.pow(1 - progress, 2));
    if (sw.timer <= 0) removeSwapLast(state.shockwaves, i);
  }
  for (let i = state.impactVfx.length - 1; i >= 0; i--) {
    state.impactVfx[i].timer -= clampedDt;
    if (state.impactVfx[i].timer <= 0) removeSwapLast(state.impactVfx, i);
  }

  if (state.heroLungeTimer > 0) state.heroLungeTimer = Math.max(0, state.heroLungeTimer - clampedDt);
  if (state.heroAttackAnimTimer > 0) {
    state.heroAttackAnimTimer = Math.max(0, state.heroAttackAnimTimer - clampedDt);
  }
  if (state.heroGuarding && state.heroStats.hp > 0) {
    state.heroGuardAnimTime += clampedDt;
  }
  if (state.heroStats.hp <= 0) {
    state.heroDeathAnimTime += clampedDt;
  }
  if (state.pendingHeroAttack && state.outcome === 'ongoing' && state.heroStats.hp > 0) {
    const attackElapsed = ATTACK_ANIM_DURATION - state.heroAttackAnimTimer;
    if (attackElapsed >= ATTACK_DAMAGE_FRAME / SPRITE_ROW_FPS.attack) {
      state.pendingHeroAttack = false;
      releaseHeroAttackVolley(state, state.heroStrikeIndex || 1);
    }
  }
  if (state.heroHitFlashTimer > 0) {
    state.heroHitFlashTimer = Math.max(0, state.heroHitFlashTimer - clampedDt);
  }
  if (state.heroSpecialTimer > 0) {
    state.heroSpecialTimer = Math.max(0, state.heroSpecialTimer - clampedDt);
  }
  if (state.heroDodgeCooldown > 0) {
    state.heroDodgeCooldown = Math.max(0, state.heroDodgeCooldown - clampedDt);
  }
  if (state.heroDodgeTimer > 0) {
    state.heroDodgeTimer = Math.max(0, state.heroDodgeTimer - clampedDt);
  }
  if (state.heroInvulnTimer > 0) {
    state.heroInvulnTimer = Math.max(0, state.heroInvulnTimer - clampedDt);
  }
  if (state.autoEvadeTimer > 0) {
    state.autoEvadeTimer = Math.max(0, state.autoEvadeTimer - clampedDt);
  }
  if (state.muralhaShockCooldown > 0) {
    state.muralhaShockCooldown = Math.max(0, state.muralhaShockCooldown - clampedDt);
  }
  if (state.tidalWaveTimer > 0) {
    state.tidalWaveTimer = Math.max(0, state.tidalWaveTimer - clampedDt);
  }

  for (let i = state.afterimages.length - 1; i >= 0; i--) {
    const img = state.afterimages[i];
    img.life += clampedDt;
    if (img.life >= img.maxLife) {
      removeSwapLast(state.afterimages, i);
      continue;
    }
    img.alpha = Math.max(0, (1 - img.life / img.maxLife) * 0.6);
  }

  for (let i = state.healBeams.length - 1; i >= 0; i--) {
    const beam = state.healBeams[i];
    beam.timer -= clampedDt;
    if (beam.timer <= 0) removeSwapLast(state.healBeams, i);
  }

  for (let i = state.groundHazards.length - 1; i >= 0; i--) {
    const hazard = state.groundHazards[i];
    if (state.outcome === 'ongoing' && hazard.timer > 0) {
      if (hazard.hostile) {
        if (Math.random() < clampedDt * 8) {
          const particleColor =
            hazard.kind === 'lavra_maldita' ? '#a855f7' : '#f97316';
          spawnParticles(
            state,
            hazard.x + (Math.random() - 0.5) * hazard.radius * 1.4,
            GROUND_Y - 4,
            particleColor,
            1,
            0.5
          );
        }
      } else if (Math.random() < clampedDt * 9) {
        const particleColor =
          hazard.kind === 'fire' ? '#fb923c' : hazard.kind === 'acid' ? '#a3e635' : '#f59e0b';
        spawnParticles(
          state,
          hazard.x + (Math.random() - 0.5) * hazard.radius * 1.4,
          GROUND_Y - 4,
          particleColor,
          1,
          0.45
        );
      }
    }
    if (hazard.timer <= 0) state.groundHazards.splice(i, 1);
  }

  for (let i = state.dyingEnemies.length - 1; i >= 0; i--) {
    const de = state.dyingEnemies[i];
    de.timer += clampedDt;
    if (de.timer >= de.maxTimer) {
      removeSwapLast(state.dyingEnemies, i);
    }
  }

  for (let i = state.flyingBalls.length - 1; i >= 0; i--) {
    const fb = state.flyingBalls[i];
    fb.t += clampedDt;
    const p = Math.min(1, fb.t / fb.duration);
    const ease = 1 - Math.pow(1 - p, 2);
    const arcLift = Math.sin(p * Math.PI) * 58;
    fb.x = fb.startX + (fb.targetX - fb.startX) * ease;
    fb.y = fb.startY + (fb.targetY - fb.startY) * ease - arcLift;
    if (p >= 1) state.flyingBalls.splice(i, 1);
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life += clampedDt;
    if (p.life >= p.maxLife) {
      removeSwapLast(state.particles, i);
      continue;
    }
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.vy += 320 * clampedDt;
    p.alpha = 1 - p.life / p.maxLife;
  }

  for (let i = state.lightningArcs.length - 1; i >= 0; i--) {
    const arc = state.lightningArcs[i];
    arc.timer -= clampedDt;
    if (arc.timer <= 0) removeSwapLast(state.lightningArcs, i);
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life += clampedDt;
    if (ft.life >= ft.maxLife) {
      state.floatingTexts.splice(i, 1);
      continue;
    }
    ft.y += ft.vy * clampedDt;
  }

  if (state.outcome !== 'ongoing') {
    state.heroVx = 0;
    state.endDelayTimer += clampedDt;
    return;
  }

  state.waveElapsed += clampedDt;
  state.telemetry.durationSeconds = (state.telemetry.durationSeconds ?? 0) + clampedDt;
  state.heroVx = 0;

  const heroAtk = getEffectiveHeroAtk(state.heroStats);
  const isManual = Boolean(input?.manualTurn);
  const autoTurnActive = input?.autoTurn === true || !isManual;

  // Hit-flash, stun, slow, and visual knockback recovery
  for (const enemy of state.enemies) {
    if (enemy.hitFlashTimer > 0) enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - clampedDt);
    if ((enemy.reactionCooldown ?? 0) > 0) {
      enemy.reactionCooldown = Math.max(0, (enemy.reactionCooldown ?? 0) - clampedDt);
    }
    if (enemy.attackLungeTimer > 0) {
      enemy.attackLungeTimer = Math.max(0, enemy.attackLungeTimer - clampedDt);
    }
    if (
      enemy.id !== state.activeEnemyId &&
      enemy.attackLungeTimer <= 0 &&
      !enemy.telegraphedSpecialReady &&
      !enemy.heavyReady &&
      state.turnPhase !== 'wave_intro'
    ) {
      if (enemy.hitFlashTimer > 0.04) enemy.combatState = 'HIT';
      else if (enemy.combatState === 'HIT') enemy.combatState = 'IDLE';
    }
    if (enemy.slowTimer > 0) enemy.slowTimer = Math.max(0, enemy.slowTimer - clampedDt);
    if (enemy.knockbackX > 0.2) {
      const shift = Math.min(enemy.knockbackX, 240 * clampedDt);
      enemy.x = Math.min(ARENA_WIDTH - 24, enemy.x + shift);
      enemy.knockbackX -= shift;
      if (enemy.knockbackX > 10 && !collidedThisKnockback.has(enemy)) {
        const hitBehind = state.enemies.find(
          (other) =>
            other.id !== enemy.id &&
            other.hp > 0 &&
            other.x >= enemy.x - 4 &&
            Math.abs(other.x - enemy.x) <= enemy.radius + other.radius
        );
        if (hitBehind) {
          collidedThisKnockback.add(enemy);
          damageEnemy(state, hitBehind, heroAtk * 0.3, false, false, 8);
          hitBehind.stunTimer = Math.max(hitBehind.stunTimer, 0.35);
          spawnParticles(state, hitBehind.x, hitBehind.y, '#fbbf24', 9, 1.0);
          addFloatingText(
            state,
            hitBehind.x,
            hitBehind.y - hitBehind.radius - 20,
            'COLISÃO!',
            '#fbbf24',
            1.08
          );
        }
      }
    } else {
      enemy.knockbackX = 0;
      collidedThisKnockback.delete(enemy);
      if (
        state.turnPhase !== 'wave_intro' &&
        enemy.id !== state.activeEnemyId &&
        typeof enemy.homeX === 'number' &&
        Math.abs(enemy.x - enemy.homeX) > 2
      ) {
        const pull = Math.min(Math.abs(enemy.homeX - enemy.x), 180 * clampedDt);
        enemy.x += enemy.homeX > enemy.x ? pull : -pull;
      }
    }
  }

  // Handle boss multi-shot rune volley if active
  for (const enemy of state.enemies) {
    if (enemy.hp > 0 && enemy.isBoss && enemy.pendingVolleyShots > 0) {
      enemy.pendingVolleyTimer -= clampedDt;
      if (enemy.pendingVolleyTimer <= 0) {
        enemy.pendingVolleyShots -= 1;
        enemy.pendingVolleyTimer = 0.2;
        const boltDir = enemy.x >= state.heroX ? -1 : 1;
        state.projectiles.push({
          id: state.nextId++,
          fromHero: false,
          x: enemy.x + boltDir * enemy.radius,
          y: enemy.y - 6,
          vx: 380 * boltDir,
          vy: 0,
          radius: 6.5,
          damage: Math.round(enemy.atk * 0.72),
          isCrit: false,
          color: '#c084fc',
          style: 'enemy_bolt',
          enemyVfx: 'rune_bolt',
          splashRadius: 0,
          trail: [],
        });
        sound.playAttack();
      }
    }
  }

  // Buffer inputs when player taps during wave_intro
  if (input?.ultimate) state.ultBufferTimer = 0.18;
  else if (state.ultBufferTimer > 0) state.ultBufferTimer = Math.max(0, state.ultBufferTimer - clampedDt);

  if (input?.dodge) state.dodgeBufferTimer = 0.14;
  else if (state.dodgeBufferTimer > 0) state.dodgeBufferTimer = Math.max(0, state.dodgeBufferTimer - clampedDt);

  // ---- Turn-Based State Machine ----
  if (state.turnPhase === 'wave_intro') {
    let allSettled = true;
    for (const enemy of state.enemies) {
      const targetX = enemy.homeX ?? enemy.x;
      if (enemy.x > targetX + 2) {
        enemy.x = Math.max(targetX, enemy.x - 420 * clampedDt);
        enemy.combatState = 'MOVE';
        allSettled = false;
      } else {
        enemy.combatState = enemy.telegraphedSpecialReady ? 'TELEGRAPH' : 'IDLE';
      }
    }
    state.turnBeatTimer -= clampedDt;
    const hasVisibleEnemy = state.enemies.some((e) => e.hp > 0 && e.x <= ARENA_WIDTH + 10);
    // Headless compatibility: when heroAttackTimer === 0 and an enemy is visible, fire immediately on tick 1
    if (!isManual && state.heroAttackTimer <= 0 && hasVisibleEnemy) {
      state.turnPhase = 'hero_ready';
      state.turnBeatTimer = 0;
      if (autoUltimate && state.heroStats.ultimateCharge >= 100) {
        executeHeroTurnAction(state, 'ultimate');
      } else {
        executeHeroTurnAction(state, 'attack');
      }
    } else if (allSettled || state.turnBeatTimer <= 0) {
      for (const enemy of state.enemies) {
        enemy.combatState = enemy.telegraphedSpecialReady ? 'TELEGRAPH' : 'IDLE';
      }
      state.turnPhase = 'hero_ready';
      state.turnBeatTimer = 0.36;
      state.turnBannerText = `TURNO ${state.turnNumber} · ${HEROES[state.heroStats.heroId].name.toUpperCase()}`;
      ensureFocusedEnemy(state);
      refreshEnemyIntents(state);
    }
  } else if (state.turnPhase === 'hero_ready') {
    ensureFocusedEnemy(state);
    if (state.ultBufferTimer > 0 && state.heroStats.ultimateCharge >= 100) {
      if (executeHeroTurnAction(state, 'ultimate')) {
        state.ultBufferTimer = 0;
      }
    } else if (state.dodgeBufferTimer > 0) {
      if (executeHeroTurnAction(state, 'guard')) {
        state.dodgeBufferTimer = 0;
      }
    } else if (autoTurnActive) {
      state.turnBeatTimer -= clampedDt;
      if (state.turnBeatTimer <= 0) {
        executeAutoHeroTurn(state, Boolean(input?.autoTurn), autoUltimate);
      }
    }
  } else if (state.turnPhase === 'hero_acting') {
    if (state.heroMovingToTile) {
      const destX = tileToX(state.heroTargetTile);
      const step = Math.min(Math.abs(destX - state.heroX), 380 * clampedDt);
      state.heroVx = destX >= state.heroX ? 380 : -380;
      state.heroX += destX >= state.heroX ? step : -step;
      if (Math.random() < clampedDt * 18) {
        spawnParticles(state, state.heroX - 8, GROUND_Y - 2, '#c2781a', 1, 0.45);
      }
      if (Math.abs(destX - state.heroX) <= 4) {
        const tilesMoved = Math.max(0, state.heroTargetTile - state.heroTile);
        if (state.heroStats.heroId === 'mula_sem_cabeca' && tilesMoved > 0) {
          state.mulaChargeBonusReady = Math.min(2, tilesMoved);
        }
        state.heroX = destX;
        state.heroTile = state.heroTargetTile;
        state.heroMovingToTile = false;
        state.heroVx = 0;
        const aliveNow = state.enemies
          .filter((e) => e.hp > 0)
          .sort((a, b) => (a.tile ?? xToTile(a.x)) - (b.tile ?? xToTile(b.x)));
        const rangeTiles = Math.max(
          1,
          state.heroStats.attackRangeTiles ?? HEROES[state.heroStats.heroId].baseRangeTiles
        );
        const nearestNow = aliveNow[0];
        const distNow = nearestNow
          ? Math.max(0, (nearestNow.tile ?? xToTile(nearestNow.x)) - state.heroTile)
          : Infinity;
        // ATACAR manual só conclui em golpe se o alvo escolhido entrou em alcance;
        // o avanço automático ataca o inimigo mais próximo que estiver em alcance.
        const advanceFocus = aliveNow.find((e) => e.id === state.heroAdvanceFocusId);
        const manualAdvance = state.heroAdvanceFocusId !== null;
        const advanceFocusDist = advanceFocus
          ? Math.abs((advanceFocus.tile ?? xToTile(advanceFocus.x)) - state.heroTile)
          : Infinity;
        if (advanceFocus && advanceFocusDist <= rangeTiles) {
          state.focusedEnemyId = advanceFocus.id;
          startHeroAttackChain(state, true);
        } else if (!manualAdvance && nearestNow && distNow <= rangeTiles) {
          state.focusedEnemyId = nearestNow.id;
          startHeroAttackChain(state, true);
        } else {
          state.heroGuarding = true;
          state.heroGuardKind = 'march';
          state.heroGuardAnimTime = 0;
          const maxShield = getMaxHeroShield(state.heroStats);
          const rawMarchShield = Math.max(
            10,
            Math.round(
              state.heroStats.waveShield * 0.22 +
                state.heroStats.maxHp * 0.06 +
                Math.min(20, state.heroStats.armor)
            )
          );
          const marchShield = Math.max(
            0,
            Math.min(rawMarchShield, maxShield - state.heroStats.shield)
          );
          state.heroStats.shield += marchShield;
          const ultGain = state.heroStats.dailyMutators.includes('swift_ult') ? 20 : 15;
          state.heroStats.ultimateCharge = Math.min(100, state.heroStats.ultimateCharge + ultGain);
          spawnParticles(state, state.heroX, GROUND_Y - 28, '#14b8a6', 12, 0.95);
          addFloatingText(
            state,
            state.heroX,
            GROUND_Y - 108,
            marchShield > 0 ? `+${marchShield} ESCUDO` : 'ESCUDO MÁX.',
            '#5eead4',
            0.9
          );
          sound.playDash();
          state.heroActionTimer = 0.42;
        }
        state.heroAdvanceFocusId = null;
        refreshEnemyIntents(state);
      }
    } else {
      state.heroActionTimer -= clampedDt;
      if (
        state.heroAttackAnimTimer <= 0.03 &&
        !state.pendingHeroAttack &&
        state.pendingHeroStrikes > 0
      ) {
        const aliveNow = state.enemies.filter((e) => e.hp > 0);
        const rangeTiles = Math.max(
          1,
          state.heroStats.attackRangeTiles ?? HEROES[state.heroStats.heroId].baseRangeTiles
        );
        const inRangeNow = aliveNow.filter(
          (e) => Math.abs((e.tile ?? xToTile(e.x)) - state.heroTile) <= rangeTiles
        );
        if (inRangeNow.length > 0) {
          ensureFocusedEnemy(state);
          state.pendingHeroStrikes -= 1;
          state.heroStrikeIndex += 1;
          state.heroAttackCount += 1;
          state.heroLungeTimer = ATTACK_ANIM_DURATION;
          state.heroAttackAnimTimer = ATTACK_ANIM_DURATION;
          state.pendingHeroAttack = true;
          state.heroActionTimer = Math.max(state.heroActionTimer, 1.35);
        } else {
          state.pendingHeroStrikes = 0;
        }
      }
      const hasHeroProj = state.projectiles.some((p) => p.fromHero);
      const hasCutIn = state.ultimateCutInTimer > 0.1 || state.bossCutInTimer > 0.2;
      if (
        (!state.pendingHeroAttack &&
          state.pendingHeroStrikes <= 0 &&
          !hasHeroProj &&
          !hasCutIn &&
          state.heroActionTimer <= 1.25) ||
        state.heroActionTimer <= 0
      ) {
        resolveDeadEnemies(state);
        ensureFocusedEnemy(state);
        if (state.enemies.length > 0 && state.heroStats.hp > 0) {
          beginEnemyTurnQueue(state);
        }
      }
    }
  } else if (state.turnPhase === 'enemy_queue') {
    let active = state.enemies.find((e) => e.id === state.activeEnemyId && e.hp > 0);
    if (!active) {
      while (state.enemyTurnQueue.length > 0) {
        const nextId = state.enemyTurnQueue.shift()!;
        const candidate = state.enemies.find((e) => e.id === nextId && e.hp > 0);
        if (candidate) {
          active = candidate;
          state.activeEnemyId = candidate.id;
          candidate.turnAnimPhase = 'approach';
          candidate.turnAnimTimer = 0;
          candidate.combatState = 'TELEGRAPH';
          state.turnBannerText = `TURNO ${state.turnNumber} · ${candidate.name.toUpperCase()}`;
          break;
        }
      }
    }

    if (!active) {
      state.activeEnemyId = null;
      state.turnPhase = 'round_end';
      state.turnBeatTimer = 0.22;
    } else {
      active.turnAnimTimer = (active.turnAnimTimer ?? 0) + clampedDt;
      const homeX = active.homeX ?? tileToX(active.tile ?? 4);
      const phase = active.turnAnimPhase ?? 'approach';
      const curTile = active.tile ?? xToTile(active.x);
      const distTiles = Math.abs(curTile - state.heroTile);
      const eMove = active.moveTiles ?? 1;
      const eRange = active.rangeTiles ?? 1;

      const finishEnemyAction = (e: Enemy) => {
        e.turnAnimPhase = 'idle';
        e.turnAnimTimer = 0;
        e.isRolling = false;
        e.rollAngle = 0;
        e.x = e.homeX ?? e.x;
        e.combatState =
          e.telegraphedSpecialReady || e.heavyReady ? 'TELEGRAPH' : 'IDLE';
        state.activeEnemyId = null;
      };

      if (active.turnAnimTimer >= 1.72) {
        finishEnemyAction(active);
      } else if (active.stunTimer > 0 && phase === 'approach') {
        active.stunTimer = 0;
        active.combatState = 'HIT';
        addFloatingText(state, active.x, active.y - active.radius - 26, 'ATORDOADO!', '#93c5fd', 1.0);
        active.turnAnimPhase = 'return';
        active.turnAnimTimer = 1.35;
      } else if (active.isBoss && phase === 'approach') {
        if (active.telegraphedSpecialReady) {
          active.combatState = 'TELEGRAPH';
          if (active.turnAnimTimer >= 0.22) {
            active.attackLungeTimer = ATTACK_ANIM_DURATION;
            active.combatState = 'ATTACK';
            executeBossSpecialNow(state, active);
            active.turnAnimPhase = 'return';
            active.turnAnimTimer = active.pendingVolleyShots > 0 ? 0.65 : 1.05;
          }
        } else if (active.specialCooldown <= 0) {
          const isChapterBoss = state.wave % state.chapter.wavesPerChapter === 0;
          let nextKind: Enemy['specialKind'] = 'slam';
          let label = 'GOLPE ANCESTRAL!';
          let labelColor = '#fb7185';
          if (active.bossVariant === 'boiuna') {
            if (active.bossCycleIndex % 2 === 0) {
              nextKind = 'hydro_beam';
              label = 'JATO ABISSAL!';
              labelColor = '#22d3ee';
            } else {
              nextKind = 'tidal_coil';
              label = 'COURAÇA DO RIO!';
              labelColor = '#38bdf8';
            }
          } else if (isChapterBoss) {
            if (state.chapter.id === 1 && active.bossCycleIndex % 2 === 0 && state.enemies.length < 5) {
              nextKind = 'summon';
              label = 'CHAMADO DA MATA!';
              labelColor = '#34d399';
            } else if (state.chapter.id === 2 && active.bossCycleIndex % 2 === 0) {
              nextKind = 'rune_volley';
              label = 'RAJADA RÚNICA!';
              labelColor = '#c084fc';
            } else if (state.chapter.id === 3) {
              nextKind = 'cursed_pool';
              label = 'LAVRA MALDITA!';
              labelColor = '#c084fc';
            } else if (state.chapter.id === 4 && active.bossCycleIndex % 2 === 0) {
              nextKind = 'fire_pillars';
              label = 'SOPRO DO BOITATÁ!';
              labelColor = '#fb923c';
            } else if (state.chapter.id === 5) {
              const step = active.bossCycleIndex % 3;
              if (step === 0) {
                nextKind = 'spectral_hunt';
                label = 'CAÇADA ESPECTRAL!';
                labelColor = '#22d3ee';
              } else if (step === 1) {
                nextKind = 'tidal_coil';
                label = 'COURAÇA ABISSAL!';
                labelColor = '#38bdf8';
              } else {
                nextKind = 'cursed_pool';
                label = 'POÇA DAS ALMAS!';
                labelColor = '#2dd4bf';
              }
            }
          }
          active.specialKind = nextKind;
          active.telegraphedSpecialReady = true;
          active.combatState = 'TELEGRAPH';
          active.specialTelegraph = 99;
          active.specialDuration = 1.0;
          active.specialTargetX = state.heroX;
          addFloatingText(
            state,
            active.x,
            active.y - active.radius - 34,
            `⚠ PREPARA: ${label}`,
            labelColor,
            1.1
          );
          sound.playBossTelegraph();
          active.turnAnimPhase = 'return';
          active.turnAnimTimer = 0.95;
        } else if (active.turnAnimTimer < 0.22) {
          active.combatState = 'TELEGRAPH';
        } else {
          active.specialCooldown = Math.max(0, active.specialCooldown - 1);
          if (distTiles > eRange) {
            active.tile = Math.max(state.heroTile + 1, curTile - eMove);
            rebalanceEnemyTileOffsets(state.enemies);
            active.turnAnimPhase = 'return';
          } else {
            active.turnAnimPhase = 'strike';
          }
        }
      } else if (active.isBoss && phase === 'strike') {
        const stopX = state.heroX + 64;
        if (active.x > stopX + 6) {
          active.combatState = 'MOVE';
          active.x = Math.max(stopX, active.x - 420 * clampedDt);
        } else {
          active.attackLungeTimer = ATTACK_ANIM_DURATION;
          active.combatState = 'ATTACK';
          const hit = damageHero(state, active.atk, active);
          if (
            hit &&
            active.bossPhase === 2 &&
            state.chapter.id === 3 &&
            state.wave % state.chapter.wavesPerChapter === 0 &&
            active.hp > 0
          ) {
            const drain = Math.max(1, Math.round(active.maxHp * 0.04));
            active.hp = Math.min(active.maxHp, active.hp + drain);
            addFloatingText(state, active.x, active.y - active.radius - 20, `+${drain}`, '#c084fc', 0.95);
          }
          active.turnAnimPhase = 'return';
        }
      } else if (active.isBoss && phase === 'return') {
        if (Math.abs(active.x - homeX) > 4) {
          active.combatState = 'MOVE';
          const step = Math.min(Math.abs(homeX - active.x), 380 * clampedDt);
          active.x += homeX > active.x ? step : -step;
        } else {
          finishEnemyAction(active);
        }
      } else if (active.kind === 'cumadre_fulozinha') {
        if (phase === 'approach') {
          if (active.turnAnimTimer < 0.24) {
            active.combatState = 'TELEGRAPH';
          } else {
            const injured = mostInjuredAlly(state, active, 0.88);
            if (injured) {
              active.attackLungeTimer = ATTACK_ANIM_DURATION;
              active.combatState = 'ATTACK';
              const healAmt = supportHealAmount(active, injured, 0.12);
              const shieldGain = supportVineShield(active, injured);
              injured.hp = Math.min(injured.maxHp, injured.hp + healAmt);
              injured.shield += shieldGain;
              injured.vineShield = (injured.vineShield ?? 0) + shieldGain;
              injured.maxShield = Math.max(injured.maxShield, injured.shield);
              spawnParticles(state, injured.x, injured.y, '#4ade80', 10, 0.85);
              addFloatingText(
                state,
                injured.x,
                injured.y - injured.radius - 24,
                shieldGain > 0 ? `+${shieldGain} Escudo Cipó` : 'Escudo Cipó no Limite',
                '#4ade80',
                0.96
              );
              state.healBeams.push({
                id: state.nextId++,
                fromX: active.x,
                fromY: active.y - 10,
                toX: injured.x,
                toY: injured.y - 10,
                timer: 0.44,
                maxTimer: 0.44,
              });
              sound.playHealBeam();
              active.turnAnimPhase = 'return';
            } else if (distTiles > eRange) {
              const stepTiles = Math.min(eMove, distTiles - 1);
              active.tile = Math.max(state.heroTile + 1, curTile - stepTiles);
              rebalanceEnemyTileOffsets(state.enemies);
              active.turnAnimPhase = 'return';
            } else {
              active.attackLungeTimer = ATTACK_ANIM_DURATION;
              active.combatState = 'ATTACK';
              const boltDir = active.x >= state.heroX ? -1 : 1;
              state.projectiles.push({
                id: state.nextId++,
                fromHero: false,
                x: active.x + boltDir * active.radius,
                y: active.y - 6,
                vx: 460 * boltDir,
                vy: 0,
                radius: 6,
                damage: active.atk,
                isCrit: false,
                color: '#4ade80',
                style: 'enemy_bolt',
                enemyVfx: 'vine_whip',
                splashRadius: 0,
                trail: [],
              });
              active.turnAnimPhase = 'strike';
            }
          }
        } else if (phase === 'strike') {
          if (active.turnAnimTimer >= 0.56) {
            finishEnemyAction(active);
          }
        } else if (active.turnAnimTimer >= 0.72) {
          finishEnemyAction(active);
        }
      } else if (
        active.kind === 'caboclo_dagua' ||
        active.kind === 'mao_de_cabelo' ||
        active.kind === 'salamandra_brasa' ||
        active.kind === 'romaozinho' ||
        active.kind === 'saci_dourado'
      ) {
        if (phase === 'approach') {
          if (active.turnAnimTimer < 0.24) {
            active.combatState = 'TELEGRAPH';
          } else if (distTiles > eRange) {
            const stepTiles = Math.min(eMove, distTiles - 1);
            active.tile = Math.max(state.heroTile + 1, curTile - stepTiles);
            rebalanceEnemyTileOffsets(state.enemies);
            active.turnAnimPhase = 'return';
          } else if (armHeavyAttack(state, active)) {
            active.turnAnimPhase = 'return';
          } else {
            active.attackLungeTimer = ATTACK_ANIM_DURATION;
            active.combatState = 'ATTACK';
            const strike = resolveEnemyStrike(state, active);
            const boltDir = active.x >= state.heroX ? -1 : 1;
            const colorMap: Record<string, string> = {
              caboclo_dagua: '#38bdf8',
              mao_de_cabelo: '#c084fc',
              salamandra_brasa: '#fb923c',
              romaozinho: '#fcd34d',
              saci_dourado: '#fde047',
            };
            const vfxMap: Record<string, EnemyProjectileVfx> = {
              caboclo_dagua: 'harpoon',
              mao_de_cabelo: 'shadow_claw',
              salamandra_brasa: 'fireball',
              romaozinho: 'cursed_stone',
              saci_dourado: 'coin_gust',
            };
            state.projectiles.push({
              id: state.nextId++,
              fromHero: false,
              x: active.x + boltDir * active.radius,
              y: active.y - 8,
              vx: (active.kind === 'saci_dourado' ? 500 : 470) * boltDir,
              vy: 0,
              radius: strike.isHeavy ? 8.5 : 6,
              damage: strike.damage,
              isCrit: false,
              color: strike.isHeavy ? '#fb7185' : colorMap[active.kind] ?? active.accentColor,
              style: 'enemy_bolt',
              enemyVfx: vfxMap[active.kind] ?? 'rune_bolt',
              splashRadius: 0,
              trail: [],
              isHeavy: strike.isHeavy,
            });
            if (active.kind === 'salamandra_brasa' && strike.isHeavy) {
              spawnGroundHazard(state, 'brasa_boitata', state.heroX, 56, active.atk * 0.32, 1.5, true);
            } else if (active.kind === 'romaozinho') {
              // Manto de pedra: cresce a cada arremesso, mas não passa de um
              // teto proporcional à vida dele (antes acumulava sem limite).
              const mantoCap = Math.round(active.maxHp * ENEMY_EFFECT_SHIELD_CAP_RATIO);
              const shieldGain = Math.min(
                Math.max(6, Math.round(active.atk * 0.45)),
                Math.max(0, mantoCap - active.shield)
              );
              active.shield += shieldGain;
              active.maxShield = Math.max(active.maxShield, active.shield);
              spawnParticles(state, active.x, active.y, '#94a3b8', 7, 0.7);
              addFloatingText(state, active.x, active.y - active.radius - 20, `+${shieldGain} MANTO`, '#fcd34d', 0.9);
            }
            active.turnAnimPhase = 'strike';
          }
        } else if (phase === 'strike') {
          if (active.turnAnimTimer >= 0.56) {
            finishEnemyAction(active);
          }
        } else if (active.turnAnimTimer >= 0.72) {
          finishEnemyAction(active);
        }
      } else if (active.kind === 'besta_fera') {
        const stopX = state.heroX + 48;
        if (phase === 'approach') {
          if (active.turnAnimTimer < 0.2) {
            active.combatState = 'TELEGRAPH';
          } else if (distTiles > 1) {
            const stepTiles = Math.min(eMove, distTiles - 1);
            active.tile = Math.max(state.heroTile + 1, curTile - stepTiles);
            rebalanceEnemyTileOffsets(state.enemies);
            spawnParticles(state, active.x, GROUND_Y - 6, '#fb923c', 10, 0.9);
            if ((active.tile ?? curTile) - state.heroTile <= 1) {
              active.turnAnimPhase = armHeavyAttack(state, active) ? 'windup' : 'strike';
            } else {
              active.turnAnimPhase = 'return';
            }
          } else if (armHeavyAttack(state, active)) {
            active.turnAnimPhase = 'windup';
          } else {
            active.turnAnimPhase = 'strike';
          }
        } else if (phase === 'windup') {
          active.combatState = 'TELEGRAPH';
          if (active.turnAnimTimer >= 0.62) {
            active.turnAnimPhase = 'return';
          }
        } else if (phase === 'strike') {
          active.combatState = 'MOVE';
          if (Math.random() < clampedDt * 20) {
            spawnParticles(state, active.x + 12, GROUND_Y - 6, '#fb923c', 2, 0.75);
          }
          if (active.x > stopX + 5) {
            active.x = Math.max(stopX, active.x - 500 * clampedDt);
          } else {
            active.attackLungeTimer = ATTACK_ANIM_DURATION;
            active.combatState = 'ATTACK';
            const strike = resolveEnemyStrike(state, active);
            damageHero(state, strike.damage, active, strike.isHeavy);
            if (strike.isHeavy) {
              spawnGroundHazard(state, 'brasa_boitata', state.heroX, 62, active.atk * 0.35, 1.5, true);
            }
            spawnParticles(state, state.heroX + 20, GROUND_Y - 26, '#fb923c', 10, 1.0);
            addTrauma(state, 0.24);
            active.turnAnimPhase = 'return';
          }
        } else {
          active.combatState = 'MOVE';
          if (Math.abs(active.x - homeX) > 4) {
            const step = Math.min(Math.abs(homeX - active.x), 480 * clampedDt);
            active.x += homeX > active.x ? step : -step;
          } else {
            finishEnemyAction(active);
          }
        }
      } else if (active.kind === 'golem_quartzo') {
        const stopX = state.heroX + 52;
        if (phase === 'approach') {
          if (active.turnAnimTimer < 0.24) {
            active.combatState = 'TELEGRAPH';
          } else if (distTiles > eRange) {
            const stepTiles = Math.min(eMove, distTiles - 1);
            active.tile = Math.max(state.heroTile + 1, curTile - stepTiles);
            rebalanceEnemyTileOffsets(state.enemies);
            active.turnAnimPhase = 'return';
          } else if (armHeavyAttack(state, active)) {
            active.turnAnimPhase = 'windup';
          } else {
            active.turnAnimPhase = 'strike';
          }
        } else if (phase === 'windup') {
          active.combatState = 'TELEGRAPH';
          if (active.turnAnimTimer >= 0.62) {
            active.turnAnimPhase = 'return';
          }
        } else if (phase === 'strike') {
          if (active.x > stopX + 5) {
            active.combatState = 'MOVE';
            active.x = Math.max(stopX, active.x - 420 * clampedDt);
          } else {
            active.attackLungeTimer = ATTACK_ANIM_DURATION;
            active.combatState = 'ATTACK';
            const strike = resolveEnemyStrike(state, active);
            damageHero(state, strike.damage, active, strike.isHeavy);
            const shieldGain = Math.max(10, Math.round(active.maxShield * 0.2));
            active.shield = Math.min(active.maxShield, active.shield + shieldGain);
            addFloatingText(state, active.x, active.y - active.radius - 22, `+${shieldGain} QUARTZO!`, '#fde047', 0.96);
            spawnParticles(state, active.x, active.y, '#fde047', 10, 0.95);
            addTrauma(state, 0.26);
            active.turnAnimPhase = 'return';
          }
        } else {
          active.combatState = 'MOVE';
          if (Math.abs(active.x - homeX) > 4) {
            const step = Math.min(Math.abs(homeX - active.x), 420 * clampedDt);
            active.x += homeX > active.x ? step : -step;
          } else {
            finishEnemyAction(active);
          }
        }
      } else if (active.kind === 'shieldbearer') {
        const stopX = state.heroX + 46;
        if (phase === 'approach') {
          if (active.turnAnimTimer < 0.2) {
            active.combatState = 'TELEGRAPH';
          } else {
            const nextTile = Math.max(state.heroTile + 1, curTile - eMove);
            active.tile = nextTile;
            rebalanceEnemyTileOffsets(state.enemies);
            active.turnAnimPhase = 'strike';
          }
        } else if (phase === 'strike') {
          active.combatState = 'MOVE';
          active.isRolling = true;
          active.rollAngle = (active.rollAngle ?? 0) + clampedDt * 22;
          if (Math.random() < clampedDt * 18) {
            spawnParticles(state, active.x + 10, GROUND_Y - 4, '#c2781a', 1, 0.5);
          }
          const willStrike = (active.tile ?? curTile) - state.heroTile <= 1;
          const destX = willStrike ? stopX : homeX;
          if (active.x > destX + 4) {
            active.x = Math.max(destX, active.x - 510 * clampedDt);
          } else if (willStrike) {
            active.attackLungeTimer = ATTACK_ANIM_DURATION;
            active.combatState = 'ATTACK';
            damageHero(state, active.atk, active);
            // Carapaça: +15% do escudo máximo por golpe (era 25%). A 25% o Tatu
            // regenerava mais do que heróis de golpe único causavam por turno e
            // a luta travava até o Guardião sangrar.
            const shieldGain = Math.max(6, Math.round(active.maxShield * 0.15));
            active.shield = Math.min(active.maxShield, active.shield + shieldGain);
            addFloatingText(state, active.x, active.y - active.radius - 22, `+${shieldGain} CARAPAÇA!`, '#fcd34d', 0.94);
            addTrauma(state, 0.22);
            active.turnAnimPhase = 'return';
          } else {
            finishEnemyAction(active);
          }
        } else {
          active.combatState = 'MOVE';
          active.isRolling = true;
          active.rollAngle = (active.rollAngle ?? 0) - clampedDt * 18;
          if (active.x < homeX - 4) {
            active.x = Math.min(homeX, active.x + 480 * clampedDt);
          } else {
            finishEnemyAction(active);
          }
        }
      } else if (
        active.kind === 'archer' ||
        active.kind === 'necromancer' ||
        active.kind === 'shaman'
      ) {
        if (phase === 'approach') {
          if (active.turnAnimTimer < 0.24) {
            active.combatState = 'TELEGRAPH';
          } else if (armHeavyAttack(state, active)) {
            active.turnAnimPhase = 'return';
          } else {
            active.attackLungeTimer = ATTACK_ANIM_DURATION;
            active.combatState = 'ATTACK';
            const fireBolt = () => {
              const strike = resolveEnemyStrike(state, active);
              const boltDir = active.x >= state.heroX ? -1 : 1;
              state.projectiles.push({
                id: state.nextId++,
                fromHero: false,
                x: active.x + boltDir * active.radius,
                y: active.y - 6,
                vx: 460 * boltDir,
                vy: 0,
                radius: strike.isHeavy ? 8.5 : 5.5,
                damage: strike.damage,
                isCrit: false,
                color: strike.isHeavy ? '#fb7185' : active.accentColor,
                style: 'enemy_bolt',
                enemyVfx: active.kind === 'archer' ? 'spectral_feather' : 'rune_bolt',
                splashRadius: 0,
                trail: [],
                isHeavy: strike.isHeavy,
              });
              active.turnAnimPhase = 'strike';
            };
            if (active.kind === 'shaman') {
              const injured = mostInjuredAlly(state, active, 0.92);
              if (injured) {
                const healAmt = supportHealAmount(active, injured, 0.18);
                injured.hp = Math.min(injured.maxHp, injured.hp + healAmt);
                spawnParticles(state, injured.x, injured.y, '#34d399', 8, 0.7);
                addFloatingText(state, injured.x, injured.y - 24, `+${healAmt}`, '#34d399', 0.95);
                state.healBeams.push({
                  id: state.nextId++,
                  fromX: active.x,
                  fromY: active.y - 10,
                  toX: injured.x,
                  toY: injured.y - 10,
                  timer: 0.42,
                  maxTimer: 0.42,
                });
                sound.playHealBeam();
                active.turnAnimPhase = 'return';
              } else {
                fireBolt();
              }
            } else {
              fireBolt();
            }
          }
        } else if (phase === 'strike') {
          // Encerra logo após o disparo: o projétil segue voando enquanto o
          // próximo inimigo da fila já começa a agir (round_end espera o impacto).
          if (active.turnAnimTimer >= 0.56) {
            finishEnemyAction(active);
          }
        } else if (active.turnAnimTimer >= 0.72) {
          finishEnemyAction(active);
        }
      } else {
        const stopX = state.heroX + 48;
        if (phase === 'approach') {
          if (active.turnAnimTimer < 0.22) {
            active.combatState = 'TELEGRAPH';
          } else if (distTiles > eRange) {
            const stepTiles = Math.min(eMove, distTiles - 1);
            active.tile = Math.max(state.heroTile + 1, curTile - stepTiles);
            rebalanceEnemyTileOffsets(state.enemies);
            active.turnAnimPhase = 'return';
          } else if (armHeavyAttack(state, active)) {
            active.turnAnimPhase = 'windup';
          } else {
            active.turnAnimPhase = 'strike';
          }
        } else if (phase === 'windup') {
          active.combatState = 'TELEGRAPH';
          if (active.turnAnimTimer >= 0.62) {
            active.turnAnimPhase = 'return';
          }
        } else if (phase === 'strike') {
          if (active.x > stopX + 5) {
            active.combatState = 'MOVE';
            active.x = Math.max(stopX, active.x - 460 * clampedDt);
          } else {
            active.attackLungeTimer = ATTACK_ANIM_DURATION;
            active.combatState = 'ATTACK';
            const strike = resolveEnemyStrike(state, active);
            damageHero(state, strike.damage, active, strike.isHeavy);
            spawnParticles(state, state.heroX + 20, GROUND_Y - 26, active.accentColor, 7, 0.85);
            active.turnAnimPhase = 'return';
          }
        } else {
          active.combatState = 'MOVE';
          if (Math.abs(active.x - homeX) > 4) {
            const step = Math.min(Math.abs(homeX - active.x), 460 * clampedDt);
            active.x += homeX > active.x ? step : -step;
          } else {
            finishEnemyAction(active);
          }
        }
      }
    }
  } else if (state.turnPhase === 'round_end') {
    state.turnBeatTimer -= clampedDt;
    if (state.turnBeatTimer <= 0 && !state.projectiles.some((p) => !p.fromHero)) {
      const groupedTicks = new Map<number, { dmg: number; poison: boolean; fire: boolean }>();
      const pushGrouped = (enemyId: number, dmg: number, kind: 'poison' | 'fire') => {
        const cur = groupedTicks.get(enemyId) ?? { dmg: 0, poison: false, fire: false };
        cur.dmg += dmg;
        if (kind === 'poison') cur.poison = true;
        else cur.fire = true;
        groupedTicks.set(enemyId, cur);
      };

      for (const enemy of state.enemies) {
        if (enemy.hp <= 0) continue;
        if (enemy.poisonTimer > 0 && enemy.poisonDps > 0) {
          const stacks = Math.max(1, enemy.poisonStacks || 1);
          const brasaVenMult = hasFusion(state, 'fusion_brasa_venenosa') ? 1.6 : 1;
          const poisonDmg = Math.max(1, Math.round(enemy.poisonDps * stacks * brasaVenMult));
          enemy.hp -= poisonDmg;
          maybeEnrageBoss(state, enemy);
          state.telemetry.totalDamageDealt += poisonDmg;
          pushGrouped(enemy.id, poisonDmg, 'poison');
          enemy.poisonTimer = Math.max(0, enemy.poisonTimer - 1.5);
          if (enemy.poisonTimer <= 0) enemy.poisonStacks = 0;
        }
      }

      for (let i = state.groundHazards.length - 1; i >= 0; i--) {
        const hazard = state.groundHazards[i];
        if (hazard.hostile) {
          if (state.heroStats.hp > 0 && isHeroOnHazard(state, hazard)) {
            damageHero(state, Math.max(4, Math.round(hazard.dps * 0.55)));
          }
        } else {
          for (const enemy of state.enemies) {
            if (enemy.hp <= 0) continue;
            if (Math.abs(enemy.x - hazard.x) <= hazard.radius + enemy.radius) {
              const tickDmg = Math.max(4, Math.round(hazard.dps * 0.75));
              enemy.hp -= tickDmg;
              enemy.hitFlashTimer = 0.08;
              maybeEnrageBoss(state, enemy);
              state.telemetry.totalDamageDealt += tickDmg;
              pushGrouped(enemy.id, tickDmg, hazard.kind === 'acid' ? 'poison' : 'fire');
            }
          }
        }
        hazard.timer -= 1.5;
        if (hazard.timer <= 0) state.groundHazards.splice(i, 1);
      }

      for (const [enemyId, entry] of groupedTicks.entries()) {
        const enemy = state.enemies.find((e) => e.id === enemyId);
        if (!enemy || entry.dmg <= 0) continue;
        const icon = entry.poison && entry.fire ? '☠🔥' : entry.poison ? '☠' : '🔥';
        const color = entry.poison && !entry.fire ? '#a3e635' : '#fb923c';
        addFloatingText(state, enemy.x, enemy.y - enemy.radius - 16, `-${entry.dmg} ${icon}`, color, 0.94);
      }

      if (state.activeSynergies.includes('Defesa')) {
        const regen = Math.max(12, Math.round(state.heroStats.waveShield * 0.2));
        state.heroStats.shield = Math.min(
          getMaxHeroShield(state.heroStats),
          state.heroStats.shield + regen
        );
        addFloatingText(state, state.heroX, GROUND_Y - 72, `+${regen} Escudo`, '#f59e0b', 0.95);
      }

      resolveDeadEnemies(state);
      for (const e of state.enemies) {
        e.reactionCooldown = 0;
      }
      state.heroGuarding = false;
      state.heroGuardKind = null;
      state.heroAdvancedThisTurn = false;
      state.turnNumber += 1;
      const emberStacks = chaliceEmberStacksOf(state);
      if (state.outcome === 'ongoing' && emberStacks > 0 && (emberStacks === 1 || emberStacks % 5 === 0)) {
        // Brasa do Cálice acende na primeira carga e repete o aviso a cada 5.
        const pct = Math.round(emberStacks * CHALICE_EMBER_BONUS_PER_STACK * 100);
        addFloatingText(
          state,
          state.heroX,
          GROUND_Y - 122,
          emberStacks === 1 ? 'BRASA DO CÁLICE! +20%/TURNO' : `BRASA +${pct}%`,
          '#fb923c',
          1.15
        );
      }
      if (state.outcome === 'ongoing' && state.heroStats.runRelics.includes('tambor_trovao') && state.turnNumber % 3 === 0) {
        const thunderTarget = state.enemies
          .filter((e) => e.hp > 0)
          .sort((a, b) => b.hp - a.hp)[0];
        if (thunderTarget) {
          const thunderDmg = Math.round(getEffectiveHeroAtk(state.heroStats) * 1.6);
          pushLightningArc(state, {
            id: state.nextId++,
            points: [
              { x: thunderTarget.x + (Math.random() - 0.5) * 32, y: 18 },
              { x: thunderTarget.x + (Math.random() - 0.5) * 18, y: thunderTarget.y * 0.52 },
              { x: thunderTarget.x, y: thunderTarget.y },
            ],
            timer: 0.34,
            maxTimer: 0.34,
            color: '#facc15',
          });
          thunderTarget.stunTimer = Math.max(thunderTarget.stunTimer, 1.0);
          spawnShockwave(state, thunderTarget.x, thunderTarget.y, 72, '#facc15', 3, 0.32);
          addFloatingText(
            state,
            thunderTarget.x,
            thunderTarget.y - thunderTarget.radius - 30,
            'TAMBOR DO TROVÃO!',
            '#fde047',
            1.02
          );
          sound.playCrit();
          damageEnemy(state, thunderTarget, thunderDmg, false, false, 10);
          resolveDeadEnemies(state);
        }
      }
      ensureFocusedEnemy(state);
      refreshEnemyIntents(state);
      state.turnPhase = 'hero_ready';
      state.turnBeatTimer = 0.42;
      state.turnBannerText = `TURNO ${state.turnNumber} · ${HEROES[state.heroStats.heroId].name.toUpperCase()}`;
    }
  }

  const hasMapinguariQuake = (state.heroStats.acquiredSkills['mapinguari_quake'] ?? 0) > 0;
  const spawnedChildProjectiles: Projectile[] = [];

  const detonateAlchemyBomb = (proj: Projectile, impactX: number, impactY: number): void => {
    const radius = Math.max(58, proj.splashRadius);
    spawnParticles(state, impactX, impactY, '#a3e635', 16, 1.25);
    spawnParticles(state, impactX, impactY, '#fde047', 6, 0.9);
    if (proj.spawnAcidPool) {
      spawnGroundHazard(
        state,
        'acid',
        impactX,
        Math.min(82, radius),
        Math.max(12, state.heroStats.poisonDps + Math.round(heroAtk * 0.25)),
        3.2
      );
    }
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      const dx = enemy.x - impactX;
      const dy = enemy.y - impactY;
      const distSq = dx * dx + dy * dy;
      const maxR = radius + enemy.radius;
      if (distSq <= maxR * maxR) {
        const innerR = enemy.radius + 26;
        damageEnemy(
          state,
          enemy,
          proj.damage * (distSq <= innerR * innerR ? 1 : 0.72),
          proj.isCrit,
          true,
          proj.knockbackForce ?? 0
        );
      }
    }
    if (proj.splitCount && proj.splitCount > 0) {
      for (const dir of [-1, 1] as const) {
        spawnedChildProjectiles.push({
          id: state.nextId++,
          fromHero: true,
          x: impactX + dir * 10,
          y: Math.min(impactY - 8, GROUND_Y - 18),
          vx: dir * 175,
          vy: -260,
          radius: 6,
          damage: proj.damage * 0.48,
          isCrit: false,
          color: '#bef264',
          style: 'orb',
          splashRadius: 42,
          trail: [],
          behavior: 'alchemy_bomb',
          gravity: 920,
          spawnAcidPool: true,
          splitCount: 0,
          isSupreme: true,
        });
      }
    }
  };

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i];
    if (proj.trail.length < 7) {
      proj.trail.push({ x: proj.x, y: proj.y });
    } else {
      const recycled = proj.trail[0];
      for (let t = 0; t < 6; t++) proj.trail[t] = proj.trail[t + 1];
      recycled.x = proj.x;
      recycled.y = proj.y;
      proj.trail[6] = recycled;
    }

    if (proj.behavior === 'alchemy_bomb' && proj.gravity) {
      proj.vy += proj.gravity * clampedDt;
    } else if (proj.behavior === 'boomerang') {
      proj.elapsed = (proj.elapsed ?? 0) + clampedDt;
      const maxOut = proj.maxOutTime ?? 0.52;
      if (
        !proj.returning &&
        (proj.elapsed >= maxOut || proj.x >= ARENA_WIDTH - 18 || proj.x <= 18)
      ) {
        proj.returning = true;
        proj.damage = Math.max(1, Math.round(proj.damage * 0.55));
        piercedEnemiesMap.delete(proj);
      }
      if (proj.returning) {
        const tx = state.heroX;
        const ty = GROUND_Y - 34;
        const rdx = tx - proj.x;
        const rdy = ty - proj.y;
        const rlen = Math.max(1, Math.hypot(rdx, rdy));
        proj.vx = (rdx / rlen) * 620;
        proj.vy = (rdy / rlen) * 620;
      }
      if (proj.isSupreme && Math.random() < clampedDt * 6) {
        const nearby = state.enemies.find((e) => {
          if (e.hp <= 0) return false;
          const dx = e.x - proj.x;
          const dy = e.y - proj.y;
          return dx * dx + dy * dy <= BOOMERANG_ARC_RADIUS_SQ;
        });
        if (nearby) {
          pushLightningArc(state, {
            id: state.nextId++,
            points: [
              { x: proj.x, y: proj.y },
              {
                x: (proj.x + nearby.x) / 2,
                y: (proj.y + nearby.y) / 2 + (Math.random() - 0.5) * 14,
              },
              { x: nearby.x, y: nearby.y },
            ],
            timer: 0.16,
            maxTimer: 0.16,
            color: '#67e8f9',
          });
          damageEnemy(state, nearby, heroAtk * 0.35, false, false, 4);
        }
      }
    } else if (proj.behavior === 'homing_scythe') {
      let target = state.enemies.find((e) => e.id === proj.targetId && e.hp > 0);
      if (!target) {
        target = state.enemies
          .filter((e) => e.hp > 0 && e.x <= ARENA_WIDTH + 30)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (target) proj.targetId = target.id;
      }
      if (target) {
        const desiredX = target.x - proj.x;
        const desiredY = target.y - proj.y;
        const dLen = Math.max(1, Math.hypot(desiredX, desiredY));
        const speed = Math.max(430, Math.hypot(proj.vx, proj.vy));
        const steer = (proj.homingStrength ?? 6.2) * clampedDt;
        const nx = (proj.vx / speed) * (1 - steer) + (desiredX / dLen) * steer;
        const ny = (proj.vy / speed) * (1 - steer) + (desiredY / dLen) * steer;
        const nLen = Math.max(0.001, Math.hypot(nx, ny));
        proj.vx = (nx / nLen) * speed;
        proj.vy = (ny / nLen) * speed;
      }
    } else if (proj.behavior === 'seismic_wave') {
      proj.y = GROUND_Y - 12;
      if (Math.random() < clampedDt * 18) {
        spawnParticles(
          state,
          proj.x,
          GROUND_Y - 4,
          proj.isCorrupted ? '#c084fc' : '#f59e0b',
          1,
          0.45
        );
      }
    }

    const prevX = proj.x;
    const prevY = proj.y;
    proj.x += proj.vx * clampedDt;
    proj.y += proj.vy * clampedDt;

    if (proj.behavior === 'boomerang' && proj.returning) {
      const rdx = proj.x - state.heroX;
      const rdy = proj.y - (GROUND_Y - 34);
      if (rdx * rdx + rdy * rdy <= BOOMERANG_CATCH_RADIUS_SQ) {
        state.projectiles.splice(i, 1);
        continue;
      }
    }

    if (proj.behavior === 'alchemy_bomb' && proj.y >= GROUND_Y - 8) {
      detonateAlchemyBomb(proj, proj.x, GROUND_Y - 12);
      state.projectiles.splice(i, 1);
      continue;
    }

    if (proj.x < -30 || proj.x > ARENA_WIDTH + 60 || proj.y < -30 || proj.y > ARENA_HEIGHT + 30) {
      state.projectiles.splice(i, 1);
      continue;
    }

    if (proj.fromHero) {
      let piercedSet = piercedEnemiesMap.get(proj);
      let hitEnemy: Enemy | undefined;
      // Colisão por segmento (posição anterior → atual). Enquanto o projétil
      // sai do corpo do Guardião, o segmento parte do centro dele: um inimigo
      // colado na mesma casa fica atrás do bocal e, sem isso, o golpe passaria
      // por dentro dele sem registrar.
      const fromHeroBody = Math.abs(proj.x - state.heroX) <= HERO_PROJECTILE_BODY_RANGE;
      const segX0 = fromHeroBody ? state.heroX : prevX;
      const segY0 = prevY;
      const segX1 = proj.x;
      const segY1 = proj.y;
      // Projétil sem perfuração mira o alvo escolhido: quem está na frente dele
      // não intercepta o golpe (ATACAR mira o alvo focado). Perfurantes seguem
      // atingindo todos no caminho.
      const lockTarget =
        proj.targetId !== undefined && (proj.pierceLeft ?? 0) <= 0
          ? state.enemies.find((e) => e.id === proj.targetId && e.hp > 0)
          : undefined;
      let hitT = Infinity;
      for (const enemy of state.enemies) {
        if (enemy.hp <= 0) continue;
        if (piercedSet?.has(enemy.id)) continue;
        if (lockTarget && enemy.id !== lockTarget.id && enemy.x < lockTarget.x - 6) continue;
        const hitR = proj.radius + enemy.radius;
        const t = segmentCircleHit(segX0, segY0, segX1, segY1, enemy.x, enemy.y, hitR);
        if (t >= 0 && t < hitT) {
          hitEnemy = enemy;
          hitT = t;
        }
      }

      if (hitEnemy) {
        if (proj.behavior === 'alchemy_bomb') {
          detonateAlchemyBomb(proj, hitEnemy.x, Math.min(hitEnemy.y, GROUND_Y - 12));
          state.projectiles.splice(i, 1);
          continue;
        }

        const kb =
          proj.knockbackForce && proj.knockbackForce > 0
            ? proj.knockbackForce
            : proj.isCrit
              ? 12
              : 3;
        const applyHitEffects = !(proj.behavior === 'boomerang' && proj.returning);
        damageEnemy(state, hitEnemy, proj.damage, proj.isCrit, applyHitEffects, kb);
        if (proj.stunDuration && proj.stunDuration > 0 && hitEnemy.hp > 0) {
          hitEnemy.stunTimer = Math.max(hitEnemy.stunTimer, proj.stunDuration);
        }
        spawnParticles(state, proj.x, proj.y, proj.color, 6, 0.8);

        if (proj.solarBurst) {
          spawnParticles(state, hitEnemy.x, hitEnemy.y, '#fef08a', 14, 1.3);
          spawnParticles(state, hitEnemy.x, hitEnemy.y, '#fb923c', 10, 1.1);
          for (const other of state.enemies) {
            if (other.id === hitEnemy.id || other.hp <= 0) continue;
            const dx = other.x - hitEnemy.x;
            const dy = other.y - hitEnemy.y;
            const r = 72 + other.radius;
            if (dx * dx + dy * dy <= r * r) {
              damageEnemy(state, other, heroAtk * 0.45, false, false, 6);
            }
          }
        }

        if (proj.behavior === 'thorn_whip' && proj.isSupreme && hitEnemy.hp > 0) {
          const maxStacks = Math.max(1, state.heroStats.poisonMaxStacks || 1);
          hitEnemy.poisonStacks = Math.min(maxStacks, (hitEnemy.poisonStacks || 0) + 1);
          hitEnemy.poisonTimer = Math.max(hitEnemy.poisonTimer, 3.6);
        }

        if (proj.behavior === 'seismic_wave' && proj.isCorrupted) {
          spawnParticles(state, hitEnemy.x, hitEnemy.y, '#c084fc', 12, 1.15);
          for (const other of state.enemies) {
            if (other.id === hitEnemy.id || other.hp <= 0) continue;
            const dx = other.x - hitEnemy.x;
            const dy = other.y - hitEnemy.y;
            const r = 65 + other.radius;
            if (dx * dx + dy * dy <= r * r) {
              damageEnemy(state, other, heroAtk * 0.35, false, false, 6);
            }
          }
        }

        if (proj.leaveFireTrail || (proj.isCrit && state.heroStats.fireTrailDps > 0)) {
          spawnGroundHazard(
            state,
            'fire',
            hitEnemy.x,
            48,
            Math.max(14, state.heroStats.fireTrailDps || Math.round(heroAtk * 0.5)),
            proj.leaveFireTrail ? 2.5 : 3.0
          );
        }

        if (proj.splashRadius > 0) {
          if (hasMapinguariQuake) {
            const quakeLevel = state.heroStats.acquiredSkills['mapinguari_quake'] ?? 1;
            spawnGroundHazard(
              state,
              'quake',
              hitEnemy.x,
              Math.max(46, proj.splashRadius),
              Math.round(heroAtk * (0.45 + 0.15 * quakeLevel)),
              2.6
            );
          }

          for (const other of state.enemies) {
            if (other.id === hitEnemy.id || other.hp <= 0) continue;
            const dx = other.x - hitEnemy.x;
            const dy = other.y - hitEnemy.y;
            const r = proj.splashRadius + other.radius;
            if (dx * dx + dy * dy <= r * r) {
              damageEnemy(state, other, proj.damage * 0.55, false, false, 4);
            }
          }
        }

        const hasBehaviorPierce = (proj.pierceLeft ?? 0) > 0;
        const hasCritPierce = Boolean(state.heroStats.critPierce && proj.isCrit);
        if (hasBehaviorPierce || hasCritPierce) {
          if (!piercedSet) {
            piercedSet = new Set<number>();
            piercedEnemiesMap.set(proj, piercedSet);
          }
          piercedSet.add(hitEnemy.id);
          if (proj.pierceLeft && proj.pierceLeft > 0) {
            proj.pierceLeft -= 1;
          }
          if (proj.behavior === 'boomerang') {
            continue;
          }
          const exhaustedBehavior = (proj.pierceLeft ?? 0) <= 0;
          const exhaustedCrit = !hasCritPierce || piercedSet.size >= 3;
          if (exhaustedBehavior && exhaustedCrit) {
            state.projectiles.splice(i, 1);
          }
        } else {
          state.projectiles.splice(i, 1);
        }
      }
    } else {
      const heroY = GROUND_Y - HERO_HURTBOX_RADIUS;
      const dx = proj.x - state.heroX;
      const dy = proj.y - heroY;
      const r = proj.radius + HERO_HURTBOX_RADIUS;
      if (dx * dx + dy * dy <= r * r) {
        damageHero(state, proj.damage, undefined, Boolean(proj.isHeavy));
        spawnParticles(state, proj.x, proj.y, proj.color, 5, 0.6);
        state.projectiles.splice(i, 1);
      }
    }
  }

  if (spawnedChildProjectiles.length > 0) {
    state.projectiles.push(...spawnedChildProjectiles);
  }

  resolveDeadEnemies(state);
  spawnWaveReinforcementsIfNeeded(state);
  ensureFocusedEnemy(state);

  if (state.heroStats.hp <= 0) {
    state.outcome = 'lost';
    state.endDelayTimer = 0;
    sound.playDefeat();
  } else if (state.enemies.length === 0 && state.reinforcementQueue.length === 0) {
    if (state.heroStats.runRelics.includes('taquara_flute')) {
      state.ballsEarned += 2;
      addFloatingText(state, state.heroX, GROUND_Y - 82, '+2 ● FLAUTA', '#fde047', 1.1);
    }
    if (hasFusion(state, 'fusion_calice_fartura')) {
      state.ballsEarned += 2;
      addFloatingText(state, state.heroX, GROUND_Y - 100, '+2 ● FARTURA', '#fde047', 1.1);
    }
    if (state.heroStats.runRelics.includes('amuleto_paje')) {
      const healAmt = Math.max(10, Math.round(state.heroStats.maxHp * 0.18));
      state.heroStats.hp = Math.min(state.heroStats.maxHp, state.heroStats.hp + healAmt);
      state.goldEarned += 15;
      addFloatingText(
        state,
        state.heroX,
        GROUND_Y - 118,
        `+${healAmt} HP · +15 OURO PAJÉ`,
        '#6ee7b7',
        1.05
      );
    }
    if (
      state.heroStats.heroId === 'vitoria_regia' &&
      (state.poisonedEnemiesInWave ?? 0) >= 3 &&
      state.heroStats.hp > 0
    ) {
      const vitHeal = Math.max(6, Math.round(state.heroStats.maxHp * 0.05));
      state.heroStats.hp = Math.min(state.heroStats.maxHp, state.heroStats.hp + vitHeal);
      addFloatingText(state, state.heroX, GROUND_Y - 134, `+${vitHeal} HP PÉTALAS`, '#4ade80', 1.0);
    }
    state.outcome = 'won';
    state.endDelayTimer = 0;
    sound.playWaveClear();
  }
}

export interface RoundThreat {
  /** Dano aproximado que chegaria ao Guardião neste round sem defender (armadura já descontada) */
  total: number;
  /** Parcela de golpes pesados telegrafados — passível de Bloqueio Perfeito */
  heavy: number;
  /** Quantidade de acertos previstos */
  hits: number;
}

/**
 * Derruba até 2 reforços da fila quando a onda quase acabou (ou o chefe entra na
 * fase 2), para que nenhuma onda termine no primeiro abate.
 */
function spawnWaveReinforcementsIfNeeded(state: BattleState): boolean {
  if (state.heroStats.hp <= 0 || state.reinforcementQueue.length === 0) return false;
  const shouldTrigger =
    state.enemies.length === 0 ||
    (!state.reinforcementsTriggered && state.enemies.length <= 1 && state.turnNumber >= 2) ||
    (!state.reinforcementsTriggered && state.enemies.some((e) => e.isBoss && e.bossPhase === 2));
  if (!shouldTrigger) return false;

  const batch = state.reinforcementQueue.splice(0, 2);
  const openTiles = [5, 4, 3];
  const spawned: Enemy[] = [];
  for (let i = 0; i < batch.length; i += 1) {
    const kind = batch[i];
    const tile = openTiles[i % openTiles.length];
    const spawnX = Math.min(ARENA_WIDTH - 46, tileToX(tile) + i * 24);
    const enemy = createSummonedEnemy(
      kind,
      spawnX,
      GROUND_Y,
      state.wave,
      state.chapter,
      state.director,
      state.heroStats.oaths,
      state.nextId++,
      0.85
    );
    const profile = getEnemyTileProfile(enemy, state.heroStats.oaths);
    enemy.moveTiles = profile.moveTiles;
    enemy.rangeTiles = profile.rangeTiles;
    enemy.tile = tile;
    enemy.homeX = tileToX(tile);
    enemy.turnAnimPhase = 'idle';
    enemy.turnAnimTimer = 0;
    enemy.combatState = 'IDLE';
    state.enemies.push(enemy);
    spawned.push(enemy);
    spawnParticles(state, spawnX, GROUND_Y - 22, '#f59e0b', 14, 1.15);
    spawnShockwave(state, spawnX, GROUND_Y - 18, 62, '#fb923c', 3, 0.36);
  }
  state.reinforcementsTriggered = true;
  rebalanceEnemyTileOffsets(state.enemies);
  refreshEnemyIntents(state);
  if (spawned.length > 0) {
    if (!state.enemies.some((e) => e.id === state.focusedEnemyId && e.hp > 0)) {
      state.focusedEnemyId = spawned[0].id;
    }
    addFloatingText(
      state,
      tileToX(4),
      GROUND_Y - 96,
      '⚠ REFORÇO DA MATA!',
      '#fbbf24',
      1.24
    );
    sound.playBumper();
    return true;
  }
  return false;
}

/**
 * Lê as intenções visíveis dos inimigos e estima o dano do próximo turno deles.
 * Alimenta o aviso de ameaça do dock: é o número que torna DEFENDER uma decisão.
 * Também é o que o piloto do Auto-Turno lê para decidir defender.
 */
export function predictRoundThreat(state: BattleState): RoundThreat {
  const armor = state.heroStats.armor;
  const perHit = (raw: number) => mitigateDamageByArmor(raw, armor);
  let total = 0;
  let heavy = 0;
  let hits = 0;

  for (const e of state.enemies) {
    if (e.hp <= 0 || e.stunTimer > 0) continue;
    const kind = e.intentKind;
    if (kind === 'attack' || kind === 'ranged' || kind === 'shield_attack') {
      total += perHit(e.intentValue ?? e.atk);
      hits += 1;
    } else if (kind === 'special_ready') {
      if (e.isBoss && e.specialKind === 'rune_volley') {
        const bolts = e.bossPhase === 2 ? 3 : 2;
        const volleyDmg = perHit(Math.round(e.atk * 0.72)) * bolts;
        total += volleyDmg;
        heavy += volleyDmg;
        hits += bolts;
      } else if (e.intentValue !== undefined) {
        const dmg = perHit(e.intentValue);
        total += dmg;
        heavy += dmg;
        hits += 1;
      }
    }
  }

  for (const hazard of state.groundHazards) {
    if (!hazard.hostile || !isHeroOnHazard(state, hazard)) continue;
    total += perHit(Math.max(4, Math.round(hazard.dps * 0.55)));
    hits += 1;
  }

  return { total, heavy, hits };
}

export interface HeroStrikeEstimate {
  /** Dano conservador (sem crítico, sem splash) de um ATACAR no alvo focado */
  damage: number;
  /** true quando esse dano basta para abater o alvo focado neste turno */
  lethal: boolean;
  /** true quando o alvo focado está fora de alcance — ATACAR avança em vez de golpear */
  needsAdvance: boolean;
  /**
   * v10.2: true quando outro inimigo ocupa todas as casas até o alvo — não há
   * para onde avançar e o ATACAR cai em quem bloqueia o caminho.
   */
  blocked: boolean;
}

/**
 * Estimativa conservadora do ATACAR no alvo focado, usada para marcar ABATE no
 * prato de intenção do alvo e ajudar na prioridade de alvos.
 */
export function estimateHeroStrike(state: BattleState): HeroStrikeEstimate {
  const none: HeroStrikeEstimate = { damage: 0, lethal: false, needsAdvance: false, blocked: false };
  const target = state.enemies.find((e) => e.id === state.focusedEnemyId && e.hp > 0);
  if (!target) return none;

  const rangeTiles = getHeroRangeTiles(state);
  const targetTile = target.tile ?? xToTile(target.x);
  if (Math.abs(targetTile - state.heroTile) > rangeTiles) {
    return {
      damage: 0,
      lethal: false,
      needsAdvance: true,
      blocked: getAdvanceTileToward(state, target) === null,
    };
  }

  const stats = state.heroStats;
  const baseStrike =
    getEffectiveHeroAtk(stats) * (state.activeSynergies.includes('Ataque') ? 1.25 : 1);
  const isEliteTarget =
    target.isBoss ||
    target.kind === 'dark_knight' ||
    target.kind === 'brute' ||
    target.kind === 'shieldbearer' ||
    target.kind === 'golem_quartzo' ||
    target.kind === 'besta_fera';
  const oncaMult = isEliteTarget && stats.runRelics.includes('onca_fang') ? 1.3 : 1;
  const elemMatch = getElementalMultiplier(
    HERO_TACTICAL_PROFILES[stats.heroId].element,
    target.element ?? 'terra'
  );
  const perHit = Math.max(
    1,
    Math.round(baseStrike * oncaMult * elemMatch.mult * getChaliceEmberMult(state))
  );

  // Com mais de um alvo em alcance, os golpes extras vão para outros inimigos
  // (Mapinguari acerta todos com a onda sísmica).
  const inRange = state.enemies.filter(
    (e) => e.hp > 0 && Math.abs((e.tile ?? xToTile(e.x)) - state.heroTile) <= rangeTiles
  );
  const hitsOnFocus =
    stats.heroId === 'mapinguari' || inRange.length <= 1 ? Math.max(1, stats.multiStrike) : 1;
  const damage = perHit * hitsOnFocus;

  // Mesma aritmética de escudo/perfuração de damageEnemy
  const pierceHp = elemMatch.shieldPierce > 0 ? Math.round(damage * elemMatch.shieldPierce) : 0;
  const shieldPool = damage - pierceHp;
  const absorbed = Math.min(target.shield, shieldPool);
  const hpLeft = target.hp - (pierceHp + (shieldPool - absorbed));

  const isElite =
    target.kind === 'brute' ||
    target.kind === 'dark_knight' ||
    target.kind === 'shieldbearer' ||
    target.kind === 'necromancer' ||
    target.kind === 'shaman' ||
    target.kind === 'golem_quartzo' ||
    target.kind === 'besta_fera';
  const canExecute =
    stats.executeThreshold > 0 && !target.isBoss && (!isElite || stats.executeThreshold >= 0.25);
  const lethal =
    hpLeft <= 0 || (canExecute && hpLeft > 0 && hpLeft / target.maxHp <= stats.executeThreshold);

  return { damage, lethal, needsAdvance: false, blocked: false };
}
