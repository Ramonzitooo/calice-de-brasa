import type {
  Bucket,
  ChapterId,
  DropBall,
  FloatingText,
  HeroId,
  MultiplierGate,
  Particle,
  Peg,
  PegKind,
} from './types';
import { sound } from './sound';

export const BOARD_WIDTH = 540;
export const BOARD_HEIGHT = 640;
export const COLLECTOR_Y = BOARD_HEIGHT - 56;
const GRAVITY = 880;
const PEG_RESTITUTION = 0.72;
const BUMPER_IMPULSE = 330;
const WALL_RESTITUTION = 0.66;
const SOFT_ACTIVE_CAP = 160;
const HARD_ACTIVE_CAP = 215;
const MAX_CUP_PARTICLES = 220;
const MAX_CUP_FLOATING_TEXTS = 45;
const MAX_PEG_RADIUS = 13;
const MAPINGUARI_QUAKE_RADIUS_SQ = 78 * 78;
const CURUPIRA_NEIGHBOR_RADIUS_SQ = 62 * 62;
const GUARDIAN_PULL_RADIUS_SQ = 120 * 120;
const TUPA_MIN_DIST_SQ = 12 * 12;

export interface CupBounty {
  id: 'hit_x3' | 'trigger_gates' | 'hit_special_pegs';
  label: string;
  target: number;
  progress: number;
  completed: boolean;
  rewardUltCharge: number;
  rewardGold: number;
}

export const GUARDIAN_ORB_META: Record<
  HeroId,
  { name: string; shortDesc: string; color: string }
> = {
  mapinguari: {
    name: 'Esfera Sísmica',
    shortDesc: 'Sacode pinos em 78px e +18 Febre',
    color: '#f59e0b',
  },
  curupira: {
    name: 'Esfera Incandescente',
    shortDesc: 'Acende até 2 Pinos de Brasa',
    color: '#fb923c',
  },
  cuca: {
    name: 'Esfera Alquímica',
    shortDesc: '+1 esfera extra no 1º portal',
    color: '#a3e635',
  },
  tupa_guara: {
    name: 'Esfera Relâmpago',
    shortDesc: '3 arcos com Ouro bônus e +15 Febre',
    color: '#22d3ee',
  },
  iara: {
    name: 'Esfera Abissal',
    shortDesc: 'Atrai esferas para a urna ×3',
    color: '#2dd4bf',
  },
  saci_perere: {
    name: 'Esfera Redemoinho',
    shortDesc: 'Ergue esferas aos portais e +6 Ouro',
    color: '#facc15',
  },
  lobisomem: {
    name: 'Esfera Lunar',
    shortDesc: 'Perfura 1º pino e +25% Febre',
    color: '#fb7185',
  },
  mula_sem_cabeca: {
    name: 'Esfera Galope',
    shortDesc: 'Acende Pino de Brasa e +20% Febre',
    color: '#fb923c',
  },
  boto_cor_de_rosa: {
    name: 'Esfera Encantada',
    shortDesc: '+8 Ouro e +1 esfera no 1º pino',
    color: '#f472b6',
  },
  vitoria_regia: {
    name: 'Esfera Espinho',
    shortDesc: 'Quica com +18% Febre e +1 esfera',
    color: '#4ade80',
  },
};

export interface CupLightningEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  timer: number;
  maxTimer: number;
  color: string;
}

export interface CupBoardState {
  chapterId: ChapterId;
  heroId: HeroId;
  layoutName: string;
  pegs: Peg[];
  gates: MultiplierGate[];
  buckets: Bucket[];
  balls: DropBall[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  gobletX: number;
  pouring: boolean;
  ballsRemainingToPour: number;
  pourTimer: number;
  pouredCount: number;
  collectedCount: number;
  bonusGoldEarned: number;
  maxBonusGold: number;
  bonusUltCharge: number;
  bounty: CupBounty;
  feverCharge: number;
  feverTimer: number;
  feverDuration: number;
  feverCount: number;
  feverBumperCooldown: number;
  upgradeGuardianOrbToFive: boolean;
  pulseCharges: number;
  maxPulseCharges: number;
  pulsesUsed: number;
  pulseCooldown: number;
  pulseWaves: Array<{ x: number; y: number; radius: number; maxRadius: number; alpha: number }>;
  lightningEffects: CupLightningEffect[];
  boardShakeTimer: number;
  comboCount: number;
  comboTimer: number;
  maxComboCount: number;
  /** Throttles "+COMBO" popups so big pours don't pile text over the buckets */
  comboTextCooldown: number;
  softActiveCap: number;
  nextId: number;
  finished: boolean;
  finishDelayTimer: number;
}

const CHAPTER_LAYOUT_NAMES: Record<ChapterId, string> = {
  1: 'Grade da Sumaúma',
  2: 'Funil de Itacoatiara',
  3: 'Galerias do Garimpo',
  4: 'Caldeira de Brasa',
  5: 'Corredeiras do Igapó',
};

function resolvePegKind(chapterId: ChapterId, row: number, col: number): PegKind | 'skip' {
  if (chapterId === 1) {
    if (row === 6 && (col === 2 || col === 6)) return 'bumper';
    if (row === 3 && (col === 2 || col === 6)) return 'gold';
    return 'normal';
  }
  if (chapterId === 2) {
    // Diamond center opening to funnel spheres through moving rune gates
    if (row === 3 && (col === 4 || col === 5)) return 'skip';
    if (row === 4 && (col === 4 || col === 5)) return 'skip';
    if (row === 5 && (col === 4 || col === 5)) return 'skip';
    if ((row === 4 && (col === 2 || col === 7)) || (row === 7 && col === 4)) return 'bumper';
    if ((row === 2 && col === 4) || (row === 5 && (col === 1 || col === 7))) return 'gold';
    return 'normal';
  }
  if (chapterId === 3) {
    // Alternating diagonal mine galleries rich in Gold Pegs
    if ((row === 2 || row === 3) && col === 4) return 'skip';
    if ((row === 4 || row === 5) && col === 5) return 'skip';
    if (row === 3 && (col === 2 || col === 6)) return 'bumper';
    if (
      (row === 2 && (col === 2 || col === 7)) ||
      (row === 6 && (col === 3 || col === 6))
    ) {
      return 'gold';
    }
    return 'normal';
  }
  if (chapterId === 5) {
    // Aquatic vortex diamond cutouts with strategic gold & ember pegs
    if ((row === 2 || row === 3 || row === 5) && (col === 4)) return 'skip';
    if ((row === 4 && (col === 2 || col === 7)) || (row === 7 && col === 4)) return 'bumper';
    if ((row === 1 && (col === 2 || col === 7)) || (row === 6 && col === 4)) return 'gold';
    if ((row === 3 && (col === 1 || col === 7)) || (row === 6 && col === 2)) return 'ember';
    return 'normal';
  }
  // Chapter 4: open central caldera ring with Ember Pegs & central bumper above x3 urn
  if ((row === 4 || row === 5) && col >= 3 && col <= 5) return 'skip';
  if ((row === 5 && (col === 1 || col === 7)) || (row === 7 && col === 4)) return 'bumper';
  if (row === 2 && (col === 3 || col === 6)) return 'gold';
  if ((row === 3 && (col === 1 || col === 7)) || (row === 6 && col === 4)) return 'ember';
  return 'normal';
}

const HERO_CUP_SIGNATURE: Record<HeroId, { kind: PegKind; count: number }> = {
  mapinguari: { kind: 'bumper', count: 2 },
  curupira: { kind: 'ember', count: 3 },
  cuca: { kind: 'gold', count: 3 },
  tupa_guara: { kind: 'split', count: 2 },
  iara: { kind: 'gold', count: 2 },
  saci_perere: { kind: 'gold', count: 3 },
  lobisomem: { kind: 'bumper', count: 2 },
  mula_sem_cabeca: { kind: 'ember', count: 3 },
  boto_cor_de_rosa: { kind: 'split', count: 2 },
  vitoria_regia: { kind: 'ember', count: 2 },
};

// Arranjo dos 5 baldes por Guardião (soma sempre 9 → economia estável, mas a
// distribuição de risco/recompensa muda: uns concentram ×3, outros espalham).
const HERO_BUCKET_LAYOUT: Record<HeroId, number[]> = {
  mapinguari: [2, 1, 3, 1, 2],
  curupira: [1, 2, 3, 2, 1],
  cuca: [3, 1, 2, 1, 3],
  tupa_guara: [1, 3, 1, 3, 1],
  iara: [2, 2, 1, 2, 2],
  saci_perere: [1, 1, 3, 3, 1],
  lobisomem: [4, 1, 1, 1, 2],
  mula_sem_cabeca: [2, 3, 1, 1, 2],
  boto_cor_de_rosa: [3, 2, 1, 2, 1],
  vitoria_regia: [1, 3, 2, 2, 1],
};

// Guardiões de águas/veneno preferem o portal do meio como soma (add); os demais
// alternam multiply/add por onda.
const HERO_ADD_GATE_BIAS: Partial<Record<HeroId, boolean>> = {
  iara: true,
  cuca: true,
  saci_perere: true,
  vitoria_regia: true,
};

function bucketColor(mult: number): string {
  if (mult >= 4) return '#fbbf24';
  if (mult === 3) return '#d97706';
  if (mult === 2) return '#0284c7';
  return '#475569';
}

export function createCupBoard(
  initialBalls: number,
  wave: number,
  gateBonusValue: number,
  chaliceSynergyActive = false,
  chapterId: ChapterId = 1,
  extraPulseCharges = 0,
  heroId: HeroId = 'mapinguari',
  relicOpts?: {
    startFeverCharge?: number;
    feverDurationBonus?: number;
    upgradeGuardianOrbToFive?: boolean;
  }
): CupBoardState {
  const pegs: Peg[] = [];
  let nextId = 1;

  const rows = 9;
  const startY = 124;
  const rowSpacing = 43;
  const colSpacing = 48;

  for (let row = 0; row < rows; row++) {
    const isOffset = row % 2 === 1;
    const cols = isOffset ? 9 : 10;
    const rowWidth = (cols - 1) * colSpacing;
    const startX = (BOARD_WIDTH - rowWidth) / 2;
    const y = startY + row * rowSpacing;

    for (let col = 0; col < cols; col++) {
      const kind = resolvePegKind(chapterId, row, col);
      if (kind === 'skip') continue;
      const x = startX + col * colSpacing;
      const isBumper = kind === 'bumper';
      pegs.push({
        id: nextId++,
        x,
        y,
        radius: isBumper ? 13 : 6,
        glowTimer: 0,
        isBumper,
        kind,
        specialCooldown: 0,
      });
    }
  }

  // Late waves (>= 6) ignite one lateral regular peg into an Ember Peg on any chapter
  if (wave >= 6) {
    const targetPeg =
      pegs.find((p) => p.kind === 'normal' && p.y >= startY + 5 * rowSpacing - 4 && p.x > BOARD_WIDTH * 0.65) ??
      pegs.find((p) => p.kind === 'normal');
    if (targetPeg) {
      targetPeg.kind = 'ember';
    }
  }

  // Pino de Divisão: ao tocar, libera uma esfera extra. A posição varia por onda
  // (e por capítulo), então cada tabuleiro do Cálice tem uma surpresa diferente.
  const splitCandidates = pegs.filter((p) => p.kind === 'normal');
  if (splitCandidates.length > 0) {
    const splitIdx = (wave * 7 + chapterId * 3) % splitCandidates.length;
    splitCandidates[splitIdx].kind = 'split';
  }

  // Ondas ímpares espelham o layout horizontalmente para variar o tabuleiro.
  if (wave % 2 === 1) {
    for (const p of pegs) p.x = BOARD_WIDTH - p.x;
  }

  // Assinatura de Cálice por Guardião: cada herói puxa o tabuleiro para o seu
  // elemento (mais bumpers/brasas/ouro/divisão), em posições determinísticas.
  const sig = HERO_CUP_SIGNATURE[heroId];
  if (sig) {
    const normals = pegs.filter((p) => p.kind === 'normal');
    let hash = 0;
    for (const ch of heroId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    for (let i = 0; i < sig.count && normals.length > 0; i++) {
      const idx = (hash + wave * 5 + i * 11) % normals.length;
      const peg = normals[idx];
      peg.kind = sig.kind;
      if (sig.kind === 'bumper') {
        peg.isBumper = true;
        peg.radius = 13;
      }
    }
  }

  const gates: MultiplierGate[] = [];
  const movingEnabled = wave >= 3;
  const speedBase = Math.min(132, 60 + wave * 6);

  const upperMultiply = wave >= 6 && gateBonusValue > 0 ? 3 : 2;
  gates.push({
    id: nextId++,
    x: BOARD_WIDTH * 0.28,
    y: 188.5,
    width: 102,
    height: 22,
    type: 'multiply',
    value: upperMultiply,
    moving: movingEnabled,
    speed: speedBase,
    minX: 74,
    maxX: BOARD_WIDTH - 74,
    flashTimer: 0,
  });

  const midIsMultiply = HERO_ADD_GATE_BIAS[heroId] ? false : wave % 2 === 0;
  gates.push({
    id: nextId++,
    x: BOARD_WIDTH * 0.68,
    y: 274.5,
    width: 112,
    height: 22,
    type: midIsMultiply ? 'multiply' : 'add',
    value: midIsMultiply ? 2 : 3 + Math.min(2, gateBonusValue),
    moving: true,
    speed: -speedBase * 0.9,
    minX: 80,
    maxX: BOARD_WIDTH - 80,
    flashTimer: 0,
  });

  gates.push({
    id: nextId++,
    x: BOARD_WIDTH * 0.48,
    y: 360.5,
    width: 116,
    height: 22,
    type: 'multiply',
    value: gateBonusValue >= 3 ? 3 : 2,
    moving: wave >= 2,
    speed: speedBase * 1.15,
    minX: 84,
    maxX: BOARD_WIDTH - 84,
    flashTimer: 0,
  });

  if (chaliceSynergyActive) {
    gates.push({
      id: nextId++,
      x: BOARD_WIDTH * 0.5,
      y: 446.5,
      width: 106,
      height: 22,
      type: 'multiply',
      value: 2,
      moving: true,
      speed: -speedBase * 1.05,
      minX: 78,
      maxX: BOARD_WIDTH - 78,
      flashTimer: 0,
    });
  }

  // 5 Collector Buckets: [x2, x1, x3, x1, x2]
  const innerWidth = BOARD_WIDTH - 40;
  const bucketWidth = innerWidth / 5;
  const bucketMultipliers = HERO_BUCKET_LAYOUT[heroId] ?? [2, 1, 3, 1, 2];
  const buckets: Bucket[] = bucketMultipliers.map((mult, idx) => ({
    id: nextId++,
    x: 20 + idx * bucketWidth + bucketWidth / 2,
    width: bucketWidth,
    multiplier: mult,
    flashTimer: 0,
    color: bucketColor(mult),
    label: `×${mult}`,
  }));

  const maxPulseCharges = (chaliceSynergyActive ? 2 : 1) + Math.max(0, extraPulseCharges);
  const bountyPool: CupBounty[] = [
    {
      id: 'hit_x3',
      label: 'Acertar a urna central ×3',
      target: 1,
      progress: 0,
      completed: false,
      rewardUltCharge: 15,
      rewardGold: 0,
    },
    {
      id: 'trigger_gates',
      label: 'Ativar portais 2 vezes',
      target: 2,
      progress: 0,
      completed: false,
      rewardUltCharge: 15,
      rewardGold: 0,
    },
    {
      id: 'hit_special_pegs',
      label: 'Atingir 2 Pinos Ouro/Rubi',
      target: 2,
      progress: 0,
      completed: false,
      rewardUltCharge: 10,
      rewardGold: 20,
    },
  ];
  const bounty = bountyPool[(wave - 1 + chapterId) % bountyPool.length];

  return {
    chapterId,
    heroId,
    layoutName: CHAPTER_LAYOUT_NAMES[chapterId],
    pegs,
    gates,
    buckets,
    balls: [],
    particles: [],
    floatingTexts: [],
    gobletX: BOARD_WIDTH / 2,
    pouring: false,
    ballsRemainingToPour: Math.max(1, initialBalls),
    pourTimer: 0,
    pouredCount: 0,
    collectedCount: 0,
    bonusGoldEarned: 0,
    maxBonusGold: 20 + chapterId * 4,
    bonusUltCharge: 0,
    bounty,
    feverCharge: Math.min(99, Math.max(0, Math.round(relicOpts?.startFeverCharge ?? 0))),
    feverTimer: 0,
    feverDuration: 5.5 + Math.max(0, relicOpts?.feverDurationBonus ?? 0),
    feverCount: 0,
    feverBumperCooldown: 0,
    upgradeGuardianOrbToFive: Boolean(relicOpts?.upgradeGuardianOrbToFive),
    pulseCharges: maxPulseCharges,
    maxPulseCharges,
    pulsesUsed: 0,
    pulseCooldown: 0,
    pulseWaves: [],
    lightningEffects: [],
    boardShakeTimer: 0,
    comboCount: 0,
    comboTimer: 0,
    maxComboCount: 0,
    comboTextCooldown: 0,
    softActiveCap: chaliceSynergyActive ? 95 : SOFT_ACTIVE_CAP,
    nextId,
    finished: false,
    finishDelayTimer: 0,
  };
}

function addFeverCharge(
  state: CupBoardState,
  amount: number,
  _fxX: number,
  _fxY: number
): void {
  if (state.feverTimer > 0 || amount <= 0) return;
  state.feverCharge = Math.min(100, state.feverCharge + amount);
  if (state.feverCharge >= 100) {
    state.feverCharge = 0;
    state.feverTimer = state.feverDuration;
    state.feverCount += 1;
    state.boardShakeTimer = 0.28;
    sound.playFeverStart();
    addBurst(state, BOARD_WIDTH / 2, BOARD_HEIGHT * 0.48, '#fbbf24', 18);
    addBurst(state, BOARD_WIDTH / 2, BOARD_HEIGHT * 0.48, '#fb7185', 10);
    addFloatingText(
      state,
      BOARD_WIDTH / 2,
      BOARD_HEIGHT * 0.42,
      '✦ FEBRE DE BRASA! +1× URNAS',
      '#fde047',
      1.24
    );
  }
}

function triggerMapinguariQuake(state: CupBoardState, peg: Peg): void {
  for (const other of state.pegs) {
    const dx = other.x - peg.x;
    const dy = other.y - peg.y;
    if (dx * dx + dy * dy <= MAPINGUARI_QUAKE_RADIUS_SQ) {
      other.glowTimer = 0.45;
    }
  }
  state.pulseWaves.push({ x: peg.x, y: peg.y, radius: 10, maxRadius: 96, alpha: 0.9 });
  addFeverCharge(state, 18, peg.x, peg.y);
  addFloatingText(state, peg.x, peg.y - 20, 'ABALO SÍSMICO!', '#fbbf24', 1.08);
  sound.playGuardianOrb();
}

function triggerTupaOrbLightning(
  state: CupBoardState,
  originX: number,
  originY: number
): void {
  let p0: Peg | null = null;
  let d0 = Infinity;
  let p1: Peg | null = null;
  let d1 = Infinity;
  let p2: Peg | null = null;
  let d2 = Infinity;

  for (let i = 0; i < state.pegs.length; i++) {
    const p = state.pegs[i];
    const dx = p.x - originX;
    const dy = p.y - originY;
    const distSq = dx * dx + dy * dy;
    if (distSq <= TUPA_MIN_DIST_SQ) continue;
    if (distSq < d0) {
      p2 = p1;
      d2 = d1;
      p1 = p0;
      d1 = d0;
      p0 = p;
      d0 = distSq;
    } else if (distSq < d1) {
      p2 = p1;
      d2 = d1;
      p1 = p;
      d1 = distSq;
    } else if (distSq < d2) {
      p2 = p;
      d2 = distSq;
    }
  }

  const nearest: Peg[] = [];
  if (p0) nearest.push(p0);
  if (p1) nearest.push(p1);
  if (p2) nearest.push(p2);

  for (const peg of nearest) {
    peg.glowTimer = 0.45;
    state.lightningEffects.push({
      x1: originX,
      y1: originY,
      x2: peg.x,
      y2: peg.y,
      timer: 0.26,
      maxTimer: 0.26,
      color: '#22d3ee',
    });
    if (state.bonusGoldEarned < state.maxBonusGold) {
      const g = Math.min(2, state.maxBonusGold - state.bonusGoldEarned);
      state.bonusGoldEarned += g;
      addFloatingText(state, peg.x, peg.y - 10, `+${g} OURO`, '#67e8f9', 0.92);
    }
    addBurst(state, peg.x, peg.y, '#67e8f9', 4);
  }
  addFeverCharge(state, 15, originX, originY);
  addFloatingText(state, originX, originY - 18, 'ARCO DE TUPÃ!', '#67e8f9', 1.08);
  sound.playGuardianOrb();
}

export function computeAimPreviewPoints(state: CupBoardState): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  let x = state.gobletX;
  let y = 74;
  let vx = 0;
  let vy = 32;
  const dt = 0.025;
  let bounced = false;
  let postBounceSteps = 0;
  for (let i = 0; i < 26; i++) {
    vy += GRAVITY * dt;
    x += vx * dt;
    y += vy * dt;
    if (x < 26) {
      x = 26;
      vx = Math.abs(vx) * WALL_RESTITUTION;
    } else if (x > BOARD_WIDTH - 26) {
      x = BOARD_WIDTH - 26;
      vx = -Math.abs(vx) * WALL_RESTITUTION;
    }
    if (!bounced) {
      const pegRangeY = 6.5 + MAX_PEG_RADIUS;
      for (const peg of state.pegs) {
        if (peg.y < y - pegRangeY) continue;
        if (peg.y > y + pegRangeY) break;
        const dx = x - peg.x;
        const dy = y - peg.y;
        const minDist = 6.5 + peg.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist) {
          const dist = distSq > 0.0001 ? Math.sqrt(distSq) : 0.01;
          const nx = distSq > 0.0001 ? dx / dist : 0.28;
          const ny = distSq > 0.0001 ? dy / dist : -0.96;
          x = peg.x + nx * minDist;
          y = peg.y + ny * minDist;
          const dot = vx * nx + vy * ny;
          if (dot < 0) {
            vx = (vx - 2 * dot * nx) * PEG_RESTITUTION;
            vy = (vy - 2 * dot * ny) * PEG_RESTITUTION;
          }
          bounced = true;
          break;
        }
      }
    } else {
      postBounceSteps += 1;
    }
    if (i % 2 === 0 || bounced) {
      pts.push({ x, y });
    }
    if (y >= 340 || postBounceSteps >= 5) break;
  }
  return pts;
}

function advanceCupBounty(
  state: CupBoardState,
  event: CupBounty['id'],
  fxX: number,
  fxY: number
): void {
  const b = state.bounty;
  if (b.completed || b.id !== event) return;
  b.progress = Math.min(b.target, b.progress + 1);
  if (b.progress >= b.target) {
    b.completed = true;
    state.bonusUltCharge += b.rewardUltCharge;
    state.bonusGoldEarned += b.rewardGold;
    const rewardLabel =
      b.rewardGold > 0
        ? `✦ BOUNTY! +${b.rewardGold} OURO +${b.rewardUltCharge}% ULT`
        : `✦ BOUNTY! +${b.rewardUltCharge}% SUPREMO`;
    addBurst(state, fxX, fxY, '#fbbf24', 14);
    addFloatingText(state, Math.max(115, Math.min(BOARD_WIDTH - 115, fxX)), fxY - 22, rewardLabel, '#fde047', 1.12);
    sound.playEvolutionStinger();
  }
}

export function triggerChalicePulse(state: CupBoardState, originX?: number): boolean {
  if (
    !state.pouring ||
    state.finished ||
    state.pulseCharges <= 0 ||
    state.pulseCooldown > 0 ||
    state.balls.length === 0
  ) {
    return false;
  }

  state.pulseCharges -= 1;
  state.pulsesUsed += 1;
  state.pulseCooldown = 0.6;
  state.boardShakeTimer = 0.22;

  const cx = Math.max(60, Math.min(BOARD_WIDTH - 60, originX ?? state.gobletX));
  const cy = BOARD_HEIGHT * 0.56;
  state.pulseWaves.push({
    x: cx,
    y: cy,
    radius: 18,
    maxRadius: 230,
    alpha: 0.95,
  });

  for (const ball of state.balls) {
    ball.vy = Math.min(ball.vy, -140) - 210;
    const pullX = Math.max(-160, Math.min(160, (cx - ball.x) * 1.15));
    ball.vx = ball.vx * 0.55 + pullX;
  }

  sound.playChalicePulse();
  addBurst(state, cx, cy, '#fbbf24', 12);
  addFloatingText(state, cx, cy - 18, 'PULSO DO CÁLICE!', '#fde047', 1.18);
  return true;
}

function getBallProps(value: 1 | 5 | 10): { radius: number; hue: number } {
  if (value === 10) return { radius: 9.5, hue: 186 }; // Cristal de Quartzo (10x)
  if (value === 5) return { radius: 8.0, hue: 348 }; // Pepita de Rubi (5x)
  return { radius: 6.5, hue: 38 }; // Esfera de Ouro (1x)
}

function upgradeBallValue(ball: DropBall, newValue: 1 | 5 | 10): void {
  ball.value = newValue;
  const props = getBallProps(newValue);
  ball.radius = props.radius;
  ball.hue = props.hue + (Math.random() - 0.5) * 8;
}

function removeBallsAtIndices(balls: DropBall[], indices: number[]): void {
  if (indices.length === 0) return;
  const removed = new Set(indices);
  let write = 0;
  for (let read = 0; read < balls.length; read++) {
    if (!removed.has(read)) {
      if (write !== read) balls[write] = balls[read];
      write++;
    }
  }
  balls.length = write;
}

function spawnBall(
  state: CupBoardState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  value: 1 | 5 | 10 = 1,
  inheritedTriggered?: Set<number>,
  guardianOrb?: HeroId,
  removedIds?: Set<number>
): void {
  const activeCount = removedIds ? state.balls.length - removedIds.size : state.balls.length;
  if (activeCount >= HARD_ACTIVE_CAP) {
    state.collectedCount += value;
    return;
  }

  // Above soft cap, conserve exact ball value via 5x / 10x compression merges
  if (activeCount >= state.softActiveCap && value === 1) {
    const oneIndices: number[] = [];
    for (let i = 0; i < state.balls.length; i++) {
      const candidate = state.balls[i];
      if (removedIds && removedIds.has(candidate.id)) continue;
      if (candidate.value === 1) {
        oneIndices.push(i);
        if (oneIndices.length === 4) break;
      }
    }

    if (oneIndices.length === 4) {
      // Exact 1+1+1+1+1 = 5 conservation (Ruby Nugget)
      upgradeBallValue(state.balls[oneIndices[0]], 5);
      if (removedIds) {
        removedIds.add(state.balls[oneIndices[1]].id);
        removedIds.add(state.balls[oneIndices[2]].id);
        removedIds.add(state.balls[oneIndices[3]].id);
      } else {
        removeBallsAtIndices(state.balls, [oneIndices[1], oneIndices[2], oneIndices[3]]);
      }
      return;
    }

    // Fewer than 4 value===1 exist: compress two 5x balls into one 10x to free a slot cleanly
    const fiveIndices: number[] = [];
    for (let i = 0; i < state.balls.length; i++) {
      const candidate = state.balls[i];
      if (removedIds && removedIds.has(candidate.id)) continue;
      if (candidate.value === 5) {
        fiveIndices.push(i);
        if (fiveIndices.length === 2) break;
      }
    }

    if (fiveIndices.length === 2) {
      upgradeBallValue(state.balls[fiveIndices[0]], 10);
      if (removedIds) {
        removedIds.add(state.balls[fiveIndices[1]].id);
      } else {
        removeBallsAtIndices(state.balls, [fiveIndices[1]]);
      }
    }
  }

  const finalActiveCount = removedIds ? state.balls.length - removedIds.size : state.balls.length;
  if (finalActiveCount >= HARD_ACTIVE_CAP) {
    state.collectedCount += value;
    return;
  }

  const props = getBallProps(value);
  state.balls.push({
    id: state.nextId++,
    x,
    y,
    vx,
    vy,
    radius: props.radius,
    value,
    triggeredGateIds: inheritedTriggered ? new Set(inheritedTriggered) : new Set<number>(),
    hue: props.hue + (Math.random() - 0.5) * 8,
    trail: [],
    guardianOrb,
    guardianTriggered: false,
  });
}

function addBurst(state: CupBoardState, x: number, y: number, color: string, count = 6): void {
  const allowed = Math.min(count, MAX_CUP_PARTICLES - state.particles.length);
  if (allowed <= 0) return;
  for (let i = 0; i < allowed; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 45 + Math.random() * 120;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 2 + Math.random() * 2.6,
      color,
      alpha: 1,
      life: 0,
      maxLife: 0.35 + Math.random() * 0.25,
    });
  }
}

function addFloatingText(
  state: CupBoardState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1
): void {
  if (state.floatingTexts.length >= MAX_CUP_FLOATING_TEXTS) {
    state.floatingTexts.shift();
  }
  state.floatingTexts.push({
    id: state.nextId++,
    x,
    y,
    vy: -44,
    text,
    color,
    scale,
    life: 0,
    maxLife: 0.78,
  });
}

export function stepCupBoard(state: CupBoardState, dt: number): void {
  const clampedDt = Math.min(dt, 0.033);

  if (state.comboTimer > 0) {
    state.comboTimer -= clampedDt;
    if (state.comboTimer <= 0) state.comboCount = 0;
  }
  if (state.comboTextCooldown > 0) {
    state.comboTextCooldown = Math.max(0, state.comboTextCooldown - clampedDt);
  }
  if (state.pulseCooldown > 0) {
    state.pulseCooldown = Math.max(0, state.pulseCooldown - clampedDt);
  }
  if (state.feverTimer > 0) {
    state.feverTimer = Math.max(0, state.feverTimer - clampedDt);
  }
  if (state.feverBumperCooldown > 0) {
    state.feverBumperCooldown = Math.max(0, state.feverBumperCooldown - clampedDt);
  }
  for (let i = state.lightningEffects.length - 1; i >= 0; i--) {
    state.lightningEffects[i].timer -= clampedDt;
    if (state.lightningEffects[i].timer <= 0) {
      const last = state.lightningEffects.length - 1;
      state.lightningEffects[i] = state.lightningEffects[last];
      state.lightningEffects.pop();
    }
  }
  if (state.boardShakeTimer > 0) {
    state.boardShakeTimer = Math.max(0, state.boardShakeTimer - clampedDt);
  }
  for (let i = state.pulseWaves.length - 1; i >= 0; i--) {
    const wave = state.pulseWaves[i];
    wave.radius += 520 * clampedDt;
    wave.alpha = Math.max(0, 1 - wave.radius / wave.maxRadius);
    if (wave.radius >= wave.maxRadius) {
      const last = state.pulseWaves.length - 1;
      state.pulseWaves[i] = state.pulseWaves[last];
      state.pulseWaves.pop();
    }
  }

  for (const gate of state.gates) {
    if (gate.flashTimer > 0) gate.flashTimer = Math.max(0, gate.flashTimer - clampedDt);
    if (gate.moving) {
      gate.x += gate.speed * clampedDt;
      if (gate.x <= gate.minX) {
        gate.x = gate.minX;
        gate.speed = Math.abs(gate.speed);
      } else if (gate.x >= gate.maxX) {
        gate.x = gate.maxX;
        gate.speed = -Math.abs(gate.speed);
      }
    }
  }

  for (const peg of state.pegs) {
    if (peg.glowTimer > 0) peg.glowTimer = Math.max(0, peg.glowTimer - clampedDt);
    if (peg.specialCooldown > 0) {
      peg.specialCooldown = Math.max(0, peg.specialCooldown - clampedDt);
    }
  }

  for (const bucket of state.buckets) {
    if (bucket.flashTimer > 0) bucket.flashTimer = Math.max(0, bucket.flashTimer - clampedDt);
  }

  // Pouring from Golden Goblet
  if (state.pouring && state.ballsRemainingToPour > 0) {
    state.pourTimer -= clampedDt;
    const pourInterval = state.ballsRemainingToPour > 18 ? 0.045 : 0.08;
    while (state.pourTimer <= 0 && state.ballsRemainingToPour > 0) {
      state.ballsRemainingToPour -= 1;
      state.pouredCount += 1;
      state.pourTimer += pourInterval;
      const jitterX = (Math.random() - 0.5) * 18;
      const vx = (Math.random() - 0.5) * 56;
      const isGuardianOrb = state.pouredCount === 1 || (state.pouredCount - 1) % 8 === 0;
      const orbValue: 1 | 5 | 10 =
        isGuardianOrb && state.upgradeGuardianOrbToFive ? 5 : 1;
      spawnBall(
        state,
        state.gobletX + jitterX,
        74,
        vx,
        32,
        orbValue,
        undefined,
        isGuardianOrb ? state.heroId : undefined
      );
    }
  }

  const substeps = 2;
  const subDt = clampedDt / substeps;

  for (let s = 0; s < substeps; s++) {
    const removedIds = new Set<number>();
    const initialCount = state.balls.length;
    for (let i = 0; i < initialCount; i++) {
      const ball = state.balls[i];
      if (removedIds.has(ball.id)) continue;

      ball.vy += GRAVITY * subDt;
      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Iara's Guardian Orb gently pulls nearby spheres toward the central ×3 urn
      if (ball.guardianOrb === 'iara' && !ball.guardianTriggered && ball.y >= 350) {
        ball.guardianTriggered = true;
        const targetX = BOARD_WIDTH / 2;
        for (const other of state.balls) {
          if (removedIds.has(other.id)) continue;
          const dx = other.x - ball.x;
          const dy = other.y - ball.y;
          if (dx * dx + dy * dy <= GUARDIAN_PULL_RADIUS_SQ) {
            other.vx += Math.max(-180, Math.min(180, (targetX - other.x) * 1.45));
          }
        }
        state.pulseWaves.push({
          x: ball.x,
          y: ball.y,
          radius: 10,
          maxRadius: 112,
          alpha: 0.85,
        });
        addBurst(state, ball.x, ball.y, '#2dd4bf', 10);
        addFloatingText(state, ball.x, ball.y - 16, 'CORRENTE DA IARA!', '#5eead4', 1.06);
        sound.playGuardianOrb();
      } else if (ball.guardianOrb === 'saci_perere' && !ball.guardianTriggered && ball.y >= 260) {
        ball.guardianTriggered = true;
        let lifted = 0;
        for (const other of state.balls) {
          if (lifted >= 3) break;
          if (removedIds.has(other.id)) continue;
          const dx = other.x - ball.x;
          const dy = other.y - ball.y;
          if (dx * dx + dy * dy <= GUARDIAN_PULL_RADIUS_SQ) {
            other.vy = -Math.max(180, Math.abs(other.vy) + 140);
            lifted += 1;
          }
        }
        state.bonusGoldEarned += 6;
        addFeverCharge(state, 15, ball.x, ball.y);
        state.pulseWaves.push({
          x: ball.x,
          y: ball.y,
          radius: 10,
          maxRadius: 104,
          alpha: 0.9,
        });
        addBurst(state, ball.x, ball.y, '#facc15', 10);
        addFloatingText(state, ball.x, ball.y - 18, 'REDEMOINHO +6 OURO!', '#facc15', 1.08);
        sound.playGuardianOrb();
      }

      const leftWall = 20 + ball.radius;
      const rightWall = BOARD_WIDTH - 20 - ball.radius;
      if (ball.x < leftWall) {
        ball.x = leftWall;
        ball.vx = Math.abs(ball.vx) * WALL_RESTITUTION;
      } else if (ball.x > rightWall) {
        ball.x = rightWall;
        ball.vx = -Math.abs(ball.vx) * WALL_RESTITUTION;
      }

      // Peg & Ruby Bumper collisions (state.pegs is strictly ordered by y ascending)
      const pegRangeY = ball.radius + MAX_PEG_RADIUS;
      for (const peg of state.pegs) {
        if (peg.y < ball.y - pegRangeY) continue;
        if (peg.y > ball.y + pegRangeY) break;
        const dx = ball.x - peg.x;
        const dy = ball.y - peg.y;
        const minDist = ball.radius + peg.radius;
        const distSq = dx * dx + dy * dy;

        if (distSq < minDist * minDist) {
          const dist = distSq > 0.0001 ? Math.sqrt(distSq) : 0.01;
          const nx = distSq > 0.0001 ? dx / dist : Math.random() < 0.5 ? -0.35 : 0.35;
          const ny = distSq > 0.0001 ? dy / dist : -0.94;

          const overlap = minDist - dist;
          ball.x += nx * overlap;
          ball.y += ny * overlap;

          if (peg.isBumper) {
            ball.vx = nx * BUMPER_IMPULSE + (Math.random() - 0.5) * 50;
            ball.vy = Math.min(-180, ny * BUMPER_IMPULSE);
            peg.glowTimer = 0.35;
            sound.playBumper();
            addBurst(state, peg.x, peg.y, '#fb7185', 6);
            advanceCupBounty(state, 'hit_special_pegs', peg.x, peg.y);
            addFeverCharge(state, 18, peg.x, peg.y);
            if (state.feverTimer > 0 && state.feverBumperCooldown <= 0) {
              state.feverBumperCooldown = 0.6;
              spawnBall(
                state,
                peg.x + nx * 16,
                peg.y - 10,
                -ball.vx * 0.55,
                -150,
                1,
                ball.triggeredGateIds,
                undefined,
                removedIds
              );
              addFloatingText(state, peg.x, peg.y - 18, '+1 FEBRE!', '#fde047', 1.02);
            }
            if (ball.guardianOrb === 'mapinguari' && !ball.guardianTriggered) {
              ball.guardianTriggered = true;
              triggerMapinguariQuake(state, peg);
            } else if (ball.guardianOrb === 'tupa_guara' && !ball.guardianTriggered) {
              ball.guardianTriggered = true;
              triggerTupaOrbLightning(state, peg.x, peg.y);
            }
          } else {
            if (ball.guardianOrb === 'lobisomem' && !ball.guardianTriggered) {
              ball.guardianTriggered = true;
              ball.vy = Math.max(ball.vy, 210);
              addFeverCharge(state, 25, peg.x, peg.y);
              addBurst(state, peg.x, peg.y, '#fb7185', 10);
              addFloatingText(state, peg.x, peg.y - 18, 'GARRA LUNAR +25%!', '#fb7185', 1.06);
              sound.playGuardianOrb();
            } else if (ball.guardianOrb === 'mula_sem_cabeca' && !ball.guardianTriggered) {
              ball.guardianTriggered = true;
              if (peg.kind === 'normal') peg.kind = 'ember';
              peg.glowTimer = 0.5;
              addFeverCharge(state, 20, peg.x, peg.y);
              addBurst(state, peg.x, peg.y, '#fb923c', 11);
              addFloatingText(state, peg.x, peg.y - 18, 'GALOPE ÍGNEO +20%!', '#fb923c', 1.06);
              sound.playGuardianOrb();
            } else if (ball.guardianOrb === 'boto_cor_de_rosa' && !ball.guardianTriggered) {
              ball.guardianTriggered = true;
              state.bonusGoldEarned = Math.min(state.maxBonusGold, state.bonusGoldEarned + 8);
              spawnBall(state, peg.x + (nx >= 0 ? 12 : -12), peg.y - 8, -ball.vx * 0.65, -140, 1, ball.triggeredGateIds, undefined, removedIds);
              addBurst(state, peg.x, peg.y, '#f472b6', 10);
              addFloatingText(state, peg.x, peg.y - 18, 'ENCANTO +8 OURO +1!', '#f472b6', 1.06);
              sound.playGuardianOrb();
            } else if (ball.guardianOrb === 'vitoria_regia' && !ball.guardianTriggered) {
              ball.guardianTriggered = true;
              ball.vy = -Math.max(180, Math.abs(ball.vy) * 0.85);
              addFeverCharge(state, 18, peg.x, peg.y);
              spawnBall(state, peg.x - (nx >= 0 ? 10 : -10), peg.y - 10, ball.vx * 0.6, -155, 1, ball.triggeredGateIds, undefined, removedIds);
              addBurst(state, peg.x, peg.y, '#4ade80', 10);
              addFloatingText(state, peg.x, peg.y - 18, 'ESPINHO +18% +1!', '#4ade80', 1.06);
              sound.playGuardianOrb();
            } else {
              const dot = ball.vx * nx + ball.vy * ny;
              if (dot < 0) {
                ball.vx = (ball.vx - 2 * dot * nx) * PEG_RESTITUTION;
                ball.vy = (ball.vy - 2 * dot * ny) * PEG_RESTITUTION;
                ball.vx += (Math.random() - 0.5) * 26;
              }
              if (Math.abs(nx) < 0.08) {
                ball.vx += (Math.random() < 0.5 ? -1 : 1) * 22;
              }
            }
            peg.glowTimer = 0.25;
            if (ball.guardianOrb === 'curupira' && !ball.guardianTriggered && peg.kind === 'normal') {
              ball.guardianTriggered = true;
              peg.kind = 'ember';
              const neighbor = state.pegs.find((o) => {
                if (o.id === peg.id || o.kind !== 'normal') return false;
                const odx = o.x - peg.x;
                const ody = o.y - peg.y;
                return odx * odx + ody * ody <= CURUPIRA_NEIGHBOR_RADIUS_SQ;
              });
              if (neighbor) {
                neighbor.kind = 'ember';
                neighbor.glowTimer = 0.45;
              }
              ball.vx *= 1.12;
              addBurst(state, peg.x, peg.y, '#fb923c', 10);
              addFloatingText(state, peg.x, peg.y - 18, 'BRASA DO CURUPIRA!', '#fb923c', 1.05);
              sound.playGuardianOrb();
            }
            if (
              peg.kind === 'gold' &&
              peg.specialCooldown <= 0 &&
              state.bonusGoldEarned < state.maxBonusGold
            ) {
              peg.specialCooldown = 0.35;
              const goldGain = Math.min(
                state.maxBonusGold - state.bonusGoldEarned,
                state.chapterId >= 3 ? 3 : 2
              );
              state.bonusGoldEarned += goldGain;
              addBurst(state, peg.x, peg.y, '#fde047', 7);
              addFloatingText(state, peg.x, peg.y - 14, `+${goldGain} OURO`, '#fde047', 1.0);
              sound.playGoldPeg();
              advanceCupBounty(state, 'hit_special_pegs', peg.x, peg.y);
              addFeverCharge(state, 12, peg.x, peg.y);
              if (ball.guardianOrb === 'mapinguari' && !ball.guardianTriggered) {
                ball.guardianTriggered = true;
                triggerMapinguariQuake(state, peg);
              } else if (ball.guardianOrb === 'tupa_guara' && !ball.guardianTriggered) {
                ball.guardianTriggered = true;
                triggerTupaOrbLightning(state, peg.x, peg.y);
              }
            } else if (peg.kind === 'ember' && peg.specialCooldown <= 0) {
              peg.specialCooldown = 0.45;
              ball.vx *= 1.12;
              ball.vy = Math.min(ball.vy * 1.12, -110);
              addBurst(state, peg.x, peg.y, '#fb923c', 6);
              addFeverCharge(state, 12, peg.x, peg.y);
              if (ball.guardianOrb === 'mapinguari' && !ball.guardianTriggered) {
                ball.guardianTriggered = true;
                triggerMapinguariQuake(state, peg);
              } else if (ball.guardianOrb === 'tupa_guara' && !ball.guardianTriggered) {
                ball.guardianTriggered = true;
                triggerTupaOrbLightning(state, peg.x, peg.y);
              }
              if (ball.value === 1 && Math.random() < 0.35) {
                spawnBall(
                  state,
                  peg.x + (Math.random() - 0.5) * 10,
                  peg.y - 6,
                  -ball.vx * 0.65,
                  -135,
                  1,
                  ball.triggeredGateIds,
                  undefined,
                  removedIds
                );
                addFloatingText(state, peg.x, peg.y - 16, '+1 BRASA!', '#fb923c', 1.0);
                sound.playGateMultiply();
                advanceCupBounty(state, 'trigger_gates', ball.x, ball.y);
              } else {
                sound.playPegHit(1.35);
              }
            } else if (peg.kind === 'split' && peg.specialCooldown <= 0) {
              peg.specialCooldown = 0.6;
              spawnBall(
                state,
                peg.x + (Math.random() - 0.5) * 12,
                peg.y - 8,
                -ball.vx * 0.6,
                -150,
                1,
                ball.triggeredGateIds,
                undefined,
                removedIds
              );
              addBurst(state, peg.x, peg.y, '#22d3ee', 10);
              addFloatingText(state, peg.x, peg.y - 16, 'DIVISÃO +1!', '#22d3ee', 1.05);
              addFeverCharge(state, 10, peg.x, peg.y);
              advanceCupBounty(state, 'hit_special_pegs', peg.x, peg.y);
              sound.playGateMultiply();
            } else {
              sound.playPegHit(0.85 + (peg.y / BOARD_HEIGHT) * 0.65);
            }
          }
        }
      }

      // Multiplier gate triggers
      let ballMergedOut = false;
      for (const gate of state.gates) {
        if (ball.triggeredGateIds.has(gate.id)) continue;
        const halfW = gate.width / 2;
        const halfH = gate.height / 2;

        if (
          ball.x >= gate.x - halfW &&
          ball.x <= gate.x + halfW &&
          ball.y >= gate.y - halfH &&
          ball.y <= gate.y + halfH
        ) {
          ball.triggeredGateIds.add(gate.id);
          gate.flashTimer = 0.32;
          state.comboCount += 1;
          state.comboTimer = 1.6;
          state.maxComboCount = Math.max(state.maxComboCount, state.comboCount);
          sound.playGateMultiply();
          advanceCupBounty(state, 'trigger_gates', ball.x, ball.y);
          addFeverCharge(state, 14, ball.x, ball.y);

          const cucaBonus = ball.guardianOrb === 'cuca' && !ball.guardianTriggered ? 1 : 0;
          if (cucaBonus > 0) {
            ball.guardianTriggered = true;
            addFloatingText(state, ball.x, gate.y - 30, '+1 ESPORO!', '#a3e635', 1.08);
            sound.playGuardianOrb();
          } else if (ball.guardianOrb === 'tupa_guara' && !ball.guardianTriggered) {
            ball.guardianTriggered = true;
            triggerTupaOrbLightning(state, ball.x, ball.y);
          }

          const extraToSpawn = (gate.type === 'multiply' ? gate.value - 1 : gate.value) + cucaBonus;
          const label = gate.type === 'multiply' ? `×${gate.value}` : `+${gate.value}`;
          addFloatingText(state, gate.x, gate.y - 16, label, '#67e8f9', 1.15);
          addBurst(state, ball.x, ball.y, '#38bdf8', 7);

          const spawnValue = ball.value;
          const baseX = ball.x;
          const baseY = ball.y;
          const baseVx = ball.vx;
          const baseVy = ball.vy;
          const inherited = new Set(ball.triggeredGateIds);

          for (let k = 0; k < extraToSpawn; k++) {
            const spreadVx = (k - (extraToSpawn - 1) / 2) * 52 + (Math.random() - 0.5) * 30;
            spawnBall(
              state,
              baseX + (Math.random() - 0.5) * 8,
              baseY + 4,
              baseVx * 0.5 + spreadVx,
              Math.max(95, baseVy * 0.85),
              spawnValue,
              inherited,
              undefined,
              removedIds
            );
          }

          if (removedIds.has(ball.id)) {
            ballMergedOut = true;
            break;
          }
        }
      }

      if (ballMergedOut) continue;

      // Bottom Collector Buckets
      if (ball.y >= COLLECTOR_Y) {
        const bucket =
          state.buckets.find(
            (b) => ball.x >= b.x - b.width / 2 && ball.x <= b.x + b.width / 2
          ) ?? state.buckets[2];
        bucket.flashTimer = 0.24;

        const effectiveMult = bucket.multiplier + (state.feverTimer > 0 ? 1 : 0);
        const gained = ball.value * effectiveMult;
        if (bucket.multiplier >= 3) {
          advanceCupBounty(state, 'hit_x3', ball.x, COLLECTOR_Y - 12);
        }
        // Runic Combo Reward: landing during an active gate combo grants bonus spheres
        const comboBonus = state.comboCount >= 3 ? Math.min(4, state.comboCount - 2) : 0;
        if (comboBonus > 0) {
          addFeverCharge(state, 6, ball.x, COLLECTOR_Y);
        }
        state.collectedCount += gained + comboBonus;
        addBurst(
          state,
          ball.x,
          COLLECTOR_Y - 4,
          bucket.multiplier >= 3 ? '#fbbf24' : '#38bdf8',
          4
        );
        if (comboBonus > 0) {
          if (state.comboTextCooldown <= 0) {
            state.comboTextCooldown = 0.22;
            addFloatingText(
              state,
              ball.x,
              COLLECTOR_Y - 14,
              `+${gained} (+${comboBonus} COMBO)`,
              '#fbbf24',
              1.02
            );
            sound.playPegHit(1.45 + Math.min(0.5, comboBonus * 0.05));
          }
        } else if (gained >= 3) {
          addFloatingText(state, ball.x, COLLECTOR_Y - 14, `+${gained}`, '#fde047', 1);
        }
        removedIds.add(ball.id);
      }
    }

    if (removedIds.size > 0) {
      let write = 0;
      for (let read = 0; read < state.balls.length; read++) {
        const candidate = state.balls[read];
        if (!removedIds.has(candidate.id)) {
          if (write !== read) state.balls[write] = candidate;
          write++;
        }
      }
      state.balls.length = write;
    }
  }

  for (const ball of state.balls) {
    if (ball.trail.length < 5) {
      ball.trail.push({ x: ball.x, y: ball.y });
    } else {
      const recycled = ball.trail[0];
      for (let t = 0; t < 4; t++) ball.trail[t] = ball.trail[t + 1];
      recycled.x = ball.x;
      recycled.y = ball.y;
      ball.trail[4] = recycled;
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life += clampedDt;
    if (p.life >= p.maxLife) {
      const last = state.particles.length - 1;
      state.particles[i] = state.particles[last];
      state.particles.pop();
      continue;
    }
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.vy += 260 * clampedDt;
    p.alpha = 1 - p.life / p.maxLife;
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

  if (state.pouring && state.ballsRemainingToPour === 0 && state.balls.length === 0) {
    state.finishDelayTimer += clampedDt;
    if (state.finishDelayTimer >= 0.45) {
      state.finished = true;
    }
  }
}

export function advancePourAutoFast(
  elapsed: number,
  rawDt: number,
  pouring: boolean,
  fastForward: boolean,
  autoFastDone: boolean,
  paused: boolean
): { nextElapsed: number; triggerAutoFast: boolean } {
  if (paused || !pouring || fastForward || autoFastDone) {
    return { nextElapsed: elapsed, triggerAutoFast: false };
  }
  const safeDt = Number.isFinite(rawDt) && rawDt > 0 ? rawDt : 0;
  const nextElapsed = elapsed + safeDt;
  return {
    nextElapsed,
    triggerAutoFast: nextElapsed >= 10,
  };
}
