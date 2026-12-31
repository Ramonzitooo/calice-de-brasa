import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useMetaStore } from '../game/metaStore';
import {
  BookOpen,
  Flame,
  Footprints,
  Pause,
  Play,
  Repeat,
  Shield,
  Sword,
} from 'lucide-react';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOSS_PILLAR_RADIUS,
  BOSS_SLAM_RADIUS,
  CHALICE_EMBER_BONUS_PER_STACK,
  GROUND_Y,
  HERO_RADIUS,
  TILE_COUNT,
  buildWaveWindowEntry,
  createBattleState,
  cycleFocusedEnemy,
  estimateHeroStrike,
  executeHeroTurnAction,
  getBossPillarCount,
  getBossPillarPositions,
  getChaliceEmberStacks,
  predictRoundThreat,
  setFocusedEnemy,
  stepBattleState,
  tileToX,
  xToTile,
  type BattleInput,
  type BattleState,
  type RoundThreat,
} from '../game/combat';
import { useGamepadActions } from '../game/gamepad';
import {
  ASCENSION_DEFS,
  CORRUPTED_MUTATIONS,
  ELEMENT_META,
  HEROES,
  HERO_TACTICAL_PROFILES,
  OATHS,
  RUN_RELICS,
  SYNERGIES,
  TRAIL_MODIFIERS,
  getActiveSynergies,
  getFusionRecipeById,
} from '../game/data';
import {
  ENEMY_SPRITE_SHEETS,
  HERO_SPRITE_SHEETS,
  drawBiomeBackground,
  drawDyingEnemy,
  drawStylizedEnemy,
  drawStylizedHero,
  drawVfxStripFrame,
  getBossSpriteSheet,
  getCachedImage,
  getHeroSpriteUrl,
  getSheetPortraitStyle,
  preloadAllFolkloreSprites,
} from '../game/sprites';
import { formatKeyCode } from '../game/storage';
import type {
  BattleHudMeta,
  BossVariant,
  ChapterDef,
  ChapterId,
  Enemy,
  EnemyIntentKind,
  HeroId,
  HeroTurnAction,
  KeybindConfig,
  RunDirectorMemory,
  RunHeroStats,
  RunTelemetry,
  TrailModifierId,
  TurnPhase,
  WaveWindowEntry,
} from '../game/types';
import { areRunHeroStatsEquivalent, cloneHeroStatsSnapshot } from './hudSyncUtils';
import { PixelBadge, PixelButton } from './PixelUI';

interface BattleCanvasProps {
  wave: number;
  chapter: ChapterDef;
  heroStats: RunHeroStats;
  directorMemory: RunDirectorMemory;
  speedMultiplier: 1 | 2;
  /**
   * Auto-Turno: o piloto joga pelo Guardião — ataca, avança, defende contra golpe
   * pesado ou ameaça letal e prioriza abates/curandeiros (v10.2). O jogador só
   * escolhe alvo. O padrão vem das configurações.
   */
  autoTurn: boolean;
  onToggleAutoTurn: () => void;
  keybinds: KeybindConfig;
  shakeIntensity: 0 | 0.5 | 1;
  colorblindMode: boolean;
  reduceFlashes?: boolean;
  autoPauseOnBlur?: boolean;
  isFirstRun: boolean;
  dailySeed?: number;
  activeTrail?: TrailModifierId;
  externalPaused?: boolean;
  skillBadges?: Array<{ id: string; name: string; count: number; evolved: boolean }>;
  ballsBank?: number;
  onStatsSync: (
    stats: RunHeroStats,
    goldEarned: number,
    ballsEarned: number,
    telemetry?: RunTelemetry,
    hudMeta?: BattleHudMeta
  ) => void;
  onWaveWon: (
    finalStats: RunHeroStats,
    goldEarned: number,
    ballsEarned: number,
    telemetry: RunTelemetry,
    waveWindowEntry: WaveWindowEntry
  ) => void;
  onDefeat: (goldEarned: number, telemetry: RunTelemetry) => void;
  onAbandon: () => void;
  onOpenGrimoire?: () => void;
}

interface TurnTimelineActor {
  key: string;
  name: string;
  portraitUrl: string;
  sheetStyle?: CSSProperties;
  isHero: boolean;
  isActive: boolean;
  isNext: boolean;
}

interface TurnHudSnapshot {
  key: string;
  turnNumber: number;
  turnPhase: TurnPhase;
  bannerText: string;
  hasBoss: boolean;
  outcome: BattleState['outcome'];
  actors: TurnTimelineActor[];
}

interface ChaliceHudSnapshot {
  waveBalls: number;
  defeatedCount: number;
  totalEnemiesInWave: number;
  anomalyId: string | null;
}

interface LaneHudSnapshot {
  heroTile: number;
  moveTiles: number;
  rangeTiles: number;
  hitsPerTurn: number;
  isMoving: boolean;
}

type TurnOrbState = 'ready' | 'queued' | 'idle' | 'locked';

const TURN_ACTION_LABEL: Record<HeroTurnAction, string> = {
  attack: 'Atacar',
  guard: 'Defender',
  ultimate: 'Supremo',
};

const TURN_ORB_ICONS: Record<HeroTurnAction, ReactNode> = {
  attack: <Sword className="h-5 w-5" />,
  guard: <Shield className="h-5 w-5" />,
  ultimate: <Flame className="h-5 w-5" />,
};

interface TurnOrbProps {
  action: HeroTurnAction;
  label: string;
  hotkey: string;
  orbState: TurnOrbState;
  /** destaque de alerta: há motivo urgente para esta ação (ex.: golpe pesado chegando) */
  alert?: boolean;
  /** muda a cada recusa (ex.: Supremo sem carga) para reprisar o tremor */
  deniedSeq?: number;
  reduceFlashes: boolean;
  onAction: (action: HeroTurnAction) => void;
}

/** Orbe de comando do turno (ATACAR / DEFENDER / SUPREMO) — clicável, tocável e acionável por tecla. */
const TurnOrb = memo(function TurnOrb({
  action,
  label,
  hotkey,
  orbState,
  alert = false,
  deniedSeq = 0,
  reduceFlashes,
  onAction,
}: TurnOrbProps) {
  const isReady = orbState === 'ready';
  const isQueued = orbState === 'queued';
  const dimmed = orbState === 'idle' ? 'opacity-60' : orbState === 'locked' ? 'opacity-40' : '';
  const ringClass = isQueued
    ? 'border-sky-400'
    : alert && isReady
      ? 'border-rose-400'
      : 'border-amber-400';
  const animClass =
    deniedSeq > 0
      ? 'turn-orb-denied'
      : isReady && !reduceFlashes
        ? alert
          ? 'turn-orb-alert'
          : 'turn-orb-ready'
        : '';

  return (
    <div className="flex flex-col items-center">
      <button
        key={deniedSeq}
        type="button"
        aria-label={`${label} (${hotkey})`}
        data-alert={alert && isReady ? '1' : undefined}
        onPointerDown={(e) => {
          e.preventDefault();
          onAction(action);
        }}
        className={`relative flex h-12 w-12 xl:h-[50px] xl:w-[50px] shrink-0 items-center justify-center rounded-full border-2 bg-[#111622] touch-manipulation select-none transition-transform duration-150 ${
          isReady || isQueued ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default'
        } ${ringClass} ${dimmed} ${animClass}`}
      >
        <span className={orbIconClass(isReady, alert)}>{TURN_ORB_ICONS[action]}</span>
        <span className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 rounded border border-[#5c4328] bg-[#0b0e14] px-1.5 py-[1px] font-mono-num text-[8px] font-bold leading-none text-[#fef3c7] whitespace-nowrap shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
          {hotkey}
        </span>
        {isQueued && (
          <span className="absolute -top-2 border border-sky-400 bg-[#0b0e14] px-1 font-mono-num text-[7.5px] font-black leading-[11px] text-sky-200 whitespace-nowrap">
            FILA
          </span>
        )}
        {alert && isReady && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-rose-200 bg-rose-600 font-display text-[10px] font-black leading-none text-white">
            !
          </span>
        )}
      </button>
      <span
        className={`mt-2.5 font-display text-[9px] font-black uppercase leading-none tracking-[0.12em] whitespace-nowrap ${
          alert && isReady ? 'text-rose-300' : isReady ? 'text-[#fef3c7]' : 'text-[#a99375]'
        }`}
      >
        {label}
      </span>
    </div>
  );
});

function orbIconClass(isReady: boolean, alert: boolean): string {
  if (!isReady) return 'text-[#a99375]';
  return alert ? 'text-rose-300' : 'text-amber-300';
}

function getEnemyPortraitStyle(enemy: Enemy, chapterId: ChapterDef['id']): CSSProperties {
  const spec = enemy.isBoss
    ? getBossSpriteSheet(chapterId, enemy.bossVariant)
    : ENEMY_SPRITE_SHEETS[enemy.kind as Exclude<Enemy['kind'], 'boss'>];
  return getSheetPortraitStyle(spec, 0, 0);
}

function buildTurnHudSnapshot(state: BattleState): TurnHudSnapshot {
  const alive = state.enemies.filter((e) => e.hp > 0).sort((a, b) => a.x - b.x);
  const heroDef = HEROES[state.heroStats.heroId];
  const heroActor: TurnTimelineActor = {
    key: `hero-${state.turnNumber}`,
    name: heroDef.name,
    portraitUrl: heroDef.portraitUrl,
    isHero: true,
    isActive: false,
    isNext: false,
  };

  const toEnemyActor = (e: Enemy): TurnTimelineActor => ({
    key: `e-${e.id}`,
    name: e.name,
    portraitUrl: '',
    sheetStyle: getEnemyPortraitStyle(e, state.chapter.id),
    isHero: false,
    isActive: false,
    isNext: false,
  });

  const actors: TurnTimelineActor[] = [];
  if (state.turnPhase === 'enemy_queue') {
    const active = alive.find((e) => e.id === state.activeEnemyId);
    const queued = state.enemyTurnQueue
      .map((id) => alive.find((e) => e.id === id))
      .filter((e): e is Enemy => Boolean(e && e.id !== active?.id));
    if (active) actors.push(toEnemyActor(active));
    for (const q of queued) {
      if (actors.length >= 4) break;
      actors.push(toEnemyActor(q));
    }
    actors.push(heroActor);
  } else {
    actors.push(heroActor);
    for (const e of alive) {
      if (actors.length >= 5) break;
      actors.push(toEnemyActor(e));
    }
  }

  const trimmed = actors.slice(0, 5);
  if (trimmed[0]) trimmed[0].isActive = true;
  if (trimmed[1]) trimmed[1].isNext = true;

  const hasBoss = alive.some((e) => e.isBoss);
  const bannerText = state.turnBannerText || `TURNO ${state.turnNumber}`;
  const key = [
    state.turnNumber,
    state.turnPhase,
    bannerText,
    state.activeEnemyId ?? 'none',
    hasBoss ? 'B' : 'N',
    state.outcome,
    trimmed.map((a) => `${a.key}:${a.isActive ? 1 : 0}:${a.isNext ? 1 : 0}`).join(','),
  ].join('|');

  return {
    key,
    turnNumber: state.turnNumber,
    turnPhase: state.turnPhase,
    bannerText,
    hasBoss,
    outcome: state.outcome,
    actors: trimmed,
  };
}

function drawIntentVectorIcon(
  ctx: CanvasRenderingContext2D,
  kind: EnemyIntentKind,
  cx: number,
  cy: number,
  color: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'attack') {
    // Crossed swords
    ctx.beginPath();
    ctx.moveTo(-4.5, 4.5);
    ctx.lineTo(4.5, -4.5);
    ctx.moveTo(4.5, 4.5);
    ctx.lineTo(-4.5, -4.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3.5, 1.5);
    ctx.lineTo(-1.5, 3.5);
    ctx.moveTo(3.5, 1.5);
    ctx.lineTo(1.5, 3.5);
    ctx.stroke();
  } else if (kind === 'ranged') {
    // Diagonal arrow/bolt
    ctx.beginPath();
    ctx.moveTo(-4.5, 4);
    ctx.lineTo(4, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.5, -4.5);
    ctx.lineTo(0.8, -4);
    ctx.lineTo(4, -0.8);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'shield_attack') {
    // Mini shield + diagonal blade
    ctx.beginPath();
    ctx.moveTo(-4.5, -3.5);
    ctx.lineTo(0, -4.8);
    ctx.lineTo(4.5, -3.5);
    ctx.lineTo(4.2, 1.2);
    ctx.quadraticCurveTo(0, 5.2, 0, 5.2);
    ctx.quadraticCurveTo(-4.2, 1.2, -4.5, -3.5);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-2.5, 2.5);
    ctx.lineTo(2.8, -2.8);
    ctx.stroke();
  } else if (kind === 'heal') {
    // Emerald cross
    ctx.fillRect(-1.5, -4.5, 3, 9);
    ctx.fillRect(-4.5, -1.5, 9, 3);
  } else if (kind === 'special_ready' || kind === 'special_prep') {
    // Warning diamond + exclamation bar
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 5);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -2.4);
    ctx.lineTo(0, 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 2.7, 0.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'advance') {
    // Left-pointing double chevron (advancing toward hero)
    ctx.beginPath();
    ctx.moveTo(0.8, -4);
    ctx.lineTo(-3.2, 0);
    ctx.lineTo(0.8, 4);
    ctx.moveTo(4.6, -4);
    ctx.lineTo(0.6, 0);
    ctx.lineTo(4.6, 4);
    ctx.stroke();
  } else {
    // Stunned frost star
    ctx.beginPath();
    ctx.moveTo(0, -4.8);
    ctx.lineTo(0, 4.8);
    ctx.moveTo(-4.8, 0);
    ctx.lineTo(4.8, 0);
    ctx.moveTo(-3.2, -3.2);
    ctx.lineTo(3.2, 3.2);
    ctx.moveTo(3.2, -3.2);
    ctx.lineTo(-3.2, 3.2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Nota tática exibida no prato do alvo focado */
type TargetNote = 'lethal' | 'advance' | 'blocked' | null;

function drawEnemyIntentPlate(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  isTarget: boolean,
  cbMode: boolean,
  t: number,
  targetNote: TargetNote = null,
  yOffset = 0
): void {
  const kind: EnemyIntentKind = enemy.intentKind ?? 'attack';
  const subLabel = enemy.intentSubLabel ?? 'Dano Previsto';
  const valueText =
    kind === 'heal'
      ? `+${enemy.intentValue ?? 0}`
      : kind === 'advance'
        ? `-${enemy.intentValue ?? 1} CASA${(enemy.intentValue ?? 1) > 1 ? 'S' : ''}`
        : kind === 'special_ready'
          ? enemy.intentValue !== undefined
            ? `× ${enemy.intentValue}`
            : 'ESPECIAL'
          : kind === 'special_prep'
            ? 'PREPARA'
            : kind === 'stunned'
              ? '0'
              : `× ${enemy.intentValue ?? enemy.atk}`;

  const isTelegraphing =
    enemy.combatState === 'TELEGRAPH' || Boolean(enemy.telegraphedSpecialReady);

  const palette =
    kind === 'heal'
      ? { border: '#34d399', icon: '#34d399', value: '#d1fae5', bg: 'rgba(6, 36, 29, 0.94)', glyph: '✚' }
      : kind === 'advance'
        ? { border: '#f59e0b', icon: '#fbbf24', value: '#fef3c7', bg: 'rgba(34, 22, 9, 0.94)', glyph: '«' }
        : kind === 'shield_attack'
          ? { border: '#38bdf8', icon: '#38bdf8', value: '#e0f2fe', bg: 'rgba(8, 30, 44, 0.94)', glyph: '■' }
          : kind === 'special_ready'
            ? {
                border: `rgba(251, 113, 133, ${0.78 + 0.22 * Math.sin(t * 14)})`,
                icon: '#fb7185',
                value: '#fecaca',
                bg: 'rgba(58, 10, 18, 0.95)',
                glyph: '◆',
              }
            : kind === 'special_prep'
              ? { border: '#fde047', icon: '#fde047', value: '#fef08a', bg: 'rgba(42, 30, 9, 0.94)', glyph: '◆' }
              : kind === 'stunned'
                ? { border: '#93c5fd', icon: '#93c5fd', value: '#dbeafe', bg: 'rgba(15, 29, 52, 0.94)', glyph: '❄' }
                : kind === 'ranged'
                  ? { border: '#c084fc', icon: '#d8b4fe', value: '#f3e8ff', bg: 'rgba(26, 15, 38, 0.94)', glyph: '▲' }
                  : { border: '#f87171', icon: '#fb923c', value: '#fef3c7', bg: 'rgba(11, 14, 20, 0.93)', glyph: '▲' };

  const plateBottomY = enemy.y - (enemy.isBoss ? 68 : 48) - yOffset;
  const pointerH = 5;
  const pillH = 29;
  const pillBottom = plateBottomY - pointerH;
  const pillTop = pillBottom - pillH;

  ctx.save();
  ctx.font = '800 12px "JetBrains Mono", monospace';
  const valW = ctx.measureText(valueText).width;
  ctx.font = '700 8.5px Outfit, sans-serif';
  const subW = ctx.measureText(subLabel).width;
  const cbW = cbMode ? 12 : 0;
  const topRowW = cbW + 16 + valW;
  const pillW = Math.max(76, Math.ceil(Math.max(topRowW, subW)) + 16);
  const pillX = Math.round(enemy.x - pillW / 2);

  // Outer gold target highlight ring when focused (emerald = abate, tracejado = fora de alcance)
  if (isTarget) {
    ctx.strokeStyle =
      targetNote === 'lethal'
        ? 'rgba(52, 211, 153, 0.9)'
        : targetNote === 'blocked'
          ? 'rgba(251, 113, 133, 0.82)'
          : 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = 2;
    if (targetNote === 'advance' || targetNote === 'blocked') ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.roundRect(pillX - 2, pillTop - 2, pillW + 4, pillH + 4, 5);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = palette.bg;
  ctx.beginPath();
  ctx.roundRect(pillX, pillTop, pillW, pillH, 4);
  ctx.fill();
  ctx.strokeStyle =
    isTelegraphing && kind !== 'special_ready'
      ? `rgba(253, 224, 71, ${0.65 + 0.35 * Math.sin(t * 16)})`
      : palette.border;
  ctx.lineWidth = isTelegraphing ? 2.1 : isTarget ? 1.4 : 1.5;
  ctx.stroke();

  // Semantic downward pointer triangle
  ctx.fillStyle = kind === 'special_ready' ? '#fb7185' : isTarget ? '#f59e0b' : palette.border;
  ctx.beginPath();
  ctx.moveTo(enemy.x - 5, pillBottom);
  ctx.lineTo(enemy.x + 5, pillBottom);
  ctx.lineTo(enemy.x, plateBottomY);
  ctx.closePath();
  ctx.fill();

  // Row 1: optional colorblind glyph + drawn vector icon + tabular-nums value
  let rx = enemy.x - topRowW / 2;
  const row1Y = pillTop + 10.5;
  if (cbMode) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 9px "JetBrains Mono", monospace';
    ctx.fillStyle = palette.value;
    ctx.fillText(palette.glyph, rx, row1Y);
    rx += 12;
  }
  drawIntentVectorIcon(ctx, kind, rx + 5.5, row1Y, palette.icon);
  rx += 16;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 12px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.value;
  ctx.fillText(valueText, rx, row1Y + 0.3);

  // Row 2: micro Outfit sublabel
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 8.5px Outfit, sans-serif';
  ctx.fillStyle = '#c7b396';
  ctx.fillText(subLabel, enemy.x, pillTop + 22);

  let stackTopY = pillTop - 4;

  // Target badge with drawn crosshair glyph (ABATE = um ATACAR derruba; AVANÇAR = fora de alcance;
  // BLOQUEADO = inimigo na frente impede o avanço, o golpe cai nele)
  if (isTarget) {
    const tLabel =
      targetNote === 'lethal'
        ? 'ALVO · ABATE'
        : targetNote === 'advance'
          ? 'ALVO · AVANÇAR'
          : targetNote === 'blocked'
            ? 'ALVO · BLOQUEADO'
            : 'ALVO';
    ctx.font = '800 9px "JetBrains Mono", monospace';
    const tw = Math.ceil(ctx.measureText(tLabel).width) + 24;
    const th = 16;
    const tx = Math.round(enemy.x - tw / 2);
    const ty = stackTopY - th;
    ctx.fillStyle = 'rgba(11, 14, 20, 0.96)';
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 3);
    ctx.fill();
    ctx.strokeStyle =
      targetNote === 'lethal'
        ? '#34d399'
        : targetNote === 'advance'
          ? '#fb923c'
          : targetNote === 'blocked'
            ? '#fb7185'
            : '#f59e0b';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Drawn crosshair
    const gx = tx + 9;
    const gy = ty + th / 2;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(gx, gy, 3.6, 0, Math.PI * 2);
    ctx.moveTo(gx - 5.2, gy);
    ctx.lineTo(gx - 1.8, gy);
    ctx.moveTo(gx + 1.8, gy);
    ctx.lineTo(gx + 5.2, gy);
    ctx.moveTo(gx, gy - 5.2);
    ctx.lineTo(gx, gy - 1.8);
    ctx.moveTo(gx, gy + 1.8);
    ctx.lineTo(gx, gy + 5.2);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle =
      targetNote === 'lethal' ? '#6ee7b7' : targetNote === 'blocked' ? '#fda4af' : '#fef08a';
    ctx.fillText(tLabel, tx + 17, gy + 0.4);
    stackTopY = ty - 6;
  }

  // Golden Spirit badge stacked cleanly above Target / Intent plate
  if (enemy.isGoldenSpirit) {
    const sLabel = '★ SACI';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.font = '900 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#0b0e14';
    ctx.fillText(sLabel, enemy.x + 1, stackTopY + 1);
    ctx.fillStyle = '#fde047';
    ctx.fillText(sLabel, enemy.x, stackTopY);
  }

  ctx.restore();
}

export function BattleCanvas({
  wave,
  chapter,
  heroStats,
  directorMemory,
  speedMultiplier,
  autoTurn,
  onToggleAutoTurn,
  keybinds,
  shakeIntensity,
  colorblindMode,
  reduceFlashes = false,
  autoPauseOnBlur = true,
  isFirstRun,
  dailySeed = 0,
  activeTrail,
  externalPaused = false,
  skillBadges = [],
  ballsBank = 0,
  onStatsSync,
  onWaveWon,
  onDefeat,
  onAbandon,
  onOpenGrimoire,
}: BattleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<BattleState | null>(null);
  const speedRef = useRef(speedMultiplier);
  speedRef.current = speedMultiplier;
  const keybindsRef = useRef(keybinds);
  keybindsRef.current = keybinds;
  const autoTurnRef = useRef(autoTurn);
  autoTurnRef.current = autoTurn;
  const toggleAutoTurnRef = useRef(onToggleAutoTurn);
  toggleAutoTurnRef.current = onToggleAutoTurn;
  /** ação agendada enquanto não é o turno do herói (consumida ao chegar em hero_ready) */
  const queuedActionRef = useRef<HeroTurnAction | null>(null);
  const manualActionsRef = useRef(0);
  const shakeRef = useRef(shakeIntensity);
  shakeRef.current = shakeIntensity;
  const colorblindRef = useRef(colorblindMode);
  colorblindRef.current = colorblindMode;
  const reduceFlashesRef = useRef(reduceFlashes);
  reduceFlashesRef.current = reduceFlashes;
  const autoPauseRef = useRef(autoPauseOnBlur);
  autoPauseRef.current = autoPauseOnBlur;
  const isFirstRunRef = useRef(isFirstRun);
  isFirstRunRef.current = isFirstRun;
  const directorMemoryRef = useRef(directorMemory);
  directorMemoryRef.current = directorMemory;
  const activeTrailRef = useRef(activeTrail);
  activeTrailRef.current = activeTrail;
  const dailySeedRef = useRef(dailySeed);
  dailySeedRef.current = dailySeed;

  const callbacksRef = useRef({ onStatsSync, onWaveWon, onDefeat });
  callbacksRef.current = { onStatsSync, onWaveWon, onDefeat };

  const [paused, setPaused] = useState(false);
  const effectivePaused = paused || externalPaused;
  const effectivePausedRef = useRef(effectivePaused);
  effectivePausedRef.current = effectivePaused;

  const viewTransformRef = useRef<{ scale: number; offsetX: number; offsetY: number }>({
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  });
  const viewSizeRef = useRef<{ w: number; h: number }>({ w: ARENA_WIDTH, h: ARENA_HEIGHT });

  const [ultCharge, setUltCharge] = useState(heroStats.ultimateCharge);
  const [turnNumber, setTurnNumber] = useState(1);
  const [heroGuarding, setHeroGuarding] = useState(false);
  const [cutIn, setCutIn] = useState<{ heroId: HeroId; name: string } | null>(null);
  const [bossCutIn, setBossCutIn] = useState<{
    bossName: string;
    title: string;
    chapterId: ChapterId;
    variant?: BossVariant;
  } | null>(null);
  const [turnHud, setTurnHud] = useState<TurnHudSnapshot | null>(null);
  const [chaliceHud, setChaliceHud] = useState<ChaliceHudSnapshot>({
    waveBalls: 0,
    defeatedCount: 0,
    totalEnemiesInWave: 1,
    anomalyId: null,
  });
  const [laneHud, setLaneHud] = useState<LaneHudSnapshot>({
    heroTile: 0,
    moveTiles: heroStats.moveTiles ?? HEROES[heroStats.heroId].baseMoveTiles,
    rangeTiles: heroStats.attackRangeTiles ?? HEROES[heroStats.heroId].baseRangeTiles,
    hitsPerTurn: heroStats.hitsPerTurn ?? HEROES[heroStats.heroId].baseHitsPerTurn,
    isMoving: false,
  });
  const [toastVisible, setToastVisible] = useState(false);
  const [toastSeq, setToastSeq] = useState(0);
  const [queuedAction, setQueuedAction] = useState<HeroTurnAction | null>(null);
  const [deniedSeq, setDeniedSeq] = useState<{ action: HeroTurnAction; seq: number } | null>(null);
  const [threat, setThreat] = useState<RoundThreat>({ total: 0, heavy: 0, hits: 0 });
  const lastBannerRef = useRef('');
  const lastTurnKeyRef = useRef('');

  /**
   * Comando do jogador para o turno: executa na hora se é o turno do herói;
   * senão fica na fila para o próximo hero_ready. No Auto-Turno o jogador só
   * escolhe alvo — as ações continuam nas mãos do piloto automático.
   */
  const requestTurnAction = useCallback((action: HeroTurnAction) => {
    const st = stateRef.current;
    if (!st || st.outcome !== 'ongoing' || effectivePausedRef.current) return;
    if (autoTurnRef.current) return;
    manualActionsRef.current += 1;
    if (st.turnPhase === 'hero_ready' || st.turnPhase === 'wave_intro') {
      if (executeHeroTurnAction(st, action)) {
        queuedActionRef.current = null;
        setQueuedAction(null);
        return;
      }
      setDeniedSeq((prev) => ({ action, seq: (prev?.seq ?? 0) + 1 }));
      return;
    }
    queuedActionRef.current = action;
    setQueuedAction(action);
  }, []);

  useEffect(() => {
    const text = turnHud?.bannerText ?? '';
    if (!text || text === lastBannerRef.current || turnHud?.outcome !== 'ongoing') return;
    lastBannerRef.current = text;
    setToastSeq((s) => s + 1);
    setToastVisible(true);
    const timer = window.setTimeout(() => setToastVisible(false), 1450);
    return () => window.clearTimeout(timer);
  }, [turnHud?.bannerText, turnHud?.outcome]);

  const syncTurnSnapshot = useCallback((st: BattleState) => {
    const snap = buildTurnHudSnapshot(st);
    if (snap.key !== lastTurnKeyRef.current) {
      lastTurnKeyRef.current = snap.key;
      setTurnHud(snap);
    }
  }, []);

  const handleCanvasClick = useCallback((e: MouseEvent<HTMLCanvasElement>) => {
    if (effectivePausedRef.current) return;
    const canvas = canvasRef.current;
    const st = stateRef.current;
    if (!canvas || !st || st.outcome !== 'ongoing') return;
    const rect = canvas.getBoundingClientRect();
    const { scale, offsetX, offsetY } = viewTransformRef.current;
    const ax = (e.clientX - rect.left - offsetX) / Math.max(0.01, scale);
    const ay = (e.clientY - rect.top - offsetY) / Math.max(0.01, scale);

    let bestId: number | null = null;
    let bestDist = Infinity;
    for (const enemy of st.enemies) {
      if (enemy.hp <= 0) continue;
      const d = Math.hypot(ax - enemy.x, ay - enemy.y);
      if (d <= enemy.radius + 42 && d < bestDist) {
        bestDist = d;
        bestId = enemy.id;
      }
    }
    if (bestId !== null) {
      setFocusedEnemy(st, bestId);
      st.onboarding.moved = true;
    }
  }, []);

  useEffect(() => {
    preloadAllFolkloreSprites();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const syncSize = (width: number, height: number) => {
      const nextW = Math.max(ARENA_WIDTH, Math.round(width || ARENA_WIDTH));
      const nextH = Math.max(ARENA_HEIGHT, Math.round(height || ARENA_HEIGHT));
      viewSizeRef.current.w = nextW;
      viewSizeRef.current.h = nextH;
    };
    const rect = canvas.getBoundingClientRect();
    syncSize(rect.width, rect.height);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        syncSize(entry.contentRect.width, entry.contentRect.height);
      });
      observer.observe(canvas);
    }
    const onResize = () => {
      const r = canvas.getBoundingClientRect();
      syncSize(r.width, r.height);
    };
    window.addEventListener('resize', onResize);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    const isLeftKey = (e: KeyboardEvent) =>
      e.code === keybindsRef.current.moveLeft || e.key === 'ArrowLeft';
    const isRightKey = (e: KeyboardEvent) =>
      e.code === keybindsRef.current.moveRight || e.key === 'ArrowRight';
    const isPauseKey = (e: KeyboardEvent) =>
      e.code === keybindsRef.current.pause || e.key === 'Escape';

    const onKeyDown = (e: KeyboardEvent) => {
      if (externalPaused) return;
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        return;
      }

      if (isPauseKey(e)) {
        if (stateRef.current && stateRef.current.outcome !== 'ongoing') return;
        e.preventDefault();
        setPaused((prev) => !prev);
        return;
      }

      if (effectivePausedRef.current) return;
      const st = stateRef.current;
      if (!st) return;

      // Orbes de comando: evita que a tecla reative um botão que ficou focado
      // depois de um clique (Espaço/Enter "clicam" o botão focado no keyup).
      const commandKey =
        e.code === keybindsRef.current.attack ||
        e.code === keybindsRef.current.guard ||
        e.code === keybindsRef.current.ultimate ||
        e.code === keybindsRef.current.autoTurn;
      if (commandKey) {
        e.preventDefault();
        if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
      }

      if (e.code === keybindsRef.current.autoTurn) {
        if (!e.repeat) toggleAutoTurnRef.current();
        return;
      }
      if (e.code === keybindsRef.current.attack) {
        if (!e.repeat) requestTurnAction('attack');
        return;
      }
      if (e.code === keybindsRef.current.guard) {
        if (!e.repeat) requestTurnAction('guard');
        return;
      }
      if (e.code === keybindsRef.current.ultimate) {
        if (!e.repeat) requestTurnAction('ultimate');
        return;
      }

      if (isLeftKey(e)) {
        e.preventDefault();
        if (!e.repeat) {
          cycleFocusedEnemy(st, -1);
          st.onboarding.moved = true;
        }
        return;
      }
      if (isRightKey(e)) {
        e.preventDefault();
        if (!e.repeat) {
          cycleFocusedEnemy(st, 1);
          st.onboarding.moved = true;
        }
      }
    };

    const onVisibilityChange = () => {
      if (autoPauseRef.current && document.visibilityState === 'hidden') {
        setPaused(true);
      }
    };
    const onBlur = () => {
      if (autoPauseRef.current) {
        setPaused(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [externalPaused, requestTurnAction]);

  useGamepadActions(
    {
      onConfirm: () => {
        if (!effectivePausedRef.current) requestTurnAction('attack');
      },
      onCancel: () => {
        if (!effectivePausedRef.current) requestTurnAction('guard');
      },
      onSpecial: () => {
        if (!effectivePausedRef.current) requestTurnAction('ultimate');
      },
      onToggleAuto: () => {
        if (!effectivePausedRef.current) toggleAutoTurnRef.current();
      },
      onPause: () => {
        if (!externalPaused) setPaused((prev) => !prev);
      },
      onMoveAxis: (dir) => {
        const st = stateRef.current;
        if (!st || effectivePausedRef.current) return;
        cycleFocusedEnemy(st, dir);
        st.onboarding.moved = true;
      },
    },
    !externalPaused
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = createBattleState(
      wave,
      heroStats,
      chapter,
      directorMemoryRef.current,
      dailySeedRef.current,
      activeTrailRef.current
    );
    stateRef.current = state;
    lastBannerRef.current = '';
    lastTurnKeyRef.current = '';
    queuedActionRef.current = null;
    setQueuedAction(null);

    let lastSyncedStats: RunHeroStats | null = null;
    let lastSyncedGold = -1;
    let lastSyncedBalls = -1;
    let lastSyncedMeta: BattleHudMeta | null = null;
    let lastSyncedPhase: BattleState['turnPhase'] | null = null;
    let lastSyncedOutcome: BattleState['outcome'] | null = null;

    const pushHudSync = (st: BattleState, force = false) => {
      setUltCharge(Math.floor(st.heroStats.ultimateCharge));
      setTurnNumber(st.turnNumber);
      setHeroGuarding(st.heroGuarding);
      syncTurnSnapshot(st);
      const nextThreat = predictRoundThreat(st);
      setThreat((prev) =>
        prev.total === nextThreat.total &&
        prev.heavy === nextThreat.heavy &&
        prev.hits === nextThreat.hits
          ? prev
          : nextThreat
      );
      setLaneHud((prev) => {
        const nextMove = st.heroStats.moveTiles ?? 1;
        const nextRange = st.heroStats.attackRangeTiles ?? 1;
        const nextHits = st.heroStats.hitsPerTurn ?? 1;
        if (
          prev.heroTile === st.heroTile &&
          prev.moveTiles === nextMove &&
          prev.rangeTiles === nextRange &&
          prev.hitsPerTurn === nextHits &&
          prev.isMoving === st.heroMovingToTile
        ) {
          return prev;
        }
        return {
          heroTile: st.heroTile,
          moveTiles: nextMove,
          rangeTiles: nextRange,
          hitsPerTurn: nextHits,
          isMoving: st.heroMovingToTile,
        };
      });
      setChaliceHud((prev) => {
        const nextAnomaly = st.anomaly?.id ?? null;
        if (
          prev.waveBalls === st.ballsEarned &&
          prev.defeatedCount === st.defeatedCount &&
          prev.totalEnemiesInWave === st.totalEnemiesInWave &&
          prev.anomalyId === nextAnomaly
        ) {
          return prev;
        }
        return {
          waveBalls: st.ballsEarned,
          defeatedCount: st.defeatedCount,
          totalEnemiesInWave: st.totalEnemiesInWave,
          anomalyId: nextAnomaly,
        };
      });

      const anomalyName = st.anomaly?.name ?? null;
      const anomalyColor = st.anomaly?.badgeColor ?? null;
      const metaChanged =
        !lastSyncedMeta ||
        lastSyncedMeta.defeatedCount !== st.defeatedCount ||
        lastSyncedMeta.totalEnemiesInWave !== st.totalEnemiesInWave ||
        lastSyncedMeta.directorTierLabel !== st.director.tierLabel ||
        lastSyncedMeta.anomalyName !== anomalyName ||
        lastSyncedMeta.anomalyColor !== anomalyColor;
      const phaseChanged =
        lastSyncedPhase !== st.turnPhase || lastSyncedOutcome !== st.outcome;
      const statsChanged =
        !lastSyncedStats || !areRunHeroStatsEquivalent(lastSyncedStats, st.heroStats);
      const economyChanged =
        lastSyncedGold !== st.goldEarned || lastSyncedBalls !== st.ballsEarned;

      if (force || phaseChanged || statsChanged || economyChanged || metaChanged) {
        const statsSnapshot = cloneHeroStatsSnapshot(st.heroStats);
        const metaSnapshot: BattleHudMeta = {
          defeatedCount: st.defeatedCount,
          totalEnemiesInWave: st.totalEnemiesInWave,
          directorTierLabel: st.director.tierLabel,
          anomalyName,
          anomalyColor,
        };
        lastSyncedStats = statsSnapshot;
        lastSyncedGold = st.goldEarned;
        lastSyncedBalls = st.ballsEarned;
        lastSyncedMeta = metaSnapshot;
        lastSyncedPhase = st.turnPhase;
        lastSyncedOutcome = st.outcome;
        callbacksRef.current.onStatsSync(
          statsSnapshot,
          st.goldEarned,
          st.ballsEarned,
          { ...st.telemetry },
          metaSnapshot
        );
      }
    };

    pushHudSync(state, true);
    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let renderTime = 0;
    let syncTimer = 0;
    let resolved = false;
    let lastCutInActive = false;
    let lastBossCutInActive = false;

    // Caches de gradientes e afterimages sem ctx.filter (invalidados por dimensão/DPR/bioma)
    let gradCacheKey = '';
    const hazardGradCache = new Map<string, CanvasGradient>();
    let shieldDomeGuardGrad: CanvasGradient | null = null;
    let shieldDomePassiveGrad: CanvasGradient | null = null;
    let goldFogGrad: CanvasGradient | null = null;
    let lowHpVigGrad: CanvasGradient | null = null;
    let bossPhase2BarGrad: CanvasGradient | null = null;
    const afterimageCanvasCache = new Map<HTMLImageElement, HTMLCanvasElement>();

    const getTintedAfterimage = (img: HTMLImageElement): HTMLCanvasElement | null => {
      const cached = afterimageCanvasCache.get(img);
      if (cached) return cached;
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) return null;
      const off = document.createElement('canvas');
      off.width = img.naturalWidth;
      off.height = img.naturalHeight;
      const offCtx = off.getContext('2d');
      if (!offCtx) return null;
      offCtx.imageSmoothingEnabled = false;
      offCtx.drawImage(img, 0, 0);
      offCtx.globalCompositeOperation = 'source-atop';
      offCtx.fillStyle = 'rgba(56, 189, 248, 0.72)';
      offCtx.fillRect(0, 0, off.width, off.height);
      offCtx.globalCompositeOperation = 'lighter';
      offCtx.globalAlpha = 0.25;
      offCtx.drawImage(img, 0, 0);
      offCtx.globalAlpha = 1;
      offCtx.globalCompositeOperation = 'source-over';
      afterimageCanvasCache.set(img, off);
      return off;
    };

    const render = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!effectivePausedRef.current) {
        elapsed += rawDt;
        const simDt = rawDt * speedRef.current;
        renderTime += simDt;

        // Comando agendado durante o turno dos inimigos dispara assim que o turno do herói abre
        const queued = queuedActionRef.current;
        if (!autoTurnRef.current && queued && state.turnPhase === 'hero_ready') {
          queuedActionRef.current = null;
          setQueuedAction(null);
          if (!executeHeroTurnAction(state, queued)) {
            setDeniedSeq((prev) => ({ action: queued, seq: (prev?.seq ?? 0) + 1 }));
          }
        }

        const input: BattleInput = autoTurnRef.current
          ? { autoTurn: true }
          : { manualTurn: true };

        stepBattleState(state, simDt, true, input);

        const cutInNow = state.ultimateCutInTimer > 0;
        if (cutInNow && !lastCutInActive) {
          setCutIn({ heroId: state.ultimateCutInHeroId, name: state.ultimateCutInName });
        } else if (!cutInNow && lastCutInActive) {
          setCutIn(null);
        }
        lastCutInActive = cutInNow;

        const bossCutInNow = state.bossCutInTimer > 0;
        if (bossCutInNow && !lastBossCutInActive) {
          setBossCutIn({
            bossName: state.bossCutInBossName,
            title: state.bossCutInTitle,
            chapterId: state.bossCutInChapterId,
            variant: state.bossCutInVariant,
          });
        } else if (!bossCutInNow && lastBossCutInActive) {
          setBossCutIn(null);
        }
        lastBossCutInActive = bossCutInNow;

        syncTimer += rawDt;
        const phaseOrOutcomeTransition =
          lastSyncedPhase !== state.turnPhase || lastSyncedOutcome !== state.outcome;
        if (phaseOrOutcomeTransition) {
          syncTimer = 0;
          pushHudSync(state, true);
        } else if (syncTimer >= 0.06) {
          syncTimer = 0;
          pushHudSync(state, false);
        }

        const winDelay = state.isBossWave ? 0.95 : 0.75;
        if (!resolved && state.outcome === 'won' && state.endDelayTimer >= winDelay) {
          resolved = true;
          callbacksRef.current.onWaveWon(
            { ...state.heroStats },
            state.goldEarned,
            state.ballsEarned,
            { ...state.telemetry },
            buildWaveWindowEntry(state)
          );
          return;
        }

        if (!resolved && state.outcome === 'lost' && state.endDelayTimer >= 0.7) {
          resolved = true;
          callbacksRef.current.onDefeat(state.goldEarned, { ...state.telemetry });
          return;
        }
      }

      const dpr = useMetaStore.getState().settings.performanceMode
        ? 1
        : Math.min(2, window.devicePixelRatio || 1);
      const viewW = viewSizeRef.current.w;
      const viewH = viewSizeRef.current.h;
      const targetW = Math.round(viewW * dpr);
      const targetH = Math.round(viewH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const nextGradCacheKey = `${viewW}x${viewH}@${dpr}:${chapter.biome}`;
      if (gradCacheKey !== nextGradCacheKey) {
        gradCacheKey = nextGradCacheKey;
        hazardGradCache.clear();
        shieldDomeGuardGrad = null;
        shieldDomePassiveGrad = null;
        goldFogGrad = null;
        lowHpVigGrad = null;
        bossPhase2BarGrad = null;
      }

      const dockReserve = Math.min(140, Math.max(116, viewH * 0.17));
      const scale = Math.min(viewW / ARENA_WIDTH, (viewH - dockReserve) / ARENA_HEIGHT);
      const offsetX = (viewW - ARENA_WIDTH * scale) / 2;
      const offsetY = viewH - dockReserve - ARENA_HEIGHT * scale;
      viewTransformRef.current = { scale, offsetX, offsetY };
      const groundScreenY = GROUND_Y * scale + offsetY;

      let shakeX = 0;
      let shakeY = 0;
      if (!effectivePausedRef.current && state.trauma > 0.01 && shakeRef.current > 0) {
        const shakeMag = state.trauma * state.trauma * 11 * shakeRef.current;
        shakeX = (Math.random() - 0.5) * shakeMag * 2;
        shakeY = (Math.random() - 0.5) * shakeMag * 2;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const t = renderTime;
      const cbMode = colorblindRef.current;
      drawBiomeBackground(
        ctx,
        viewW,
        viewH,
        groundScreenY,
        chapter.biome,
        t,
        chapter.bgUrl
      );

      // Ambient living biome weather particles (deterministic, zero allocation)
      {
        const ambientAlphaScale = reduceFlashesRef.current ? 0.35 : 1;
        for (let i = 0; i < 18; i++) {
          const seed = (i * 137.508) % 1000;
          const basePx = ((seed * 3.17) % 1000) / 1000;
          const basePy = ((seed * 7.41) % 1000) / 1000;
          let px = basePx * viewW;
          let py = basePy * viewH;
          let r = 1.6 + (i % 3) * 0.7;
          let color = '#fde047';
          let alpha = 0.28 + 0.2 * Math.sin(t * 2.4 + i);

          if (chapter.biome === 'meadow') {
            px = ((basePx + Math.sin(t * 0.45 + i * 1.7) * 0.025 + 1) % 1) * viewW;
            py = ((basePy + Math.cos(t * 0.6 + i * 2.1) * 0.03 + 1) % 1) * (viewH * 0.86);
            color = i % 2 === 0 ? '#bef264' : '#fde047';
            alpha = (0.22 + 0.42 * (0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.3))) * ambientAlphaScale;
          } else if (chapter.biome === 'ruins') {
            px = ((basePx + t * (0.018 + (i % 4) * 0.005)) % 1) * viewW;
            py = ((basePy + Math.sin(t * 0.8 + i) * 0.018 + 1) % 1) * (viewH * 0.9);
            color = '#fbbf24';
            r = 1.3 + (i % 2) * 0.9;
            alpha = 0.24 * ambientAlphaScale;
          } else if (chapter.biome === 'citadel') {
            px = ((basePx + Math.sin(t * 0.35 + i) * 0.02 + 1) % 1) * viewW;
            py = ((basePy - t * (0.022 + (i % 3) * 0.006)) % 1 + 1) % 1 * viewH;
            color = i % 2 === 0 ? '#c084fc' : '#fcd34d';
            alpha = (0.2 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.2 + i))) * ambientAlphaScale;
          } else if (chapter.biome === 'igapo') {
            px = ((basePx + Math.sin(t * 0.5 + i * 1.4) * 0.03 + 1) % 1) * viewW;
            py = ((basePy - t * (0.016 + (i % 3) * 0.005)) % 1 + 1) % 1 * (viewH * 0.88);
            color = i % 3 === 0 ? '#2dd4bf' : i % 3 === 1 ? '#22d3ee' : '#bef264';
            r = 1.6 + (i % 3) * 0.8;
            alpha = (0.24 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.6 + i))) * ambientAlphaScale;
          } else {
            px = ((basePx + Math.sin(t * 1.1 + i * 0.9) * 0.018 + 1) % 1) * viewW;
            py = ((basePy - t * (0.048 + (i % 4) * 0.012)) % 1 + 1) % 1 * viewH;
            color = i % 3 === 0 ? '#fde047' : '#fb923c';
            r = 1.5 + (i % 3) * 0.6;
            alpha = (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(t * 4.2 + i))) * ambientAlphaScale;
          }

          ctx.globalAlpha = Math.max(0.05, Math.min(0.85, alpha));
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (state.ultimateFlashTimer > 0) {
        const flashScale = reduceFlashesRef.current ? 0.14 : 0.45;
        ctx.fillStyle = `rgba(245, 158, 11, ${state.ultimateFlashTimer * flashScale})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      ctx.save();
      ctx.translate(offsetX + shakeX, offsetY + shakeY);
      ctx.scale(scale, scale);

      // 6-Tile Carved Marajoara Tactical Lane Markers
      {
        const heroDefLane = HEROES[state.heroStats.heroId];
        const laneRange = Math.max(1, state.heroStats.attackRangeTiles ?? heroDefLane.baseRangeTiles);
        const laneMove = Math.max(1, state.heroStats.moveTiles ?? heroDefLane.baseMoveTiles);
        const occupiedEnemyTiles = new Set<number>();
        let nearestEnemyTile = TILE_COUNT;
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          const et = e.tile ?? xToTile(e.x);
          occupiedEnemyTiles.add(et);
          if (et < nearestEnemyTile) nearestEnemyTile = et;
        }
        const needAdvance =
          state.enemies.length > 0 && nearestEnemyTile - state.heroTile > laneRange;
        const advanceDestTile = needAdvance
          ? Math.min(Math.max(state.heroTile, nearestEnemyTile - 1), state.heroTile + laneMove)
          : -1;

        for (let tileIdx = 0; tileIdx < TILE_COUNT; tileIdx++) {
          const tx = tileToX(tileIdx);
          const isHeroHere = tileIdx === state.heroTile;
          const isEnemyHere = occupiedEnemyTiles.has(tileIdx);
          const isInReach =
            tileIdx > state.heroTile && tileIdx <= state.heroTile + laneRange;
          const isAdvanceDest = tileIdx === advanceDestTile;

          ctx.fillStyle = isHeroHere
            ? 'rgba(245, 158, 11, 0.16)'
            : isEnemyHere
              ? 'rgba(220, 38, 38, 0.14)'
              : isInReach
                ? 'rgba(45, 212, 191, 0.08)'
                : 'rgba(11, 14, 20, 0.28)';
          ctx.beginPath();
          ctx.ellipse(tx, GROUND_Y + 4, 42, 9.5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = isHeroHere
            ? 'rgba(245, 158, 11, 0.85)'
            : isEnemyHere
              ? 'rgba(248, 113, 113, 0.58)'
              : isAdvanceDest
                ? `rgba(251, 191, 36, ${0.55 + 0.35 * Math.sin(t * 7)})`
                : isInReach
                  ? 'rgba(45, 212, 191, 0.32)'
                  : 'rgba(180, 134, 68, 0.28)';
          ctx.lineWidth = isHeroHere || isAdvanceDest ? 2 : 1.2;
          const useDash = !isHeroHere && !isEnemyHere && isInReach && !isAdvanceDest;
          if (useDash) {
            ctx.setLineDash([4, 4]);
          }
          ctx.beginPath();
          ctx.ellipse(tx, GROUND_Y + 4, 42, 9.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (useDash) {
            ctx.setLineDash([]);
          }

          if (isAdvanceDest) {
            const shift = Math.sin(t * 8) * 2.5;
            ctx.font = '900 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fde047';
            ctx.fillText(laneMove > 1 ? '»»' : '»', tx + shift, GROUND_Y + 4);
          } else if (!isHeroHere && !isEnemyHere) {
            ctx.font = '700 8.5px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = isInReach ? 'rgba(94, 234, 212, 0.65)' : 'rgba(215, 198, 174, 0.45)';
            ctx.fillText(`${tileIdx + 1}`, tx, GROUND_Y + 4);
          }
        }
        ctx.textBaseline = 'alphabetic';
      }

      // Ground Hazards (fire ember pools, acid clouds, seismic quake fissures)
      for (const h of state.groundHazards) {
        const fade = Math.min(1, h.timer / Math.max(0.25, h.maxTimer * 0.25));
        ctx.save();
        ctx.globalAlpha = fade;
        if (h.kind === 'fire') {
          const rKey = Math.max(8, Math.round(h.radius));
          const cacheKey = `fire:${rKey}`;
          let grad = hazardGradCache.get(cacheKey);
          if (!grad) {
            grad = ctx.createRadialGradient(0, 0, 4, 0, 0, rKey);
            grad.addColorStop(0, 'rgba(251, 146, 60, 0.72)');
            grad.addColorStop(0.6, 'rgba(234, 88, 12, 0.35)');
            grad.addColorStop(1, 'rgba(234, 88, 12, 0)');
            hazardGradCache.set(cacheKey, grad);
          }
          ctx.translate(h.x, GROUND_Y + 2);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(0, 0, h.radius, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.translate(-h.x, -(GROUND_Y + 2));

          for (let e = 0; e < 3; e++) {
            const ex = h.x + Math.sin(t * 7 + h.id + e * 2.1) * (h.radius * 0.65);
            const ey = GROUND_Y - ((t * 28 + e * 9 + h.id) % 16);
            ctx.fillStyle = e % 2 === 0 ? '#fde047' : '#fb923c';
            ctx.fillRect(Math.round(ex), Math.round(ey), 3, 3);
          }
          drawVfxStripFrame(ctx, 'fireRing', t + h.id * 0.13, h.x, GROUND_Y + 6, h.radius * 1.9, 44, {
            additive: true,
            alpha: 0.72,
            anchorBottom: true,
          });
        } else if (h.kind === 'acid') {
          ctx.fillStyle = 'rgba(132, 204, 22, 0.34)';
          ctx.beginPath();
          ctx.ellipse(h.x, GROUND_Y + 2, h.radius, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(163, 230, 53, 0.8)';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          drawVfxStripFrame(ctx, 'cucaCloud', t + h.id * 0.17, h.x, GROUND_Y + 2, h.radius * 1.45, 58, {
            alpha: 0.76,
            anchorBottom: true,
          });
        } else if (h.kind === 'lavra_maldita') {
          const pulse = 0.75 + 0.25 * Math.sin(t * 9 + h.id);
          const rKey = Math.max(8, Math.round(h.radius));
          const cacheKey = `lavra:${rKey}`;
          let grad = hazardGradCache.get(cacheKey);
          if (!grad) {
            grad = ctx.createRadialGradient(0, 0, 4, 0, 0, rKey);
            grad.addColorStop(0, 'rgba(192, 132, 252, 0.58)');
            grad.addColorStop(0.55, 'rgba(136, 19, 55, 0.5)');
            grad.addColorStop(1, 'rgba(88, 28, 135, 0)');
            hazardGradCache.set(cacheKey, grad);
          }
          ctx.globalAlpha = fade * pulse;
          ctx.translate(h.x, GROUND_Y + 2);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(0, 0, h.radius, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.translate(-h.x, -(GROUND_Y + 2));
          ctx.globalAlpha = fade;

          ctx.strokeStyle = cbMode ? '#fde047' : 'rgba(192, 132, 252, 0.85)';
          ctx.lineWidth = cbMode ? 2.2 : 1.6;
          if (cbMode) ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.ellipse(h.x, GROUND_Y + 2, h.radius * 0.92, 11, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          for (let s = 0; s < 3; s++) {
            const sx = h.x + Math.sin(t * 5 + h.id + s * 2.2) * (h.radius * 0.65);
            const sy = GROUND_Y - ((t * 24 + s * 11 + h.id) % 18);
            ctx.fillStyle = s % 2 === 0 ? '#e879f9' : '#fb7185';
            ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
          }

          if (cbMode) {
            ctx.textAlign = 'center';
            ctx.font = '800 10px "JetBrains Mono", monospace';
            ctx.fillStyle = '#fde047';
            ctx.fillText('⚠', h.x, GROUND_Y - 12);
          }
        } else if (h.kind === 'brasa_boitata') {
          const pulse = 0.8 + 0.2 * Math.sin(t * 14 + h.id);
          const rKey = Math.max(8, Math.round(h.radius));
          const cacheKey = `brasa:${rKey}`;
          let grad = hazardGradCache.get(cacheKey);
          if (!grad) {
            grad = ctx.createRadialGradient(0, 0, 4, 0, 0, rKey);
            grad.addColorStop(0, 'rgba(253, 224, 71, 0.62)');
            grad.addColorStop(0.45, 'rgba(234, 88, 12, 0.56)');
            grad.addColorStop(1, 'rgba(185, 28, 28, 0)');
            hazardGradCache.set(cacheKey, grad);
          }
          ctx.globalAlpha = fade * pulse;
          ctx.translate(h.x, GROUND_Y + 2);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(0, 0, h.radius, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.translate(-h.x, -(GROUND_Y + 2));
          ctx.globalAlpha = fade;

          ctx.strokeStyle = cbMode ? '#ffffff' : 'rgba(249, 115, 22, 0.85)';
          ctx.lineWidth = cbMode ? 2.2 : 1.6;
          if (cbMode) ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.ellipse(h.x, GROUND_Y + 2, h.radius * 0.9, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          for (let f = 0; f < 4; f++) {
            const fx = h.x + Math.cos(t * 8 + h.id + f * 1.7) * (h.radius * 0.6);
            const fy = GROUND_Y - ((t * 36 + f * 8 + h.id) % 24);
            ctx.fillStyle = f % 2 === 0 ? '#fef08a' : '#ef4444';
            ctx.fillRect(Math.round(fx), Math.round(fy), 3, 4);
          }

          drawVfxStripFrame(ctx, 'fireBurst', t + h.id * 0.13, h.x, GROUND_Y + 6, h.radius * 1.4, 52, {
            additive: true,
            alpha: 0.78,
            anchorBottom: true,
          });
          if (cbMode) {
            ctx.textAlign = 'center';
            ctx.font = '800 10px "JetBrains Mono", monospace';
            ctx.fillStyle = '#ffffff';
            ctx.fillText('▲', h.x, GROUND_Y - 12);
          }
        } else {
          // Quake fissures
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(h.x - h.radius * 0.85, GROUND_Y + 3);
          ctx.lineTo(h.x - h.radius * 0.35, GROUND_Y - 4);
          ctx.lineTo(h.x + h.radius * 0.1, GROUND_Y + 5);
          ctx.lineTo(h.x + h.radius * 0.65, GROUND_Y - 3);
          ctx.lineTo(h.x + h.radius * 0.9, GROUND_Y + 4);
          ctx.stroke();

          ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
          ctx.beginPath();
          ctx.ellipse(h.x, GROUND_Y + 2, h.radius, 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      const heroLungeNorm =
        state.heroLungeTimer > 0 ? state.heroLungeTimer / 0.22 : 0;
      const isHeroMoving = state.heroMovingToTile || Math.abs(state.heroVx) > 10;

      for (const dying of state.dyingEnemies) {
        if (dying.x <= ARENA_WIDTH + 80) {
          drawDyingEnemy(ctx, dying);
        }
      }

      // Dodge Afterimages behind hero (silhueta ciano cacheada sem ctx.filter no loop)
      if (state.afterimages.length > 0) {
        const prevSmooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        for (const after of state.afterimages) {
          const lifeRatio = Math.max(0, 1 - after.life / Math.max(0.01, after.maxLife));
          const alpha = after.alpha * lifeRatio;
          if (alpha <= 0.02) continue;

          ctx.globalAlpha = alpha;
          const ghostImg =
            getCachedImage(getHeroSpriteUrl(after.heroId, 'dodge1')) ??
            getCachedImage(getHeroSpriteUrl(after.heroId, 'guard')) ??
            getCachedImage(getHeroSpriteUrl(after.heroId, 'idle'));
          const tinted = ghostImg ? getTintedAfterimage(ghostImg) : null;
          if (tinted) {
            const pxScale = 0.72;
            const dw = tinted.width * pxScale;
            const dh = tinted.height * pxScale;
            ctx.drawImage(
              tinted,
              Math.round(after.x - dw * 0.5),
              Math.round(after.y + 5 - dh),
              Math.round(dw),
              Math.round(dh)
            );
          } else {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(after.x - 16, after.y - 56, 32, 56);
          }
        }
        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = prevSmooth;
      }

      drawStylizedHero(
        ctx,
        state.heroStats.heroId,
        state.heroX,
        GROUND_Y,
        t,
        heroLungeNorm,
        state.heroHitFlashTimer,
        state.heroStats.shield > 0,
        1,
        state.heroSpecialTimer,
        state.heroStats.hp <= 0,
        isHeroMoving,
        state.heroDodgeTimer,
        cbMode,
        state.heroGuarding,
        state.heroGuardAnimTime,
        state.heroAttackAnimTimer,
        state.heroDeathAnimTime
      );

      if (state.heroStats.hp > 0 && (state.heroStats.activeFusions ?? []).some((id) => id.startsWith('supreme_'))) {
        ctx.save();
        const sigilPulse = 0.45 + 0.3 * Math.sin(t * 6);
        ctx.strokeStyle = `rgba(253, 224, 71, ${sigilPulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(state.heroX, GROUND_Y + 3, 46, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = `rgba(192, 132, 252, ${sigilPulse * 0.85})`;
        ctx.beginPath();
        ctx.ellipse(state.heroX, GROUND_Y + 3, 52, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Unified legible shield / guard ring + pedestal emblem + grounded HP/Shield plate
      const showHeroShieldRing =
        state.heroStats.hp > 0 && (state.heroGuarding || state.heroStats.shield > 0);
      if (showHeroShieldRing) {
        const isGuard = state.heroGuarding;
        const gPulse = 0.72 + 0.18 * Math.sin(t * (isGuard ? 7 : 3.5));
        ctx.save();
        let domeGrad = isGuard ? shieldDomeGuardGrad : shieldDomePassiveGrad;
        if (!domeGrad) {
          domeGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, 48);
          domeGrad.addColorStop(0, isGuard ? 'rgba(13, 148, 136, 0.06)' : 'rgba(245, 158, 11, 0.03)');
          domeGrad.addColorStop(1, isGuard ? 'rgba(20, 184, 166, 0.28)' : 'rgba(251, 191, 36, 0.18)');
          if (isGuard) {
            shieldDomeGuardGrad = domeGrad;
          } else {
            shieldDomePassiveGrad = domeGrad;
          }
        }
        ctx.globalAlpha = gPulse;
        ctx.translate(state.heroX, GROUND_Y - 36);
        ctx.fillStyle = domeGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(-state.heroX, -(GROUND_Y - 36));
        ctx.globalAlpha = 1;

        // Crisp outer shield ring (azul-petróleo when actively guarding)
        ctx.strokeStyle = isGuard
          ? `rgba(45, 212, 191, ${gPulse})`
          : `rgba(251, 191, 36, ${0.72 * gPulse})`;
        ctx.lineWidth = isGuard ? 2.8 : 2.1;
        if (cbMode) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(state.heroX, GROUND_Y - 36, 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Counter-rotating inner segmented arc for crisp readability over dark/bright biomes
        ctx.strokeStyle = isGuard
          ? `rgba(94, 234, 212, ${0.72 * gPulse})`
          : `rgba(245, 158, 11, ${0.42 * gPulse})`;
        ctx.lineWidth = 1.5;
        const rot = -t * 1.1;
        for (let seg = 0; seg < 3; seg++) {
          const a0 = rot + seg * ((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.arc(state.heroX, GROUND_Y - 36, 41, a0, a0 + 1.1);
          ctx.stroke();
        }

        // Front pedestal circular shield emblem
        const emY = GROUND_Y + 6;
        ctx.fillStyle = isGuard ? '#042f2e' : '#1b1409';
        ctx.beginPath();
        ctx.arc(state.heroX, emY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isGuard ? '#14b8a6' : '#f59e0b';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = isGuard ? '#5eead4' : '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(state.heroX - 4, emY - 3.2);
        ctx.lineTo(state.heroX, emY - 4.4);
        ctx.lineTo(state.heroX + 4, emY - 3.2);
        ctx.lineTo(state.heroX + 3.6, emY + 1);
        ctx.quadraticCurveTo(state.heroX, emY + 4.8, state.heroX, emY + 4.8);
        ctx.quadraticCurveTo(state.heroX - 3.6, emY + 1, state.heroX - 4, emY - 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (state.heroStats.ultimateCharge >= 100 && state.heroStats.hp > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(245, 158, 11, ${0.58 + 0.3 * Math.sin(t * 7)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(state.heroX, GROUND_Y + 3, 46, 11, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = '800 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#0b0e14';
        ctx.fillText('★ SUPREMO 100%', state.heroX + 1, GROUND_Y - 105);
        ctx.fillStyle = '#fde047';
        ctx.fillText('★ SUPREMO 100%', state.heroX, GROUND_Y - 106);
        ctx.restore();
      }

      // Anchored Pedestal Guard Badge + Hero HP/Shield Plate
      if (state.heroStats.hp > 0) {
        ctx.save();
        if (state.heroGuarding) {
          const gpW = 136;
          const gpH = 17;
          const gpX = Math.round(state.heroX - gpW / 2);
          const gpY = GROUND_Y + 15;
          ctx.fillStyle = 'rgba(4, 47, 46, 0.95)';
          ctx.beginPath();
          ctx.roundRect(gpX, gpY, gpW, gpH, 3);
          ctx.fill();
          ctx.strokeStyle = '#14b8a6';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '800 9.5px "JetBrains Mono", monospace';
          ctx.fillStyle = '#ccfbf1';
          ctx.fillText('DEFESA ATIVA (-55%)', state.heroX, gpY + gpH / 2 + 0.4);
        }

        const hBarW = 112;
        const hBarH = 12;
        const hBarX = Math.round(state.heroX - hBarW / 2);
        const hBarY = state.heroGuarding ? GROUND_Y + 35 : GROUND_Y + 18;
        const hpRatio = Math.max(0, Math.min(1, state.heroStats.hp / Math.max(1, state.heroStats.maxHp)));

        ctx.fillStyle = '#0b0e14';
        ctx.fillRect(hBarX - 1.5, hBarY - 1.5, hBarW + 3, hBarH + 3);
        ctx.strokeStyle = '#5c4328';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(hBarX - 1.5, hBarY - 1.5, hBarW + 3, hBarH + 3);

        ctx.fillStyle = hpRatio < 0.35 ? '#ef4444' : '#10b981';
        ctx.fillRect(hBarX, hBarY, Math.max(2, hBarW * hpRatio), hBarH);

        const hpLabel = `HP ${Math.ceil(state.heroStats.hp)}/${state.heroStats.maxHp}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#0b0e14';
        ctx.fillText(hpLabel, state.heroX + 0.8, hBarY + hBarH / 2 + 0.8);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(hpLabel, state.heroX, hBarY + hBarH / 2 + 0.2);

        if (state.heroStats.shield > 0) {
          const sBarY = hBarY + 14;
          const sBarH = 10;
          const shMax = Math.max(state.heroStats.waveShield, state.heroStats.shield, 1);
          const shRatio = Math.max(0, Math.min(1, state.heroStats.shield / shMax));
          const shFillW = Math.max(2, hBarW * shRatio);

          ctx.fillStyle = '#0b0e14';
          ctx.fillRect(hBarX - 1.5, sBarY - 1.5, hBarW + 3, sBarH + 3);
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1.1;
          ctx.strokeRect(hBarX - 1.5, sBarY - 1.5, hBarW + 3, sBarH + 3);

          ctx.fillStyle = cbMode ? '#e0f2fe' : '#38bdf8';
          ctx.fillRect(hBarX, sBarY, shFillW, sBarH);
          if (cbMode && shFillW >= 6) {
            ctx.strokeStyle = '#0b0e14';
            ctx.lineWidth = 1;
            for (let hx = hBarX + 3; hx < hBarX + shFillW - 1; hx += 5) {
              ctx.beginPath();
              ctx.moveTo(hx, sBarY);
              ctx.lineTo(hx - 3, sBarY + sBarH);
              ctx.stroke();
            }
          }

          const shLabel = `ESCUDO: ${Math.ceil(state.heroStats.shield)}`;
          ctx.font = '800 8px "JetBrains Mono", monospace';
          ctx.fillStyle = '#0b0e14';
          ctx.fillText(shLabel, state.heroX + 0.7, sBarY + sBarH / 2 + 0.7);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(shLabel, state.heroX, sBarY + sBarH / 2 + 0.2);
        }
        ctx.restore();
      }

      // Aviso sobre o Guardião no modo manual: "SEU TURNO" quando ele espera comando,
      // ou a ação agendada enquanto os inimigos agem.
      const manualReady =
        !autoTurnRef.current && state.turnPhase === 'hero_ready' && state.heroStats.hp > 0;
      const queuedNow = autoTurnRef.current ? null : queuedActionRef.current;
      if ((manualReady || queuedNow) && state.outcome === 'ongoing') {
        const tagLabel = manualReady
          ? '▼ SEU TURNO'
          : `AGENDADO: ${TURN_ACTION_LABEL[queuedNow!].toUpperCase()} ▸`;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 10px "JetBrains Mono", monospace';
        const tagW = Math.ceil(ctx.measureText(tagLabel).width) + 16;
        const tagH = 16;
        const tagX = Math.round(
          Math.max(4, Math.min(ARENA_WIDTH - tagW - 4, state.heroX - tagW / 2))
        );
        const tagY = Math.round(
          GROUND_Y - 86 + (reduceFlashesRef.current ? 0 : Math.sin(t * 5) * 2)
        );
        ctx.fillStyle = 'rgba(11, 14, 20, 0.94)';
        ctx.fillRect(tagX, tagY, tagW, tagH);
        ctx.strokeStyle = manualReady
          ? `rgba(245, 158, 11, ${reduceFlashesRef.current ? 0.9 : 0.55 + 0.45 * Math.sin(t * 6)})`
          : 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(tagX, tagY, tagW, tagH);
        ctx.fillStyle = manualReady ? '#fef08a' : '#bae6fd';
        ctx.fillText(tagLabel, tagX + tagW / 2, tagY + tagH / 2 + 0.5);
        ctx.restore();
      }

      // Nota tática do alvo focado: ABATE (um ATACAR derruba), AVANÇAR (fora de alcance)
      // ou BLOQUEADO (outro inimigo impede o avanço)
      let focusedNote: TargetNote = null;
      if (manualReady) {
        const strikeEstimate = estimateHeroStrike(state);
        focusedNote = strikeEstimate.blocked
          ? 'blocked'
          : strikeEstimate.needsAdvance
            ? 'advance'
            : strikeEstimate.lethal
              ? 'lethal'
              : null;
      }

      // Filter & sort living enemies once per frame for HP bar offsets and Intent Plates
      const livingEnemiesSorted = state.enemies
        .filter((e) => e.hp > 0)
        .sort((a, b) => a.x - b.x || a.id - b.id);

      // Precompute vertical anti-overlap offsets for bottom HP bars on crowded tiles
      const hpBarOffsets = new Map<number, number>();
      {
        const placedBars: Array<{ x: number; y: number }> = [];
        for (const e of livingEnemiesSorted) {
          if (e.x > ARENA_WIDTH + 80) continue;
          const baseY = GROUND_Y + 13;
          let chosenOffset = 0;
          for (let tier = 0; tier < 3; tier++) {
            const candidateOffset = tier * 24;
            const candidateY = baseY + candidateOffset;
            const overlaps = placedBars.some(
              (p) => Math.abs(e.x - p.x) < 84 && Math.abs(candidateY - p.y) < 22
            );
            if (!overlaps) {
              chosenOffset = candidateOffset;
              break;
            }
            chosenOffset = candidateOffset;
          }
          placedBars.push({ x: e.x, y: baseY + chosenOffset });
          hpBarOffsets.set(e.id, chosenOffset);
        }
      }

      for (const enemy of state.enemies) {
        if (enemy.x <= ARENA_WIDTH + 80) {
          // Active Enemy Turn Spotlight
          if (enemy.id === state.activeEnemyId && state.outcome === 'ongoing') {
            const spPulse = 0.55 + 0.35 * Math.sin(t * 14);
            ctx.fillStyle = `rgba(244, 63, 94, ${0.22 * spPulse})`;
            ctx.beginPath();
            ctx.ellipse(enemy.x, GROUND_Y + 3, enemy.radius + 14, 11, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(251, 113, 133, ${spPulse})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            drawVfxStripFrame(
              ctx,
              'targetReticle',
              t,
              enemy.x,
              enemy.y - (enemy.isBoss ? 14 : 6),
              enemy.isBoss ? 58 : 42,
              enemy.isBoss ? 58 : 42,
              { additive: true, alpha: 0.72 }
            );
          }

          // Clickable Target Reticle (focusedEnemyId)
          if (
            enemy.id === state.focusedEnemyId &&
            state.outcome === 'ongoing' &&
            enemy.hp > 0
          ) {
            const rPulse = 0.72 + 0.25 * Math.sin(t * 7.5);
            const rx = enemy.radius + 11;
            const ry = enemy.isBoss ? 13 : 9;
            ctx.strokeStyle = `rgba(251, 191, 36, ${rPulse})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(enemy.x, GROUND_Y + 2, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Corner brackets
            const bx = enemy.x - (enemy.radius + 10);
            const bx2 = enemy.x + (enemy.radius + 10);
            const by = enemy.y - (enemy.isBoss ? 48 : 30);
            const by2 = GROUND_Y + 2;
            const bl = 7;
            ctx.beginPath();
            ctx.moveTo(bx, by + bl); ctx.lineTo(bx, by); ctx.lineTo(bx + bl, by);
            ctx.moveTo(bx2 - bl, by); ctx.lineTo(bx2, by); ctx.lineTo(bx2, by + bl);
            ctx.moveTo(bx, by2 - bl); ctx.lineTo(bx, by2); ctx.lineTo(bx + bl, by2);
            ctx.moveTo(bx2 - bl, by2); ctx.lineTo(bx2, by2); ctx.lineTo(bx2, by2 - bl);
            ctx.stroke();
            drawVfxStripFrame(
              ctx,
              'targetReticle',
              t,
              enemy.x,
              enemy.y - (enemy.isBoss ? 14 : 6),
              enemy.isBoss ? 58 : 42,
              enemy.isBoss ? 58 : 42,
              { additive: true, alpha: 0.72 }
            );
          }

          drawStylizedEnemy(
            ctx,
            enemy,
            t,
            chapter.id,
            state.heroX + HERO_RADIUS,
            cbMode,
            hpBarOffsets.get(enemy.id) ?? 0
          );

          if (enemy.isGoldenSpirit) {
            ctx.strokeStyle = `rgba(253, 224, 71, ${0.55 + 0.35 * Math.sin(t * 14)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(enemy.x, GROUND_Y + 2, enemy.radius + 8, 8, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          if ((enemy.charmedTurns ?? 0) > 0 && enemy.hp > 0) {
            ctx.save();
            const charmPulse = 0.55 + 0.35 * Math.sin(t * 8 + enemy.id);
            ctx.strokeStyle = `rgba(244, 114, 182, ${charmPulse})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(enemy.x, GROUND_Y + 2, enemy.radius + 10, 9.5, 0, 0, Math.PI * 2);
            ctx.stroke();
            for (let orb = 0; orb < 3; orb++) {
              const ang = t * 3.4 + orb * ((Math.PI * 2) / 3) + enemy.id * 0.5;
              const ox = enemy.x + Math.cos(ang) * (enemy.radius + 9);
              const oy = enemy.y - 10 + Math.sin(ang) * 14;
              ctx.fillStyle = orb % 2 === 0 ? '#f472b6' : '#fbcfe8';
              ctx.beginPath();
              ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }
      }

      // Standardized Enemy Intent Plates with anti-overlap vertical staggering (focused target draws last)
      if (state.outcome === 'ongoing') {
        const placed: Array<{ x: number; y: number }> = [];
        const offsets = new Map<number, number>();
        for (const e of livingEnemiesSorted) {
          const baseBottom = e.y - (e.isBoss ? 68 : 48);
          let chosenOffset = 0;
          for (let tier = 0; tier < 4; tier++) {
            const candidateOffset = tier * 50;
            const candidateY = baseBottom - candidateOffset;
            const overlaps = placed.some(
              (p) => Math.abs(e.x - p.x) < 114 && Math.abs(candidateY - p.y) < 46
            );
            if (!overlaps) {
              chosenOffset = candidateOffset;
              break;
            }
            chosenOffset = candidateOffset;
          }
          placed.push({ x: e.x, y: baseBottom - chosenOffset });
          offsets.set(e.id, chosenOffset);
        }

        let focusedEnemyForPlate: Enemy | null = null;
        for (const enemy of livingEnemiesSorted) {
          if (enemy.id === state.focusedEnemyId) {
            focusedEnemyForPlate = enemy;
            continue;
          }
          drawEnemyIntentPlate(
            ctx,
            enemy,
            false,
            cbMode,
            t,
            null,
            offsets.get(enemy.id) ?? 0
          );
        }
        if (focusedEnemyForPlate) {
          drawEnemyIntentPlate(
            ctx,
            focusedEnemyForPlate,
            true,
            cbMode,
            t,
            focusedNote,
            offsets.get(focusedEnemyForPlate.id) ?? 0
          );
        }
      }

      // Unique Boss Telegraphs (slam, summon, rune_volley, cursed_pool, fire_pillars)
      for (const enemy of state.enemies) {
        if (!enemy.isBoss || enemy.hp <= 0 || enemy.specialTelegraph <= 0) continue;
        const isTurnHold = enemy.specialTelegraph > 50;
        const duration = Math.max(0.1, enemy.specialDuration || 1.05);
        const telegraphProgress = isTurnHold
          ? 0.55 + 0.25 * Math.sin(t * 8)
          : Math.max(0, Math.min(1, 1 - enemy.specialTelegraph / duration));
        const targetX = enemy.specialTargetX;
        const innerRadius = 0.25 + telegraphProgress * 0.75;

        ctx.save();
        if (enemy.specialKind === 'summon') {
          const ringX = Math.max(96, enemy.x - 54);
          ctx.fillStyle = `rgba(16, 185, 129, ${0.14 + telegraphProgress * 0.22})`;
          ctx.beginPath();
          ctx.ellipse(ringX, GROUND_Y + 2, 74, 13, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = cbMode ? '#fef08a' : `rgba(52, 211, 153, ${0.65 + 0.3 * Math.sin(t * 20)})`;
          ctx.lineWidth = 2.4;
          if (cbMode) ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.ellipse(ringX, GROUND_Y + 2, 74, 13, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.textAlign = 'center';
          ctx.font = '900 16px "JetBrains Mono", monospace';
          ctx.fillStyle = '#0b0e14';
          ctx.fillText('✦', ringX + 1, GROUND_Y - 18 + 1);
          ctx.fillStyle = '#6ee7b7';
          ctx.fillText('✦', ringX, GROUND_Y - 18);
        } else if (enemy.specialKind === 'rune_volley') {
          const beamY = enemy.y - 6;
          const startX = enemy.x - enemy.radius;
          const endX = Math.max(40, state.heroX - 30);
          ctx.strokeStyle = `rgba(192, 132, 252, ${0.35 + telegraphProgress * 0.5})`;
          ctx.lineWidth = 3 + telegraphProgress * 4;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.moveTo(startX, beamY);
          ctx.lineTo(endX, beamY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = cbMode ? '#fef08a' : '#fde047';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(startX, beamY);
          ctx.lineTo(endX, beamY);
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.font = '900 18px "JetBrains Mono", monospace';
          ctx.fillStyle = '#0b0e14';
          ctx.fillText('⚡', startX - 18 + 1, beamY - 14 + 1);
          ctx.fillStyle = '#e879f9';
          ctx.fillText('⚡', startX - 18, beamY - 14);
        } else if (enemy.specialKind === 'spectral_hunt') {
          const beamY = enemy.y - 16;
          const startX = enemy.x - enemy.radius * 0.6;
          const endX = Math.max(40, state.heroX - 24);
          ctx.strokeStyle = `rgba(34, 211, 238, ${0.42 + telegraphProgress * 0.48})`;
          ctx.lineWidth = 4 + telegraphProgress * 6;
          ctx.setLineDash([12, 6]);
          ctx.beginPath();
          ctx.moveTo(startX, beamY);
          ctx.lineTo(endX, beamY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = cbMode ? '#fef08a' : '#fecdd3';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(startX, beamY);
          ctx.lineTo(endX, beamY);
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.font = '900 18px "JetBrains Mono", monospace';
          ctx.fillStyle = '#0b0e14';
          ctx.fillText('◈', startX - 18 + 1, beamY - 14 + 1);
          ctx.fillStyle = '#22d3ee';
          ctx.fillText('◈', startX - 18, beamY - 14);
        } else if (enemy.specialKind === 'hydro_beam') {
          const beamY = enemy.y - 12;
          const startX = enemy.x - enemy.radius * 0.6;
          const endX = Math.max(40, state.heroX - 24);
          ctx.strokeStyle = `rgba(34, 211, 238, ${0.38 + telegraphProgress * 0.48})`;
          ctx.lineWidth = 6 + telegraphProgress * 8;
          ctx.setLineDash([12, 6]);
          ctx.beginPath();
          ctx.moveTo(startX, beamY);
          ctx.lineTo(endX, beamY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = cbMode ? '#fef08a' : '#ecfeff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(startX, beamY);
          ctx.lineTo(endX, beamY);
          ctx.stroke();

          for (let c = 0; c < 3; c++) {
            const frac = ((t * 1.4 + c / 3) % 1);
            const cx = startX + (endX - startX) * frac;
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(cx + 6, beamY - 7);
            ctx.lineTo(cx - 4, beamY);
            ctx.lineTo(cx + 6, beamY + 7);
            ctx.stroke();
          }

          ctx.textAlign = 'center';
          ctx.font = '900 18px "JetBrains Mono", monospace';
          ctx.fillStyle = '#0b0e14';
          ctx.fillText('≈', startX - 18 + 1, beamY - 14 + 1);
          ctx.fillStyle = '#22d3ee';
          ctx.fillText('≈', startX - 18, beamY - 14);
        } else if (enemy.specialKind === 'tidal_coil') {
          const coilPulse = 0.55 + 0.35 * Math.sin(t * 10);
          ctx.strokeStyle = cbMode ? '#fef08a' : `rgba(45, 212, 191, ${coilPulse})`;
          ctx.lineWidth = 3;
          ctx.save();
          ctx.translate(enemy.x, enemy.y - 8);
          ctx.rotate(t * 1.8);
          ctx.setLineDash([14, 8]);
          ctx.beginPath();
          ctx.ellipse(0, 0, enemy.radius + 20, enemy.radius * 0.68, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([7, 6]);
          ctx.beginPath();
          ctx.moveTo(enemy.x - enemy.radius, enemy.y - 10);
          ctx.lineTo(state.heroX, GROUND_Y - 28);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.textAlign = 'center';
          ctx.font = '900 17px "JetBrains Mono", monospace';
          ctx.fillStyle = '#0b0e14';
          ctx.fillText('◈', enemy.x + 1, enemy.y - enemy.radius - 24 + 1);
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('◈', enemy.x, enemy.y - enemy.radius - 24);
        } else if (enemy.specialKind === 'fire_pillars') {
          const pillarCount = getBossPillarCount(enemy.bossPhase);
          const pillars = getBossPillarPositions(targetX, pillarCount);
          for (let p = 0; p < pillars.length; p++) {
            const px = pillars[p];
            ctx.fillStyle = `rgba(249, 115, 22, ${0.15 + telegraphProgress * 0.25})`;
            ctx.beginPath();
            ctx.ellipse(px, GROUND_Y + 2, BOSS_PILLAR_RADIUS, 12, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = cbMode ? '#ffffff' : `rgba(251, 146, 60, ${0.65 + 0.3 * Math.sin(t * 24 + p)})`;
            ctx.lineWidth = 2.2;
            if (cbMode) ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.ellipse(px, GROUND_Y + 2, BOSS_PILLAR_RADIUS, 12, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(
              px,
              GROUND_Y + 2,
              BOSS_PILLAR_RADIUS * innerRadius,
              12 * innerRadius,
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.textAlign = 'center';
            ctx.font = '900 17px "JetBrains Mono", monospace';
            ctx.fillStyle = '#0b0e14';
            ctx.fillText('!', px + 1, GROUND_Y - 18 + 1);
            ctx.fillStyle = '#fde047';
            ctx.fillText('!', px, GROUND_Y - 18);
          }
        } else {
          const isCursed = enemy.specialKind === 'cursed_pool';
          ctx.fillStyle = isCursed
            ? `rgba(147, 51, 234, ${0.16 + telegraphProgress * 0.24})`
            : `rgba(220, 38, 38, ${0.14 + telegraphProgress * 0.22})`;
          ctx.beginPath();
          ctx.ellipse(targetX, GROUND_Y + 2, BOSS_SLAM_RADIUS, 15, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = cbMode
            ? '#fef08a'
            : isCursed
              ? `rgba(192, 132, 252, ${0.6 + 0.35 * Math.sin(t * 24)})`
              : `rgba(248, 113, 113, ${0.55 + 0.35 * Math.sin(t * 24)})`;
          ctx.lineWidth = 2.2 + telegraphProgress * 2.2;
          if (cbMode) ctx.setLineDash([7, 4]);
          ctx.beginPath();
          ctx.ellipse(targetX, GROUND_Y + 2, BOSS_SLAM_RADIUS, 15, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = cbMode ? '#ffffff' : isCursed ? '#f0abfc' : '#fde047';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(
            targetX,
            GROUND_Y + 2,
            BOSS_SLAM_RADIUS * innerRadius,
            15 * innerRadius,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.textAlign = 'center';
          ctx.font = '900 19px "JetBrains Mono", monospace';
          ctx.fillStyle = '#0b0e14';
          ctx.fillText(isCursed ? '☠' : '!', targetX + 1, GROUND_Y - 20 + 1);
          ctx.fillStyle = isCursed ? '#f0abfc' : '#fef08a';
          ctx.fillText(isCursed ? '☠' : '!', targetX, GROUND_Y - 20);
          if (chapter.id === 1 && !enemy.bossVariant) {
            drawVfxStripFrame(ctx, 'bossRoots', t, targetX, GROUND_Y + 8, 120, 74, {
              alpha: 0.72,
              anchorBottom: true,
            });
          }
        }
        ctx.restore();
      }

      // Ground Telegraph for Common/Elite Heavy Attacks
      if (state.outcome === 'ongoing') {
        for (const enemy of state.enemies) {
          if (enemy.isBoss || enemy.hp <= 0 || !enemy.heavyReady) continue;
          const pulse = 0.5 + 0.4 * Math.sin(t * 16 + enemy.id);
          ctx.save();
          ctx.fillStyle = `rgba(251, 113, 133, ${0.14 + pulse * 0.18})`;
          ctx.beginPath();
          ctx.ellipse(enemy.x, GROUND_Y + 2, enemy.radius + 14, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = cbMode ? '#fde047' : `rgba(251, 113, 133, ${0.65 + pulse * 0.3})`;
          ctx.lineWidth = cbMode ? 2.4 : 2;
          if (cbMode) ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.ellipse(enemy.x, GROUND_Y + 2, enemy.radius + 14, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          const chevX = enemy.x - enemy.radius - 12 - Math.sin(t * 10 + enemy.id) * 4;
          const chevY = enemy.y - 12;
          ctx.strokeStyle = cbMode ? '#fde047' : '#fda4af';
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(chevX + 6, chevY - 6);
          ctx.lineTo(chevX - 3, chevY);
          ctx.lineTo(chevX + 6, chevY + 6);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Expanding Impact Shockwaves
      for (const sw of state.shockwaves) {
        const alpha = Math.max(0, sw.timer / Math.max(0.01, sw.maxTimer));
        ctx.save();
        if (!reduceFlashesRef.current) ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * (reduceFlashesRef.current ? 0.55 : 0.9);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = Math.max(1.2, sw.lineWidth * alpha);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Pressurized Boss Beams (e.g. Boiúna Jato Abissal)
      for (const beam of state.bossBeams) {
        const alpha = Math.max(0, beam.timer / Math.max(0.01, beam.maxTimer));
        const bw = beam.width * (0.55 + 0.45 * alpha);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (!reduceFlashesRef.current) ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.strokeStyle = beam.color;
        ctx.lineWidth = bw;
        ctx.beginPath();
        const segs = 12;
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const bx = beam.fromX + (beam.toX - beam.fromX) * u;
          const by =
            beam.fromY +
            (beam.toY - beam.fromY) * u +
            Math.sin(u * Math.PI * 4 + t * 28) * 5;
          if (s === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.strokeStyle = beam.coreColor;
        ctx.lineWidth = Math.max(4, bw * 0.36);
        ctx.stroke();
        ctx.restore();
      }

      // Pajé Heal Beams (emerald wavy healing stream)
      for (const beam of state.healBeams) {
        const alpha = Math.max(0, beam.timer / Math.max(0.01, beam.maxTimer));
        ctx.save();
        ctx.globalAlpha = alpha;
        const segments = 10;
        const drawBeamPath = () => {
          ctx.beginPath();
          for (let s = 0; s <= segments; s++) {
            const u = s / segments;
            const bx = beam.fromX + (beam.toX - beam.fromX) * u;
            const waveOffset = Math.sin(u * Math.PI * 3 + t * 22) * (1 - Math.abs(u - 0.5) * 2) * 14;
            const by = beam.fromY + (beam.toY - beam.fromY) * u - waveOffset;
            if (s === 0) ctx.moveTo(bx, by);
            else ctx.lineTo(bx, by);
          }
        };

        ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.lineWidth = 6;
        drawBeamPath();
        ctx.stroke();

        ctx.strokeStyle = '#a7f3d0';
        ctx.lineWidth = 2.2;
        drawBeamPath();
        ctx.stroke();
        ctx.restore();
      }

      for (const arc of state.lightningArcs) {
        const arcProg = Math.max(0, Math.min(1, 1 - arc.timer / Math.max(0.01, arc.maxTimer)));
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 3;
        ctx.globalAlpha = arc.timer / arc.maxTimer;
        ctx.beginPath();
        arc.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        const lastPt = arc.points[arc.points.length - 1];
        if (lastPt) {
          drawVfxStripFrame(ctx, 'tupaThunder', arcProg, lastPt.x, GROUND_Y + 6, 84, 128, {
            useProgress: true,
            additive: true,
            alpha: 0.85,
            anchorBottom: true,
          });
        }
        ctx.globalAlpha = 1;
      }

      if (state.tidalWaveTimer > 0) {
        const waveP = 1 - state.tidalWaveTimer / 0.65;
        const waveX = state.heroX + waveP * (ARENA_WIDTH - state.heroX + 120);
        const drewWave = drawVfxStripFrame(
          ctx,
          'iaraWave',
          waveP,
          waveX - 20,
          GROUND_Y + 10,
          240,
          175,
          { useProgress: true, alpha: 0.9 * (1 - waveP * 0.3), anchorBottom: true }
        );
        if (!drewWave) {
          ctx.save();
          const waveGrad = ctx.createLinearGradient(waveX - 110, 0, waveX + 40, 0);
          waveGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
          waveGrad.addColorStop(0.65, `rgba(13, 148, 136, ${0.42 * (1 - waveP * 0.55)})`);
          waveGrad.addColorStop(0.9, `rgba(94, 234, 212, ${0.75 * (1 - waveP * 0.45)})`);
          waveGrad.addColorStop(1, 'rgba(240, 253, 250, 0)');
          ctx.fillStyle = waveGrad;
          ctx.fillRect(waveX - 110, 90, 150, GROUND_Y - 76);
          ctx.restore();
        }
      }

      // Animated Impact VFX Strips (Ultimates, Elemental Reactions, Shield Breaks, Crits & Boss Specials)
      for (const vfx of state.impactVfx) {
        const prog = Math.max(0, Math.min(1, 1 - vfx.timer / Math.max(0.01, vfx.maxTimer)));
        drawVfxStripFrame(ctx, vfx.stripKey, prog, vfx.x, vfx.y, vfx.width, vfx.height, {
          useProgress: true,
          additive: vfx.additive && !reduceFlashesRef.current,
          alpha: Math.min(1, (1 - prog * 0.25) * (reduceFlashesRef.current ? 0.78 : 0.95)),
          anchorBottom: vfx.anchorBottom,
          flipX: vfx.flipX,
        });
      }

      for (const proj of state.projectiles) {
        for (let k = 0; k < proj.trail.length; k++) {
          const tp = proj.trail[k];
          const frac = (k + 1) / proj.trail.length;
          ctx.globalAlpha = frac * 0.42;
          ctx.fillStyle = proj.behavior === 'alchemy_bomb' ? '#bef264' : proj.color;
          ctx.beginPath();
          const tr =
            proj.behavior === 'seismic_wave'
              ? proj.radius * 0.38 * frac
              : proj.behavior === 'alchemy_bomb'
                ? 4.2 * frac
                : proj.radius * 0.6 * frac;
          ctx.arc(tp.x, tp.y, Math.max(1.5, tr), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        let vfxImg = false;
        if (proj.behavior === 'seismic_wave') {
          const dw = proj.isSupreme ? 110 : 88;
          const dh = proj.isSupreme ? 90 : 72;
          vfxImg = drawVfxStripFrame(
            ctx,
            proj.isSupreme ? 'mapinguariFissure' : 'mapinguariSpikes',
            renderTime + proj.id * 0.13,
            proj.x,
            GROUND_Y + 6,
            dw,
            dh,
            { anchorBottom: true, flipX: proj.vx < 0 }
          );
          if (vfxImg && proj.isCrit) {
            drawVfxStripFrame(ctx, 'critSpark', renderTime + proj.id * 0.1, proj.x, GROUND_Y - 22, 46, 46, {
              additive: true,
              alpha: 0.72,
            });
          }
        } else if (proj.behavior === 'ember_arrow') {
          const dw = proj.isSupreme ? 76 : 62;
          const dh = proj.isSupreme ? 40 : 32;
          vfxImg = drawVfxStripFrame(
            ctx,
            'curupiraArrow',
            renderTime,
            proj.x,
            proj.y,
            dw,
            dh,
            { rotation: Math.atan2(proj.vy, proj.vx), additive: Boolean(proj.solarBurst || proj.isSupreme) }
          );
          if (vfxImg && (proj.solarBurst || proj.isSupreme || proj.isCrit)) {
            drawVfxStripFrame(ctx, 'fireBurst', renderTime + proj.id * 0.2, proj.x, proj.y, 44, 44, {
              additive: true,
              alpha: 0.55,
            });
          }
        } else if (proj.behavior === 'alchemy_bomb') {
          const ds = proj.isSupreme ? 62 : 48;
          vfxImg = drawVfxStripFrame(
            ctx,
            proj.isSupreme ? 'cucaSplash' : 'cucaOrb',
            renderTime + proj.id * 0.15,
            proj.x,
            proj.y,
            ds,
            ds,
            { rotation: renderTime * 5 + proj.id }
          );
        } else if (proj.behavior === 'boomerang') {
          const ds = proj.isSupreme ? 70 : 54;
          vfxImg = drawVfxStripFrame(
            ctx,
            'tupaOrb',
            renderTime + proj.id * 0.1,
            proj.x,
            proj.y,
            ds,
            ds,
            { rotation: Math.atan2(proj.vy, proj.vx), additive: true }
          );
          if (vfxImg && (proj.isSupreme || proj.isCrit)) {
            drawVfxStripFrame(ctx, 'tupaRing', renderTime + proj.id * 0.11, proj.x, proj.y, 58, 52, {
              additive: true,
              alpha: 0.65,
            });
          }
        } else if (proj.behavior === 'homing_scythe') {
          const dw = proj.isSupreme ? 82 : 66;
          const dh = proj.isSupreme ? 74 : 58;
          vfxImg = drawVfxStripFrame(
            ctx,
            'iaraSlash',
            renderTime + proj.id * 0.12,
            proj.x,
            proj.y,
            dw,
            dh,
            {
              rotation: Math.atan2(proj.vy, proj.vx),
              additive: Boolean(proj.isSupreme || proj.isCrit),
            }
          );
          if (vfxImg && proj.isCrit) {
            drawVfxStripFrame(ctx, 'critSpark', renderTime + proj.id * 0.08, proj.x, proj.y, 44, 44, {
              additive: true,
              alpha: 0.65,
            });
          }
        } else if (proj.behavior === 'whirlwind_bolt') {
          const size = proj.isSupreme ? 58 : 46;
          vfxImg = drawVfxStripFrame(
            ctx,
            'saciWhirlwind',
            renderTime + proj.id * 0.09,
            proj.x,
            proj.y,
            size,
            size,
            { additive: true }
          );
          if (!vfxImg) {
            ctx.save();
            ctx.translate(proj.x, proj.y);
            ctx.rotate(renderTime * 16 + proj.id);
            const r = proj.isSupreme ? 18 : 13;
            ctx.strokeStyle = proj.isSupreme ? '#facc15' : '#22d3ee';
            ctx.lineWidth = 2.8;
            for (let ring = 0; ring < 2; ring++) {
              ctx.beginPath();
              ctx.arc(0, 0, r - ring * 5, ring * Math.PI, ring * Math.PI + Math.PI * 1.4);
              ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(0, 0, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            vfxImg = true;
          }
        } else if (proj.behavior === 'lunar_claw') {
          const size = proj.isSupreme ? 62 : 50;
          const dirSign = proj.vx >= 0 ? 1 : -1;
          vfxImg = drawVfxStripFrame(
            ctx,
            'lobisomemClaw',
            renderTime + proj.id * 0.07,
            proj.x,
            proj.y,
            size,
            size,
            { flipX: dirSign < 0, additive: true }
          );
          if (!vfxImg) {
            ctx.save();
            ctx.translate(proj.x, proj.y);
            ctx.scale(dirSign, 1);
            ctx.strokeStyle = proj.isSupreme ? '#f43f5e' : '#fb7185';
            ctx.lineWidth = 3.2;
            const cr = proj.isSupreme ? 20 : 15;
            for (let c = 0; c < 3; c++) {
              ctx.beginPath();
              ctx.arc(-6 + c * 6, 0, cr - c * 2, -Math.PI * 0.42, Math.PI * 0.42);
              ctx.stroke();
            }
            ctx.restore();
            vfxImg = true;
          }
        } else if (proj.behavior === 'flame_charge') {
          const size = proj.isSupreme ? 66 : 52;
          vfxImg = drawVfxStripFrame(
            ctx,
            'mulaFlame',
            renderTime + proj.id * 0.08,
            proj.x,
            proj.y,
            size,
            size,
            { flipX: proj.vx < 0, additive: true }
          );
        } else if (proj.behavior === 'charm_wave') {
          const size = proj.isSupreme ? 62 : 50;
          vfxImg = drawVfxStripFrame(
            ctx,
            'botoCharm',
            renderTime + proj.id * 0.08,
            proj.x,
            proj.y,
            size,
            size,
            { flipX: proj.vx < 0, additive: Boolean(proj.isSupreme || proj.isCrit) }
          );
        } else if (proj.behavior === 'thorn_whip') {
          const size = proj.isSupreme ? 66 : 54;
          vfxImg = drawVfxStripFrame(
            ctx,
            'vitoriaThorns',
            renderTime + proj.id * 0.08,
            proj.x,
            proj.y,
            size,
            size,
            { flipX: proj.vx < 0, additive: Boolean(proj.isSupreme) }
          );
        }
        if (vfxImg) {
          // Animated strip frame drawn above; skip legacy vector fallback.
        } else if (
          proj.behavior === 'whirlwind_bolt' ||
          proj.behavior === 'lunar_claw'
        ) {
          // Custom vector vortex/claw already rendered above.
        } else if (proj.behavior === 'seismic_wave') {
          const dirSign = proj.vx >= 0 ? 1 : -1;
          const h = proj.isSupreme ? 46 : 34;
          const w = proj.isSupreme ? 30 : 22;
          ctx.save();
          ctx.translate(proj.x, GROUND_Y + 2);
          ctx.scale(dirSign, 1);
          // Ground fissure glow
          ctx.fillStyle = proj.isCorrupted
            ? 'rgba(192, 132, 252, 0.35)'
            : 'rgba(245, 158, 11, 0.35)';
          ctx.beginPath();
          ctx.ellipse(0, 0, w * 1.15, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          // Jagged terracotta/gold earth crest
          ctx.fillStyle = proj.isCorrupted ? '#3b0764' : '#78350f';
          ctx.strokeStyle = proj.isCorrupted ? '#d8b4fe' : proj.isSupreme ? '#fef08a' : '#f59e0b';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-w, 0);
          ctx.lineTo(-w * 0.35, -h * 0.55);
          ctx.lineTo(-w * 0.1, -h * 0.35);
          ctx.lineTo(w * 0.25, -h);
          ctx.lineTo(w * 0.55, -h * 0.45);
          ctx.lineTo(w, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Glowing inner crack
          ctx.strokeStyle = proj.isCorrupted ? '#f0abfc' : '#fde047';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-4, -2);
          ctx.lineTo(3, -h * 0.5);
          ctx.lineTo(w * 0.25, -h + 4);
          ctx.stroke();
          ctx.restore();
        } else if (proj.behavior === 'ember_arrow' || proj.style === 'arrow') {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          ctx.rotate(Math.atan2(proj.vy, proj.vx));
          if (proj.solarBurst || proj.isSupreme) {
            ctx.fillStyle = 'rgba(251, 146, 60, 0.32)';
            ctx.beginPath();
            ctx.arc(4, 0, 12, 0, Math.PI * 2);
            ctx.fill();
          }
          // Feathered fletching
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.moveTo(-14, -5);
          ctx.lineTo(-7, 0);
          ctx.lineTo(-14, 5);
          ctx.lineTo(-10, 0);
          ctx.closePath();
          ctx.fill();
          // Glowing shaft
          ctx.fillStyle = proj.leaveFireTrail ? '#fef08a' : '#fef3c7';
          ctx.fillRect(-12, -1.8, 22, 3.6);
          // Flame tip
          ctx.fillStyle = proj.color;
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(5, -5.5);
          ctx.lineTo(7, 0);
          ctx.lineTo(5, 5.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (proj.behavior === 'alchemy_bomb') {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          ctx.rotate(renderTime * 10 + proj.id);
          // Outer aura
          ctx.fillStyle = 'rgba(163, 230, 53, 0.24)';
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius + 4, 0, Math.PI * 2);
          ctx.fill();
          // Glass flask body
          ctx.fillStyle = '#365314';
          ctx.strokeStyle = '#bef264';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 1.5, proj.radius * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Acid fill highlight
          ctx.fillStyle = '#a3e635';
          ctx.beginPath();
          ctx.arc(0, 3, proj.radius * 0.56, 0, Math.PI);
          ctx.fill();
          // Flask neck + cork
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(-3.2, -proj.radius - 1.5, 6.4, 5);
          ctx.fillStyle = '#ecfccb';
          ctx.beginPath();
          ctx.arc(-2.5, -1, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (proj.behavior === 'boomerang') {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          ctx.rotate(renderTime * 24);
          // Electric ring
          ctx.strokeStyle = proj.isSupreme ? 'rgba(103, 232, 249, 0.78)' : 'rgba(34, 211, 238, 0.45)';
          ctx.lineWidth = proj.isSupreme ? 2.5 : 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, proj.isSupreme ? 16 : 13, 0, Math.PI * 2);
          ctx.stroke();
          // Wooden/obsidian handle
          ctx.fillStyle = '#78350f';
          ctx.fillRect(-3, -11, 6, 22);
          // Twin crescent axe blades
          ctx.fillStyle = '#0e7490';
          ctx.strokeStyle = proj.isSupreme ? '#ecfeff' : proj.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(2, -9);
          ctx.quadraticCurveTo(15, 0, 2, 9);
          ctx.lineTo(2, -9);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-2, -9);
          ctx.quadraticCurveTo(-15, 0, -2, 9);
          ctx.lineTo(-2, -9);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (proj.behavior === 'homing_scythe') {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          ctx.rotate(Math.atan2(proj.vy, proj.vx));
          if (proj.isSupreme) {
            ctx.fillStyle = 'rgba(99, 102, 241, 0.34)';
            ctx.beginPath();
            ctx.arc(0, 0, 15, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = proj.isSupreme ? '#99f6e4' : '#2dd4bf';
          ctx.strokeStyle = proj.isSupreme ? '#818cf8' : '#0f766e';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, proj.isSupreme ? 13 : 11, -1.35, 1.35);
          ctx.arc(-4, 0, proj.isSupreme ? 9 : 7.5, 1.25, -1.25, true);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (proj.style === 'blade' || proj.style === 'axe' || proj.style === 'scythe') {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          ctx.rotate(renderTime * 22);
          ctx.beginPath();
          ctx.arc(0, 0, proj.style === 'scythe' ? 12 : 10, -0.9, 0.9);
          ctx.lineWidth = 4;
          ctx.strokeStyle = proj.color;
          ctx.stroke();
          ctx.restore();
        } else if (!proj.fromHero && proj.enemyVfx) {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          const dir = proj.vx >= 0 ? 1 : -1;
          ctx.scale(dir, 1);
          if (proj.enemyVfx === 'harpoon') {
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.moveTo(14, 0);
            ctx.lineTo(2, -5.5);
            ctx.lineTo(4, 0);
            ctx.lineTo(2, 5.5);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0284c7';
            ctx.fillRect(-13, -2, 16, 4);
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(-4, 0, 8, -0.9, 0.9);
            ctx.stroke();
          } else if (proj.enemyVfx === 'fireball') {
            const drewFire = drawVfxStripFrame(ctx, 'fireBurst', renderTime + proj.id * 0.14, 0, 0, 42, 42, {
              additive: true,
              alpha: 0.9,
            });
            if (!drewFire) {
              ctx.fillStyle = '#f97316';
              ctx.beginPath();
              ctx.arc(0, 0, 10, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (proj.enemyVfx === 'shadow_claw') {
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 3;
            for (const oy of [-7, 0, 7]) {
              ctx.beginPath();
              ctx.arc(-2, oy, 10, -0.75, 0.75);
              ctx.stroke();
            }
            ctx.strokeStyle = '#f5d0fe';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(-1, 0, 10, -0.65, 0.65);
            ctx.stroke();
          } else if (proj.enemyVfx === 'cursed_stone') {
            ctx.rotate(renderTime * 16 + proj.id);
            ctx.fillStyle = '#475569';
            ctx.strokeStyle = '#fcd34d';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(8, 0);
            ctx.lineTo(3, -7);
            ctx.lineTo(-6, -5);
            ctx.lineTo(-8, 3);
            ctx.lineTo(-1, 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (proj.enemyVfx === 'coin_gust') {
            for (let c = 0; c < 3; c++) {
              const ang = renderTime * 14 + c * 2.1;
              ctx.fillStyle = c === 0 ? '#fef08a' : '#f59e0b';
              ctx.beginPath();
              ctx.ellipse(Math.cos(ang) * 7, Math.sin(ang) * 7, 4.2, 3, ang, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (proj.enemyVfx === 'vine_whip') {
            ctx.strokeStyle = '#16a34a';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(-12, 4);
            ctx.quadraticCurveTo(0, -8, 12, 0);
            ctx.stroke();
            ctx.strokeStyle = '#86efac';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          } else if (proj.enemyVfx === 'hydro_jet') {
            ctx.fillStyle = '#06b6d4';
            ctx.beginPath();
            ctx.moveTo(15, 0);
            ctx.quadraticCurveTo(0, -7, -14, 0);
            ctx.quadraticCurveTo(0, 7, 15, 0);
            ctx.fill();
            ctx.fillStyle = '#ecfeff';
            ctx.beginPath();
            ctx.ellipse(4, 0, 6, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (proj.enemyVfx === 'spectral_feather') {
            ctx.fillStyle = '#a855f7';
            ctx.beginPath();
            ctx.moveTo(13, 0);
            ctx.quadraticCurveTo(0, -6, -12, 0);
            ctx.quadraticCurveTo(0, 6, 13, 0);
            ctx.fill();
            ctx.fillStyle = '#f3e8ff';
            ctx.fillRect(-10, -1, 18, 2);
          } else {
            // rune_bolt
            ctx.rotate(renderTime * 8 + proj.id);
            ctx.fillStyle = proj.color;
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(0, -7);
            ctx.lineTo(-9, 0);
            ctx.lineTo(0, 7);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath();
            ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else {
          ctx.fillStyle = proj.color;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, proj.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        if (!vfxImg && (proj.isSupreme || proj.isCorrupted || (proj.fromHero && proj.isCrit))) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = proj.isCorrupted
            ? 'rgba(192, 132, 252, 0.24)'
            : proj.isSupreme
              ? 'rgba(253, 224, 71, 0.24)'
              : 'rgba(251, 146, 60, 0.16)';
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, proj.radius * (proj.isSupreme ? 1.9 : 1.5), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      for (const fb of state.flyingBalls) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
        ctx.beginPath();
        ctx.arc(fb.x, fb.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(fb.x, fb.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of state.particles) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.textAlign = 'center';
      for (const ft of state.floatingTexts) {
        ctx.globalAlpha = 1 - ft.life / ft.maxLife;
        const critPop = ft.scale > 1.15 && ft.life < 0.12 ? 1 + (1 - ft.life / 0.12) * 0.6 : 1;
        ctx.font = `800 ${Math.round(14 * ft.scale * critPop)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#0b0e14';
        ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      // Subtle ambient overlay for active Wave Anomaly
      if (state.anomaly?.id === 'ember_rain' && state.outcome === 'ongoing') {
        ctx.save();
        for (let m = 0; m < 18; m++) {
          const ex = (m * 53 + t * (48 + (m % 3) * 14)) % (ARENA_WIDTH + 20) - 10;
          const ey = (m * 37 + t * (72 + (m % 4) * 18)) % (GROUND_Y + 12);
          ctx.fillStyle = m % 2 === 0 ? 'rgba(251, 146, 60, 0.55)' : 'rgba(253, 224, 71, 0.48)';
          ctx.fillRect(Math.round(ex), Math.round(ey), 3, 3);
        }
        ctx.restore();
      } else if (state.anomaly?.id === 'gold_fog' && state.outcome === 'ongoing') {
        if (!goldFogGrad) {
          goldFogGrad = ctx.createLinearGradient(0, GROUND_Y - 76, 0, GROUND_Y + 24);
          goldFogGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
          goldFogGrad.addColorStop(1, 'rgba(251, 191, 36, 1)');
        }
        ctx.globalAlpha = 0.14 + 0.05 * Math.sin(t * 2.5);
        ctx.fillStyle = goldFogGrad;
        ctx.fillRect(0, GROUND_Y - 76, ARENA_WIDTH, 100);
        ctx.globalAlpha = 1;
      }

      if (state.heroStats.hp > 0 && state.heroStats.hp / state.heroStats.maxHp < 0.35) {
        if (!lowHpVigGrad) {
          lowHpVigGrad = ctx.createRadialGradient(
            ARENA_WIDTH / 2,
            ARENA_HEIGHT / 2,
            ARENA_HEIGHT * 0.25,
            ARENA_WIDTH / 2,
            ARENA_HEIGHT / 2,
            ARENA_WIDTH * 0.62
          );
          lowHpVigGrad.addColorStop(0, 'rgba(220, 38, 38, 0)');
          lowHpVigGrad.addColorStop(1, 'rgba(220, 38, 38, 1)');
        }
        ctx.globalAlpha = 0.22 + 0.12 * Math.sin(t * 6);
        ctx.fillStyle = lowHpVigGrad;
        ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
        ctx.globalAlpha = 1;
      }

      // Boss HP Bar centered cleanly at top of arena (wave/kills & spheres live in header / Chalice panel)
      const boss = state.enemies.find((e) => e.isBoss && e.hp > 0);
      if (boss) {
        const topHudY = 12;
        const topHudH = 48;
        const outerW = 340;
        const outerX = Math.round(ARENA_WIDTH / 2 - outerW / 2);
        const bossCenterX = outerX + outerW / 2;
        const bw = outerW - 24;
        const bx = outerX + 12;
        const isPhase2 = boss.bossPhase === 2;
        const pulseBorder = isPhase2
          ? `rgba(239, 68, 68, ${0.7 + 0.3 * Math.sin(t * 14)})`
          : '#f59e0b';

        ctx.fillStyle = 'rgba(11, 14, 20, 0.94)';
        ctx.fillRect(outerX, topHudY, outerW, topHudH);
        ctx.strokeStyle = pulseBorder;
        ctx.lineWidth = isPhase2 ? 2.5 : 2;
        ctx.strokeRect(outerX, topHudY, outerW, topHudH);

        ctx.textAlign = 'center';
        ctx.fillStyle = isPhase2 ? '#fca5a5' : '#fbbf24';
        ctx.font = '900 12px Cinzel, serif';
        ctx.fillText(
          isPhase2 ? `${boss.name.toUpperCase()} • FASE II` : boss.name.toUpperCase(),
          bossCenterX,
          topHudY + 18,
          bw
        );

        ctx.fillStyle = '#111622';
        ctx.fillRect(bx, topHudY + 26, bw, 11);

        const ratio = Math.max(0, boss.hp / boss.maxHp);
        if (isPhase2) {
          if (!bossPhase2BarGrad) {
            bossPhase2BarGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
            bossPhase2BarGrad.addColorStop(0, '#dc2626');
            bossPhase2BarGrad.addColorStop(1, '#f97316');
          }
          ctx.fillStyle = bossPhase2BarGrad;
        } else {
          ctx.fillStyle = '#dc2626';
        }
        ctx.fillRect(bx, topHudY + 26, Math.max(4, bw * ratio), 11);

        // 50% Phase II threshold marker
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(bx + bw * 0.5) - 1, topHudY + 24, 2, 15);
      }

      // Wave Start Banner (brief 1.35s fade-out so Turn 1 stays crisp and unobstructed)
      if (
        elapsed < 1.35 &&
        state.outcome === 'ongoing' &&
        state.ultimateCutInTimer <= 0 &&
        state.bossCutInTimer <= 0
      ) {
        const bannerAlpha =
          elapsed < 0.2
            ? elapsed / 0.2
            : elapsed >= 0.95
              ? Math.max(0, 1 - (elapsed - 0.95) / 0.4)
              : 1;
        const hasBoiuna = state.enemies.some((e) => e.bossVariant === 'boiuna');
        const isChapterBoss = wave % chapter.wavesPerChapter === 0;
        const bannerSub =
          wave > chapter.wavesPerChapter
            ? 'MODO INFINITO'
            : isChapterBoss
              ? `CHEFE: ${chapter.bossName.toUpperCase()}`
              : hasBoiuna
                ? 'MINI-CHEFE: BOIÚNA'
                : wave % 5 === 0
                  ? 'MINI-CHEFE À ESPREITA'
                  : wave === 3 || wave === 7
                    ? 'ELITE NA HORDA'
                    : chapter.name;

        ctx.save();
        ctx.globalAlpha = bannerAlpha;
        ctx.fillStyle = 'rgba(11, 14, 20, 0.88)';
        ctx.fillRect(0, ARENA_HEIGHT / 2 - 48, ARENA_WIDTH, 96);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(0, ARENA_HEIGHT / 2 - 48, ARENA_WIDTH, 2);
        ctx.fillRect(0, ARENA_HEIGHT / 2 + 46, ARENA_WIDTH, 2);

        if (isChapterBoss || hasBoiuna) {
          const bossSheet = getBossSpriteSheet(chapter.id, hasBoiuna ? 'boiuna' : 'chapter');
          const bossImg = getCachedImage(bossSheet.url);
          const cardX = ARENA_WIDTH / 2 - 224;
          const cardY = ARENA_HEIGHT / 2 - 36;
          ctx.fillStyle = '#0b0e14';
          ctx.fillRect(cardX, cardY, 72, 72);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          ctx.strokeRect(cardX, cardY, 72, 72);
          if (bossImg && bossImg.complete && bossImg.naturalWidth > 0) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(bossImg, 0, 0, bossSheet.frameW, bossSheet.frameH, cardX + 2, cardY + 2, 68, 68);
            ctx.restore();
          }
        }

        const trailDef = state.activeTrail ? TRAIL_MODIFIERS[state.activeTrail] : null;
        const ascLvl = state.heroStats.ascensionLevel ?? 0;
        const metaTags: string[] = [];
        if (trailDef && state.activeTrail !== 'safe_clearing') {
          metaTags.push(`Trilha: ${trailDef.name}`);
        }
        if (ascLvl > 0) {
          metaTags.push(`Chama ${ASCENSION_DEFS[ascLvl].roman}`);
        }

        ctx.textAlign = 'center';
        ctx.font = '900 30px Cinzel, serif';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`ONDA ${wave}`, ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 2);

        ctx.font = '700 13px Outfit, sans-serif';
        ctx.fillStyle = '#f59e0b';
        ctx.fillText(bannerSub, ARENA_WIDTH / 2, ARENA_HEIGHT / 2 + 20);

        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle =
          state.director.tierLabel === 'Caçada Ancestral'
            ? '#fb7185'
            : state.director.tierLabel === 'Mata Enfurecida'
              ? '#fbbf24'
              : state.director.tierLabel === 'Fôlego da Mata'
                ? '#34d399'
                : '#94a3b8';
        const baseClima = state.anomaly
          ? `Clima: ${state.director.tierLabel} • ${state.anomaly.name}`
          : `Clima da Mata: ${state.director.tierLabel}`;
        ctx.fillText(
          metaTags.length > 0 ? `${baseClima} • ${metaTags.join(' • ')}` : baseClima,
          ARENA_WIDTH / 2,
          ARENA_HEIGHT / 2 + 38
        );
        ctx.restore();
      }

      if (state.outcome !== 'ongoing') {
        ctx.fillStyle = 'rgba(11, 14, 20, 0.82)';
        ctx.fillRect(0, ARENA_HEIGHT / 2 - 44, ARENA_WIDTH, 88);
        ctx.textAlign = 'center';
        ctx.font = '900 26px Cinzel, serif';
        ctx.fillStyle = state.outcome === 'won' ? '#f59e0b' : '#f87171';
        ctx.fillText(
          state.outcome === 'won'
            ? `ONDA SUPERADA! +${state.ballsEarned} ESFERAS`
            : 'GUARDIÃO TOMBADO',
          ARENA_WIDTH / 2,
          ARENA_HEIGHT / 2 + 9
        );
      }

      ctx.restore();
      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [wave, chapter, syncTurnSnapshot]);

  const heroDef = HEROES[heroStats.heroId];
  const heroElemMeta = ELEMENT_META[HERO_TACTICAL_PROFILES[heroStats.heroId].element];
  const ultReady = ultCharge >= 100;

  const activeSynergies = useMemo(
    () => getActiveSynergies(heroStats.acquiredSkills),
    [heroStats.acquiredSkills]
  );

  const chaliceLitCount =
    chaliceHud.defeatedCount === 0
      ? chaliceHud.waveBalls > 0
        ? 1
        : 0
      : Math.min(
          5,
          Math.ceil(
            (chaliceHud.defeatedCount / Math.max(1, chaliceHud.totalEnemiesInWave)) * 5
          )
        );
  const chaliceOfferingActive =
    chaliceHud.anomalyId === 'chalice_frenzy' || activeSynergies.includes('Cálice');

  // ---- Dock de comando (v10.1): orbes, ameaça do round e aviso de defesa ----
  const isHeroTurn = turnHud?.turnPhase === 'hero_ready' && !autoTurn;
  const heroPool = Math.max(1, heroStats.hp + heroStats.shield);
  const heavyIncoming = threat.heavy > 0;
  const highThreat = threat.total / heroPool >= 0.35;
  const guardUrgent = heavyIncoming || highThreat;
  const orbBaseState: TurnOrbState = autoTurn ? 'locked' : isHeroTurn ? 'ready' : 'idle';
  const orbStateFor = (action: HeroTurnAction): TurnOrbState =>
    !autoTurn && queuedAction === action ? 'queued' : orbBaseState;
  const threatLabel =
    threat.hits === 0
      ? 'Nenhum golpe te alcança'
      : `Ameaça −${threat.total}${threat.hits > 1 ? ` · ${threat.hits} golpes` : ''}`;
  const threatColor =
    guardUrgent ? 'text-rose-300' : threat.hits > 0 ? 'text-amber-200' : 'text-emerald-300';
  const guardHint = heavyIncoming
    ? '⚠ Defender = Perfeito'
    : highThreat
      ? `Defender corta para ${Math.round(threat.total * 0.45)}`
      : '';
  const phaseLabel = autoTurn
    ? 'Auto-Turno joga por você'
    : isHeroTurn
      ? '▶ Seu turno'
      : turnHud?.turnPhase === 'hero_acting'
        ? 'Guardião em ação…'
        : turnHud?.turnPhase === 'enemy_queue'
          ? 'Turno dos inimigos…'
          : turnHud?.turnPhase === 'round_end'
            ? 'Encerrando o round…'
            : 'Preparação da onda…';
  // No Auto-Turno, o dock diz o que o piloto decidiu neste turno (leitura do banner do turno)
  const pilotBanner = turnHud?.bannerText ?? '';
  const pilotAction: 'attack' | 'guard' | 'advance' | 'ultimate' = /DEFESA/.test(pilotBanner)
    ? 'guard'
    : /AVAN/.test(pilotBanner)
      ? 'advance'
      : /SUPREMO/.test(pilotBanner)
        ? 'ultimate'
        : 'attack';
  const pilotStatusLabel =
    pilotAction === 'guard'
      ? 'Piloto · Defesa'
      : pilotAction === 'advance'
        ? 'Piloto · Avanço'
        : pilotAction === 'ultimate'
          ? 'Piloto · Supremo'
          : 'Piloto · Ataque';
  const pilotStatusClass =
    pilotAction === 'guard'
      ? heavyIncoming
        ? 'text-rose-300'
        : 'text-[#5eead4]'
      : pilotAction === 'ultimate'
        ? 'text-[#fde047]'
        : pilotAction === 'advance'
          ? 'text-sky-300'
          : 'text-amber-300/90';
  const pilotThreatLabel =
    pilotAction === 'guard' && heavyIncoming
      ? '⚠ Golpe pesado · Bloqueio Perfeito'
      : pilotAction === 'guard' && highThreat
        ? `Defesa corta para ${Math.round(threat.total * 0.45)}`
        : threatLabel;
  // Brasa do Cálice (v10.2): onda que se arrastou além da carência — o dano do
  // Guardião sobe 20% por turno até a onda acabar (antidoto contra impasse).
  const emberStacks = getChaliceEmberStacks(
    turnNumber,
    ((wave - 1) % Math.max(1, chapter.wavesPerChapter)) + 1
  );

  return (
    <div className="relative w-full flex-1 min-h-0 bg-[#0b0e14] overflow-hidden select-none">
      {/* Full-Viewport Live Arena Canvas (click any enemy to focus target) */}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="block w-full h-full cursor-crosshair"
      />

      {/* Short Animated Turn Toast + Discrete Mini-Timeline */}
      {turnHud && turnHud.outcome === 'ongoing' && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-20 flex flex-col items-center gap-1.5 px-4 ${
            turnHud.hasBoss ? 'top-[74px]' : 'top-2.5'
          }`}
        >
          <div className="min-h-[28px] flex items-center justify-center">
            {toastVisible && turnHud.bannerText && (
              <div
                key={toastSeq}
                className="animate-turn-toast inline-flex items-center gap-2.5"
              >
                <span aria-hidden="true" className="hidden sm:flex items-center">
                  <span className="h-[1.5px] w-7 bg-gradient-to-r from-transparent to-[#f59e0b]" />
                  <span className="text-[8px] text-[#f59e0b] leading-none">◆</span>
                </span>
                <div
                  className={`border px-3.5 py-1 shadow-[0_6px_18px_rgba(0,0,0,0.72)] ${
                    turnHud.turnPhase === 'enemy_queue'
                      ? 'border-rose-500/85 bg-[#2a0c12]/94 text-rose-100'
                      : turnHud.turnPhase === 'hero_ready'
                        ? 'border-[#f59e0b] bg-[#16110a]/95 text-[#fef08a]'
                        : 'border-[#5c4328] bg-[#0b0e14]/94 text-[#fef3c7]'
                  }`}
                >
                  <span className="font-display text-xs xl:text-sm font-black uppercase tracking-[0.14em] tabular-nums whitespace-nowrap">
                    {isHeroTurn ? 'Seu turno — comandar' : turnHud.bannerText}
                  </span>
                </div>
                <span aria-hidden="true" className="hidden sm:flex items-center">
                  <span className="text-[8px] text-[#f59e0b] leading-none">◆</span>
                  <span className="h-[1.5px] w-7 bg-gradient-to-l from-transparent to-[#f59e0b]" />
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 border border-[#5c4328]/60 bg-[#0b0e14]/88 px-2 py-1 shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
            <span className="font-mono-num text-[10px] font-black text-[#f59e0b] pr-1.5 border-r border-[#5c4328]/50">
              T{turnHud.turnNumber}
            </span>
            {turnHud.actors.map((actor, idx) => (
              <div key={actor.key} className="flex items-center gap-1">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[9px] text-[#8c785c] leading-none">
                    →
                  </span>
                )}
                <div
                  title={`${actor.name}${actor.isActive ? ' (Ativo)' : actor.isNext ? ' (Próximo)' : ''}`}
                  className={`h-7 w-7 xl:h-8 xl:w-8 flex items-center justify-center bg-[#111622]/95 overflow-hidden ${
                    actor.isActive
                      ? 'border-2 border-[#f59e0b] shadow-[0_0_10px_rgba(245,158,11,0.45)] scale-105'
                      : actor.isNext
                        ? 'border border-[#c2781a]/75'
                        : 'border border-[#5c4328]/55 opacity-70'
                  }`}
                >
                  {actor.sheetStyle ? (
                    <div
                      role="img"
                      aria-label={actor.name}
                      className="h-full w-full"
                      style={actor.sheetStyle}
                    />
                  ) : (
                    <img
                      src={actor.portraitUrl}
                      alt={actor.name}
                      className="h-full w-full object-contain [image-rendering:pixelated]"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sleek Floating Chalice Counter */}
      <div
        title={`Banco total: ${ballsBank + chaliceHud.waveBalls} Esferas${chaliceOfferingActive ? ' · ✦ Oferenda Ativa' : ''}`}
        className="pointer-events-none absolute right-3 top-[40%] -translate-y-1/2 z-20 w-[96px] xl:w-[108px]"
      >
        <img
          src="./art/calice-marajoara.png"
          alt="Cálice Marajoara"
          className="relative z-10 mx-auto -mb-2.5 h-11 xl:h-12 object-contain [image-rendering:pixelated] drop-shadow-[0_4px_10px_rgba(245,158,11,0.38)]"
        />
        <div
          className={`border bg-[#0b0e14]/88 px-2 pt-3 pb-2 text-center shadow-[0_6px_18px_rgba(0,0,0,0.65)] ${
            chaliceOfferingActive ? 'border-[#f59e0b]/90' : 'border-[#5c4328]/80'
          }`}
        >
          <div className="font-mono-num text-sm font-black text-[#fef3c7] whitespace-nowrap">
            +{chaliceHud.waveBalls} ●
          </div>
          <div
            className="mt-1.5 flex items-center justify-center gap-1"
            aria-label={`Carga do cálice ${chaliceLitCount} de 5`}
          >
            {Array.from({ length: 5 }).map((_, i) => {
              const lit = i < chaliceLitCount;
              return (
                <span
                  key={i}
                  className={`h-2 w-2 rounded-full border transition-all duration-200 ${
                    lit
                      ? 'border-amber-300 bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.75)]'
                      : 'border-[#5c4328]/70 bg-[#1a1014]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Pause Overlay */}
      {paused && !externalPaused && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#0b0e14]/82 backdrop-blur-sm p-6 text-center">
          <h3 className="font-display text-3xl sm:text-4xl font-black tracking-wide text-amber-300">
            Vigília Suspensa
          </h3>
          <div className="font-mono-num text-[11px] text-[#c7b396] text-center leading-relaxed">
            {formatKeyCode(keybinds.attack)} Atacar · {formatKeyCode(keybinds.guard)} Defender ·{' '}
            {formatKeyCode(keybinds.ultimate)} Supremo · {formatKeyCode(keybinds.autoTurn)} Auto-Turno
            <br />
            <span className="text-[10px] text-[#a99375]">
              Alvo: clique ou {formatKeyCode(keybinds.moveLeft)}/{formatKeyCode(keybinds.moveRight)}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <PixelButton variant="gold" size="lg" onClick={() => setPaused(false)}>
              <Play className="w-4 h-4 fill-current" />
              Continuar
            </PixelButton>
            <PixelButton variant="crimson" size="lg" onClick={onAbandon}>
              Abandonar Expedição
            </PixelButton>
          </div>
        </div>
      )}

      {/* Cinematic Ultimate Cut-In Banner with Darkened Screen & Special Sheet Frame */}
      {cutIn && (
        <div
          className={`pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-4 ${
            reduceFlashes ? 'bg-[#0b0e14]/45' : 'bg-[#0b0e14]/72 backdrop-blur-[1.5px]'
          }`}
        >
          <div
            className={`relative overflow-hidden mx-auto w-full max-w-xl flex items-center gap-5 border-2 border-[#f59e0b] bg-[#111622]/96 px-6 py-4 shadow-[0_0_50px_rgba(245,158,11,0.48)] ${
              reduceFlashes ? 'opacity-95' : 'animate-cut-in'
            }`}
          >
            {!reduceFlashes && (
              <svg
                aria-hidden="true"
                className="absolute inset-0 h-full w-full opacity-35"
                viewBox="0 0 400 90"
                preserveAspectRatio="none"
              >
                <line x1="0" y1="12" x2="400" y2="6" stroke="#f59e0b" strokeWidth="2" />
                <line x1="30" y1="28" x2="400" y2="22" stroke="#fde047" strokeWidth="1.2" />
                <line x1="0" y1="48" x2="380" y2="44" stroke="#f59e0b" strokeWidth="2.5" />
                <line x1="60" y1="68" x2="400" y2="63" stroke="#fde047" strokeWidth="1.5" />
                <line x1="10" y1="82" x2="390" y2="79" stroke="#f59e0b" strokeWidth="1.8" />
              </svg>
            )}

            <div className="relative z-10 h-24 w-24 shrink-0 border-2 border-[#f59e0b] bg-[#0b0e14] p-1 shadow-[0_0_20px_rgba(245,158,11,0.35)] overflow-hidden">
              <div
                role="img"
                aria-label={HEROES[cutIn.heroId].name}
                className="h-full w-full"
                style={getSheetPortraitStyle(HERO_SPRITE_SHEETS[cutIn.heroId], 4, 2)}
              />
            </div>
            <div className="relative z-10 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="border border-[#f59e0b] bg-[#f59e0b]/20 px-1.5 py-0.5 font-mono-num text-[9.5px] font-black uppercase tracking-wider text-[#fde047]">
                  100% CARGA
                </span>
                <span className="font-pixel text-[10px] uppercase tracking-widest text-amber-300/90">
                  {HEROES[cutIn.heroId].name}
                </span>
              </div>
              <div className="font-display text-2xl font-black text-[#fef3c7] tracking-wide leading-tight">
                {cutIn.name}
              </div>
            </div>
          </div>
        </div>
      )}

      {!cutIn && bossCutIn && (
        <div
          className={`pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-4 ${
            reduceFlashes ? 'bg-[#0b0e14]/45' : 'bg-[#1a070d]/72 backdrop-blur-[1.5px]'
          }`}
        >
          <div
            className={`relative overflow-hidden mx-auto w-full max-w-xl flex items-center gap-5 border-2 border-rose-500 bg-[#1a0c12]/96 px-6 py-4 shadow-[0_0_52px_rgba(244,63,94,0.48)] ${
              reduceFlashes ? 'opacity-95' : 'animate-cut-in'
            }`}
          >
            {!reduceFlashes && (
              <svg
                aria-hidden="true"
                className="absolute inset-0 h-full w-full opacity-35"
                viewBox="0 0 400 90"
                preserveAspectRatio="none"
              >
                <line x1="0" y1="12" x2="400" y2="6" stroke="#f43f5e" strokeWidth="2" />
                <line x1="30" y1="28" x2="400" y2="22" stroke="#f59e0b" strokeWidth="1.2" />
                <line x1="0" y1="48" x2="380" y2="44" stroke="#fb7185" strokeWidth="2.5" />
                <line x1="60" y1="68" x2="400" y2="63" stroke="#f59e0b" strokeWidth="1.5" />
                <line x1="10" y1="82" x2="390" y2="79" stroke="#f43f5e" strokeWidth="1.8" />
              </svg>
            )}

            <div className="relative z-10 h-24 w-24 shrink-0 border-2 border-rose-500 bg-[#0b0e14] p-1 shadow-[0_0_20px_rgba(244,63,94,0.38)] overflow-hidden">
              <div
                role="img"
                aria-label={bossCutIn.bossName}
                className="h-full w-full"
                style={getSheetPortraitStyle(
                  getBossSpriteSheet(bossCutIn.chapterId, bossCutIn.variant ?? 'chapter'),
                  2,
                  0
                )}
              />
            </div>
            <div className="relative z-10 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="border border-rose-500 bg-rose-500/20 px-1.5 py-0.5 font-mono-num text-[9.5px] font-black uppercase tracking-wider text-rose-200">
                  FASE II • FÚRIA ANCESTRAL
                </span>
                <span className="font-pixel text-[10px] uppercase tracking-widest text-amber-300/90">
                  {bossCutIn.bossName}
                </span>
              </div>
              <div className="font-display text-2xl font-black text-rose-100 tracking-wide leading-tight">
                {bossCutIn.title}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-Width Seamless Combat Action Bar */}
      <div className="combat-dock absolute bottom-0 inset-x-0 z-20">
        <div
          aria-hidden="true"
          className="marajoara-fret pointer-events-none absolute top-0 inset-x-0 opacity-65"
        />
        <div className="mx-auto max-w-[1920px] grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 xl:gap-5 px-4 2xl:px-6 py-2.5">
          {/* Left Zone: Core Telemetry & Position */}
          <div className="min-w-0 space-y-1.5">
            <div
              title={`ATK ${heroStats.atk} · CRIT ${Math.round(heroStats.critChance * 100)}% · ARM ${heroStats.armor} · Golpes ${laneHud.hitsPerTurn}× · Passo ${laneHud.moveTiles} · Alcance ${laneHud.rangeTiles}c`}
              className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-num text-xs text-[#c7b396]"
            >
              <span>
                ATK <strong className="text-amber-300">{heroStats.atk}</strong>
              </span>
              <span className="text-[#5c4328]">·</span>
              <span>
                CRIT <strong className="text-rose-300">{Math.round(heroStats.critChance * 100)}%</strong>
              </span>
              <span className="text-[#5c4328]">·</span>
              <span>
                ARM <strong className="text-sky-300">{heroStats.armor}</strong>
              </span>
              <span className="text-[#5c4328]">·</span>
              <span className="font-bold text-[#e8dcc8]">
                {heroElemMeta.symbol} {heroElemMeta.name}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px]">
              <span className="inline-flex items-center gap-1 font-mono-num font-bold text-amber-300/95 whitespace-nowrap">
                <Footprints className="w-3 h-3 shrink-0" />
                Casa {laneHud.heroTile + 1}/{TILE_COUNT}
              </span>
              <span className="text-[#5c4328]">·</span>
              <span className="font-mono-num font-semibold text-[#d7c6ae] whitespace-nowrap">
                Turno {turnNumber}
              </span>
              {heroGuarding && (
                <span className="inline-flex items-center border border-teal-400/80 bg-teal-950/75 px-1.5 py-0.5 text-[9.5px] font-bold text-teal-200">
                  ✓ Guarda
                </span>
              )}
              {emberStacks > 0 && (
                <span
                  title="Brasa do Cálice: a onda se arrastou e o Cálice se acendeu — +20% de dano por turno até esta onda acabar."
                  data-ember-stacks={emberStacks}
                  className="border border-orange-400/80 bg-orange-950/70 px-1.5 py-0.5 text-[9.5px] font-bold text-orange-200 whitespace-nowrap"
                >
                  🔥 Brasa +{Math.round(emberStacks * CHALICE_EMBER_BONUS_PER_STACK * 100)}%
                </span>
              )}
              {heroStats.audacityBonusActive && (
                <span
                  title="Desvantagem elemental nesta região (+25% Ouro)"
                  className="border border-rose-500/70 bg-rose-950/60 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-200"
                >
                  ⚠ +25% Ouro
                </span>
              )}
              {heroStats.corruptedMutationActive && (
                <span
                  title={`${CORRUPTED_MUTATIONS[heroStats.heroId].name}: ${CORRUPTED_MUTATIONS[heroStats.heroId].bonus} (${CORRUPTED_MUTATIONS[heroStats.heroId].tradeOff})`}
                  className="border border-rose-500/75 bg-rose-950/65 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-200"
                >
                  ☠ Mutação
                </span>
              )}
              {activeSynergies.length > 0 && (
                <PixelBadge
                  variant="gold"
                  title={activeSynergies
                    .map((cat) => SYNERGIES.find((s) => s.category === cat)?.name ?? cat)
                    .join(' · ')}
                  className="text-[9px] py-0 px-1.5"
                >
                  ⚡ {activeSynergies.length} Sin.
                </PixelBadge>
              )}
              {(heroStats.oaths ?? []).length > 0 && (
                <PixelBadge
                  variant="crimson"
                  title={(heroStats.oaths ?? [])
                    .map((id) => OATHS.find((o) => o.id === id)?.name ?? id)
                    .join(' · ')}
                  className="text-[9px] py-0 px-1.5"
                >
                  {(heroStats.oaths ?? []).length} Jur.
                </PixelBadge>
              )}
              {(heroStats.runRelics ?? []).length > 0 && (
                <span
                  title={(heroStats.runRelics ?? [])
                    .map((id) => RUN_RELICS.find((r) => r.id === id)?.name ?? id)
                    .join(' · ')}
                  className="border border-[#c2781a]/60 bg-[#0b0e14]/90 px-1.5 py-0.5 text-[9.5px] font-mono-num text-amber-200"
                >
                  ✦ {(heroStats.runRelics ?? []).length} Rel.
                </span>
              )}
              {(heroStats.activeFusions ?? []).length > 0 && (
                <span
                  title={(heroStats.activeFusions ?? [])
                    .map((id) => getFusionRecipeById(id)?.name ?? id)
                    .join(' · ')}
                  className="border border-amber-400/75 bg-amber-950/60 px-1.5 py-0.5 text-[9.5px] font-mono-num text-amber-200"
                >
                  ★ {(heroStats.activeFusions ?? []).length}
                </span>
              )}
              {skillBadges.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenGrimoire}
                  title={skillBadges.map((s) => `${s.name} ×${s.count}`).join(' · ')}
                  className="border border-[#5c4328] bg-[#111622] px-1.5 py-0.5 text-[9.5px] font-mono-num text-[#e8dcc8] hover:border-amber-400 cursor-pointer"
                >
                  {skillBadges.length} {skillBadges.length === 1 ? 'Carta' : 'Cartas'}
                </button>
              )}
              {!heroGuarding &&
                !heroStats.corruptedMutationActive &&
                activeSynergies.length === 0 &&
                (heroStats.runRelics ?? []).length === 0 &&
                skillBadges.length === 0 && (
                  <>
                    <span className="hidden xl:inline text-[#5c4328]">·</span>
                    <span
                      title={heroDef.passiveDesc}
                      className="hidden xl:inline text-[10px] text-[#a99375] truncate"
                    >
                      {heroDef.passiveName}
                    </span>
                  </>
                )}
            </div>
          </div>

          {/* Center Zone: Seamless Action Orbs + Uncut Ultimate Gauge */}
          <div className="flex items-center gap-4 xl:gap-6 border-x border-[#5c4328]/45 px-5 xl:px-7">
            {autoTurn ? (
              <div className="w-[340px] xl:w-[440px] space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#fef3c7] whitespace-nowrap">
                    {heroDef.ultimateName}
                  </span>
                  <span
                    className={`font-mono-num text-[11px] font-black whitespace-nowrap ${
                      ultReady ? 'text-[#fde047]' : 'text-amber-300'
                    }`}
                  >
                    {ultReady ? 'SUPREMO ATIVANDO!' : `${ultCharge}%`}
                  </span>
                </div>
                <div
                  className={`h-2.5 w-full overflow-hidden rounded-full border bg-[#111622] ${
                    ultReady
                      ? 'border-[#fde047] shadow-[0_0_12px_rgba(253,224,71,0.65)]'
                      : 'border-[#5c4328]/85'
                  } ${ultReady && !reduceFlashes ? 'ult-ring-ready-pulse' : ''}`}
                  role="progressbar"
                  aria-valuenow={ultCharge}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Carga Ancestral ${ultCharge}%`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      ultReady
                        ? 'bg-gradient-to-r from-[#f59e0b] via-[#fde047] to-[#fef9c3]'
                        : 'bg-gradient-to-r from-[#78350f] via-[#d97706] to-[#f59e0b]'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, ultCharge))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 font-mono-num text-[10px] leading-none">
                  <span
                    className={`font-bold uppercase tracking-wide whitespace-nowrap ${pilotStatusClass}`}
                    data-pilot-action={pilotAction}
                  >
                    {pilotStatusLabel}
                  </span>
                  <span className={`truncate text-right ${pilotAction === 'guard' ? pilotStatusClass : threatColor}`}>
                    {pilotThreatLabel}
                  </span>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3.5 xl:gap-4 shrink-0">
                  <TurnOrb
                    action="attack"
                    label="Atacar"
                    hotkey={formatKeyCode(keybinds.attack)}
                    orbState={orbStateFor('attack')}
                    deniedSeq={deniedSeq?.action === 'attack' ? deniedSeq.seq : 0}
                    reduceFlashes={reduceFlashes}
                    onAction={requestTurnAction}
                  />
                  <TurnOrb
                    action="guard"
                    label="Defender"
                    hotkey={formatKeyCode(keybinds.guard)}
                    orbState={orbStateFor('guard')}
                    alert={isHeroTurn && guardUrgent}
                    reduceFlashes={reduceFlashes}
                    onAction={requestTurnAction}
                  />
                  <TurnOrb
                    action="ultimate"
                    label="Supremo"
                    hotkey={formatKeyCode(keybinds.ultimate)}
                    orbState={ultReady ? orbStateFor('ultimate') : 'idle'}
                    deniedSeq={deniedSeq?.action === 'ultimate' ? deniedSeq.seq : 0}
                    reduceFlashes={reduceFlashes}
                    onAction={requestTurnAction}
                  />
                </div>

                {/* Spacious Uncut Ultimate Gauge & Single Status Line */}
                <div className="w-[215px] sm:w-[235px] xl:w-[270px] space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#fef3c7] whitespace-nowrap">
                      {heroDef.ultimateName}
                    </span>
                    <span
                      className={`font-mono-num text-[11px] font-black whitespace-nowrap shrink-0 ${
                        ultReady ? 'text-[#fde047]' : 'text-amber-300'
                      }`}
                    >
                      {ultReady ? 'PRONTA' : `${ultCharge}%`}
                    </span>
                  </div>
                  <div
                    className={`h-2.5 w-full overflow-hidden rounded-full border bg-[#111622] ${
                      ultReady
                        ? 'border-[#fde047] shadow-[0_0_12px_rgba(253,224,71,0.65)]'
                        : 'border-[#5c4328]/85'
                    } ${ultReady && !reduceFlashes ? 'ult-ring-ready-pulse' : ''}`}
                    role="progressbar"
                    aria-valuenow={ultCharge}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Carga Ancestral ${ultCharge}%`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        ultReady
                          ? 'bg-gradient-to-r from-[#f59e0b] via-[#fde047] to-[#fef9c3]'
                          : 'bg-gradient-to-r from-[#78350f] via-[#d97706] to-[#f59e0b]'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, ultCharge))}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 font-mono-num text-[10px] leading-none">
                    <span
                      className={`font-bold uppercase tracking-wide whitespace-nowrap ${
                        isHeroTurn ? 'text-[#fef08a]' : 'text-[#a99375]'
                      }`}
                    >
                      {phaseLabel}
                    </span>
                    <span
                      className={`min-w-0 truncate text-right ${
                        isHeroTurn && guardHint
                          ? heavyIncoming
                            ? 'text-rose-300'
                            : 'text-amber-200'
                          : threatColor
                      }`}
                    >
                      {isHeroTurn && guardHint ? guardHint : threatLabel}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Zone: Utility Controls Grouped Cleanly */}
          <div className="min-w-0 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onToggleAutoTurn}
              title={
                autoTurn
                  ? `Assumir controle tático manual (${formatKeyCode(keybinds.autoTurn)})`
                  : `Ativar Auto-Turno (${formatKeyCode(keybinds.autoTurn)})`
              }
              className={`pixel-btn inline-flex items-center gap-1.5 px-2.5 py-2 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                autoTurn ? '!border-amber-400 !text-amber-200' : '!text-[#c7b396] hover:!text-[#fef3c7]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{autoTurn ? 'Manual' : 'Auto'}</span>
              <span className="font-mono-num text-[9.5px] opacity-80">[{formatKeyCode(keybinds.autoTurn)}]</span>
            </button>
            {onOpenGrimoire && (
              <button
                type="button"
                onClick={onOpenGrimoire}
                title="Abrir Grimório da Expedição (G)"
                className="pixel-btn inline-flex items-center gap-1.5 px-2.5 py-2 text-[11px] font-bold cursor-pointer whitespace-nowrap !text-amber-200 hover:!border-amber-400"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grimório</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (stateRef.current && stateRef.current.outcome !== 'ongoing') return;
                setPaused((p) => !p);
              }}
              title={
                paused
                  ? `Retomar batalha (Esc / ${formatKeyCode(keybinds.pause)})`
                  : `Pausar batalha (Esc / ${formatKeyCode(keybinds.pause)})`
              }
              className={`pixel-btn inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                paused ? '!border-amber-400 !text-amber-200' : '!text-[#e8dcc8]'
              }`}
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{paused ? 'Voltar' : 'Pausa'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
