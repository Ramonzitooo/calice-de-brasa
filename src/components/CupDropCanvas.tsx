import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { useMetaStore } from '../game/metaStore';
import { Coins, FastForward, Pause, Play, Sparkles, Waves } from 'lucide-react';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  COLLECTOR_Y,
  GUARDIAN_ORB_META,
  advancePourAutoFast,
  computeAimPreviewPoints,
  createCupBoard,
  stepCupBoard,
  triggerChalicePulse,
  type CupBoardState,
} from '../game/physics';
import { useGamepadActions } from '../game/gamepad';
import { getCachedImage } from '../game/sprites';
import { DEFAULT_KEYBINDS, formatKeyCode } from '../game/storage';
import type { ChapterId, HeroId, KeybindConfig } from '../game/types';
import { PixelPanel } from './PixelUI';

interface CupDropCanvasProps {
  initialBalls: number;
  wave: number;
  chapterId: ChapterId;
  heroId?: HeroId;
  gateBonusValue: number;
  chaliceSynergyActive: boolean;
  colorblindMode?: boolean;
  autoPauseOnBlur?: boolean;
  keybinds?: KeybindConfig;
  externalPaused?: boolean;
  extraPulseCharges?: number;
  startFeverCharge?: number;
  feverDurationBonus?: number;
  upgradeGuardianOrbToFive?: boolean;
  onComplete: (
    collectedBalls: number,
    bonusGold: number,
    pulsesUsed: number,
    bonusUltCharge: number
  ) => void;
}

interface PixelSprites {
  pegIdle: HTMLCanvasElement;
  pegGlow: HTMLCanvasElement;
  goldPegIdle: HTMLCanvasElement;
  goldPegGlow: HTMLCanvasElement;
  emberPegIdle: HTMLCanvasElement;
  emberPegGlow: HTMLCanvasElement;
  splitPegIdle: HTMLCanvasElement;
  splitPegGlow: HTMLCanvasElement;
  bumperIdle: HTMLCanvasElement;
  bumperGlow: HTMLCanvasElement;
  ball1: HTMLCanvasElement;
  ball5: HTMLCanvasElement;
  ball10: HTMLCanvasElement;
  urnJade: HTMLCanvasElement;
  urnTerracotta: HTMLCanvasElement;
  urnGold: HTMLCanvasElement;
  gateCapGold: HTMLCanvasElement;
  gateCapJade: HTMLCanvasElement;
  flameA: HTMLCanvasElement;
  flameB: HTMLCanvasElement;
  ball1DataUrl: string;
  ball5DataUrl: string;
  ball10DataUrl: string;
  goldPegDataUrl: string;
  emberPegDataUrl: string;
}

function buildSpriteFromGrid(
  rows: string[],
  palette: Record<string, string>
): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0]?.length ?? 1;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || !ch) continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

const PEG_GRID = [
  '....ooooo....',
  '..oodhhddoo..',
  '.oddbhhhbbdo.',
  '.odbbgggbbdo.',
  'odbbgGGGgbbdo',
  'odbgGWWWGgbdo',
  'odbgWWWWWgbdo',
  'odbgGWWWGgbdo',
  'odbbgGGGgbbdo',
  '.odbbgggbbdo.',
  '.oddbbbbbddo.',
  '..oodddddoo..',
  '....ooooo....',
];

const BUMPER_GRID = [
  '......ooooooooo......',
  '....oooddGGGddooo....',
  '...ooddrrrrrrrddoo...',
  '..odGrrrrrrrrrrrGdo..',
  '.oddrRRRRRRRRRRRddo..',
  '.odRrRRRRppprRRRrrdo.',
  'odGrrRRRpppppRRRrrGdo',
  'odrRRRRppyWypRRRRrrdo',
  'odrRRRppyWWWypRRRrrdo',
  'odGrrRppWWWWWppRrrGdo',
  'odrRRRppWWWWWppRRRRdo',
  'odGrrRppWWWWWppRrrGdo',
  'odrRRRppyWWWypRRRrrdo',
  'odrRRRRppyWypRRRRrrdo',
  'odGrrRRRpppppRRRrrGdo',
  '.odRrRRRRppprRRRrrdo.',
  '.oddrRRRRRRRRRRRddo..',
  '..odGrrrrrrrrrrrGdo..',
  '...ooddrrrrrrrddoo...',
  '....oooddGGGddooo....',
  '......ooooooooo......',
];

// 1x: Semente de Guaraná Dourada / Brasa Ancestral
const BALL1_GRID = [
  '....ooooo....',
  '..oohhhggoo..',
  '.ohWWWWgbbgo.',
  '.ohWWGGGggbo.',
  'ohWGggggggbbo',
  'ohGGggggggbbo',
  'oggGGGGggggbo',
  'obgggggggbbdo',
  'obbgggggbbbdo',
  '.obbbggbbbdo.',
  '.odbbbbbbddo.',
  '..oodddddoo..',
  '....ooooo....',
];

// 5x: Pepita de Rubi Lapidada
const BALL5_GRID = [
  '.....ooooooo.....',
  '...oohhhRRRRoo...',
  '..ohWWWWrrrrRRo..',
  '.ohWWppprrrrrRRo.',
  '.ohWppRRRRrrrrRo.',
  'ohppRRRRRRRRrrrRo',
  'ohpRRRRRRRRRRrrRo',
  'orrRRRRRRRRRRrrdo',
  'orrRRRRRRRRRrrrdo',
  'orrrRRRRRRRrrrrdo',
  'odrrrRRRRRrrrrddo',
  '.odrrrrrrrrrrddo.',
  '.odddrrrrrrdddo..',
  '..oodddrrrdddoo..',
  '...ooodddddooo...',
  '.....ooooooo.....',
  '.................',
];

// 10x: Cristal de Quartzo Ancestral
const BALL10_GRID = [
  '.......ooooo.......',
  '.....oohWWWhoo.....',
  '....ohWWcccWWho....',
  '...ohWccCCCCcWho...',
  '..ohWcCCCCCCCCcdo..',
  '.ohWcCCCWWWWCCcCdo.',
  '.oWccCCWWWWWWCCcdo.',
  'ohWccCCWWWWWWCCccdo',
  'ohcccCCWWWWWWCCccdo',
  'odcccCCCWWWWCCCccdo',
  'odccccCCCCCCCCcccdo',
  '.odccccCCCCCCcccdo.',
  '.odddcccCCCCcccddo.',
  '..ooddccccccccddo..',
  '...ooddccccccddo...',
  '....ooddccccddo....',
  '.....oodddddoo.....',
  '.......ooooo.......',
  '...................',
];

// 28x20 Marajoara Ceramic Urn
const URN_GRID = [
  '....oooooooooooooooooooo....',
  '..oohhhhhhhhhhhhhhhhhhhhoo..',
  '..oobbbbbbbbbbbbbbbbbbbboo..',
  '....oobbbbbbbbbbbbbbbboo....',
  '...oooddggggggggggggddooo...',
  '.oohbbdgGGGGGGGGGGGGgdhhhoo.',
  'ohbbbodggggggggggggggdobbbho',
  'obbboodbbbbbbbbbbbbbbdoobbbo',
  'obbdoodbbgGbbbgGbbgbbdoobbbo',
  '.oooddbbgGGbbgGGbbgGGbbdooo.',
  '...oodbbggggggggggggbbdoo...',
  '...oodbbbbbbbbbbbbbbbbdoo...',
  '...oodbbddggddggddggbbdoo...',
  '...oodbbddGGddGGddGGbbdoo...',
  '...oodbbbbbbbbbbbbbbbbdoo...',
  '....ooddddddddddddddddoo....',
  '....ooddddddddddddddddoo....',
  '.....ooddddddddddddddoo.....',
  '......oooooooooooooooo......',
  '............................',
];

// 10x22 Carved Obsidian Runic Endcap
const GATE_CAP_GRID = [
  '..oooooo..',
  '.oGGGGGGoo',
  'oGggggggGo',
  'oGooooooGo',
  'odbbbbbbdo',
  'odbgGGgbdo',
  'odbbbbbbdo',
  'odddggdddo',
  'odbbbbbbdo',
  'odbgGGgbdo',
  'odbbbbbbdo',
  'odddggdddo',
  'odbbbbbbdo',
  'odbgGGgbdo',
  'odbbbbbbdo',
  'odddggdddo',
  'odbbbbbbdo',
  'odbgGGgbdo',
  'oGooooooGo',
  'oGggggggGo',
  '.oGGGGGGoo',
  '..oooooo..',
];

const FLAME_A_GRID = [
  '....o...',
  '...oy...',
  '..oyWo..',
  '..oWyo..',
  '.ooWyyo.',
  '.orWWyo.',
  'orryWyyo',
  'orrryyro',
  '.orrryo.',
  '..oooo..',
];

const FLAME_B_GRID = [
  '...o....',
  '..oy....',
  '..oyWo..',
  '.ooWyo..',
  '.orWyyo.',
  '.orWWro.',
  'orryWyyo',
  'orryyyro',
  '.orrryo.',
  '..oooo..',
];

let cachedSprites: PixelSprites | null = null;

function getPixelSprites(): PixelSprites | null {
  if (typeof document === 'undefined') return null;
  if (cachedSprites) return cachedSprites;

  const pegIdle = buildSpriteFromGrid(PEG_GRID, {
    o: '#1a0e07',
    d: '#451a03',
    b: '#78350f',
    h: '#9a4a12',
    g: '#d97706',
    G: '#fbbf24',
    W: '#fef08a',
  });

  const pegGlow = buildSpriteFromGrid(PEG_GRID, {
    o: '#451a03',
    d: '#92400e',
    b: '#d97706',
    h: '#f59e0b',
    g: '#fbbf24',
    G: '#fef08a',
    W: '#ffffff',
  });

  const goldPegIdle = buildSpriteFromGrid(PEG_GRID, {
    o: '#291502',
    d: '#854d0e',
    b: '#ca8a04',
    h: '#eab308',
    g: '#facc15',
    G: '#fef08a',
    W: '#ffffff',
  });

  const goldPegGlow = buildSpriteFromGrid(PEG_GRID, {
    o: '#713f12',
    d: '#ca8a04',
    b: '#eab308',
    h: '#fde047',
    g: '#fef08a',
    G: '#fef9c3',
    W: '#ffffff',
  });

  const emberPegIdle = buildSpriteFromGrid(PEG_GRID, {
    o: '#2c0704',
    d: '#7c2d12',
    b: '#c2410c',
    h: '#ea580c',
    g: '#f97316',
    G: '#fde047',
    W: '#fff7ed',
  });

  const emberPegGlow = buildSpriteFromGrid(PEG_GRID, {
    o: '#7c2d12',
    d: '#c2410c',
    b: '#f97316',
    h: '#fb923c',
    g: '#fde047',
    G: '#fef9c3',
    W: '#ffffff',
  });

  const splitPegIdle = buildSpriteFromGrid(PEG_GRID, {
    o: '#032a33',
    d: '#0e7490',
    b: '#0891b2',
    h: '#06b6d4',
    g: '#22d3ee',
    G: '#a5f3fc',
    W: '#ffffff',
  });

  const splitPegGlow = buildSpriteFromGrid(PEG_GRID, {
    o: '#0e7490',
    d: '#0891b2',
    b: '#06b6d4',
    h: '#22d3ee',
    g: '#67e8f9',
    G: '#cffafe',
    W: '#ffffff',
  });

  const bumperIdle = buildSpriteFromGrid(BUMPER_GRID, {
    o: '#1a060b',
    d: '#4c0519',
    r: '#9f1239',
    R: '#e11d48',
    p: '#fb7185',
    g: '#d97706',
    G: '#fbbf24',
    y: '#fde047',
    W: '#ffffff',
  });

  const bumperGlow = buildSpriteFromGrid(BUMPER_GRID, {
    o: '#450a0a',
    d: '#881337',
    r: '#e11d48',
    R: '#fb7185',
    p: '#fecdd3',
    g: '#fbbf24',
    G: '#fef08a',
    y: '#fef9c3',
    W: '#ffffff',
  });

  const ball1 = buildSpriteFromGrid(BALL1_GRID, {
    o: '#291204',
    d: '#78350f',
    b: '#b45309',
    g: '#f59e0b',
    G: '#fbbf24',
    h: '#fde047',
    W: '#ffffff',
  });

  const ball5 = buildSpriteFromGrid(BALL5_GRID, {
    o: '#2e0310',
    d: '#881337',
    r: '#be123c',
    R: '#f43f5e',
    p: '#fda4af',
    h: '#ffe4e6',
    W: '#ffffff',
  });

  const ball10 = buildSpriteFromGrid(BALL10_GRID, {
    o: '#042f3c',
    d: '#0e7490',
    c: '#06b6d4',
    C: '#67e8f9',
    h: '#cffafe',
    W: '#ffffff',
  });

  const urnJade = buildSpriteFromGrid(URN_GRID, {
    o: '#041f24',
    d: '#083344',
    b: '#0f766e',
    h: '#14b8a6',
    g: '#2dd4bf',
    G: '#99f6e4',
  });

  const urnTerracotta = buildSpriteFromGrid(URN_GRID, {
    o: '#1c0c06',
    d: '#431407',
    b: '#7c2d12',
    h: '#9a3412',
    g: '#c2410c',
    G: '#f59e0b',
  });

  const urnGold = buildSpriteFromGrid(URN_GRID, {
    o: '#241103',
    d: '#78350f',
    b: '#b45309',
    h: '#d97706',
    g: '#f59e0b',
    G: '#fef08a',
  });

  const gateCapGold = buildSpriteFromGrid(GATE_CAP_GRID, {
    o: '#090d16',
    d: '#1e293b',
    b: '#334155',
    g: '#d97706',
    G: '#fbbf24',
  });

  const gateCapJade = buildSpriteFromGrid(GATE_CAP_GRID, {
    o: '#090d16',
    d: '#132a26',
    b: '#1f4942',
    g: '#10b981',
    G: '#6ee7b7',
  });

  const flamePalette = {
    o: '#450a0a',
    r: '#ea580c',
    y: '#facc15',
    W: '#fef9c3',
  };
  const flameA = buildSpriteFromGrid(FLAME_A_GRID, flamePalette);
  const flameB = buildSpriteFromGrid(FLAME_B_GRID, flamePalette);

  cachedSprites = {
    pegIdle,
    pegGlow,
    goldPegIdle,
    goldPegGlow,
    emberPegIdle,
    emberPegGlow,
    splitPegIdle,
    splitPegGlow,
    bumperIdle,
    bumperGlow,
    ball1,
    ball5,
    ball10,
    urnJade,
    urnTerracotta,
    urnGold,
    gateCapGold,
    gateCapJade,
    flameA,
    flameB,
    ball1DataUrl: ball1.toDataURL(),
    ball5DataUrl: ball5.toDataURL(),
    ball10DataUrl: ball10.toDataURL(),
    goldPegDataUrl: goldPegIdle.toDataURL(),
    emberPegDataUrl: emberPegIdle.toDataURL(),
  };
  return cachedSprites;
}

export function CupDropCanvas({
  initialBalls,
  wave,
  chapterId,
  heroId = 'mapinguari',
  gateBonusValue,
  chaliceSynergyActive,
  colorblindMode = false,
  autoPauseOnBlur = true,
  keybinds = DEFAULT_KEYBINDS,
  externalPaused = false,
  extraPulseCharges = 0,
  startFeverCharge = 0,
  feverDurationBonus = 0,
  upgradeGuardianOrbToFive = false,
  onComplete,
}: CupDropCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardSizeRef = useRef({ w: BOARD_WIDTH, h: BOARD_HEIGHT });
  const [boardSize, setBoardSize] = useState({ w: BOARD_WIDTH, h: BOARD_HEIGHT });
  const stateRef = useRef<CupBoardState | null>(null);
  const fastForwardRef = useRef(false);
  const pourElapsedRef = useRef(0);
  const autoFastDoneRef = useRef(false);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const completedRef = useRef(false);
  const pausedRef = useRef(externalPaused);
  const cbRef = useRef(colorblindMode);
  cbRef.current = colorblindMode;
  const autoPauseRef = useRef(autoPauseOnBlur);
  autoPauseRef.current = autoPauseOnBlur;
  const keybindsRef = useRef(keybinds);
  keybindsRef.current = keybinds;
  const onCompleteRef = useRef(onComplete);

  const [fastForward, setFastForward] = useState(false);
  const [autoFastTriggered, setAutoFastTriggered] = useState(false);
  const [selfPaused, setSelfPaused] = useState(false);
  const [hud, setHud] = useState({
    pouring: false,
    remainingToPour: initialBalls,
    activeBalls: 0,
    collected: 0,
    bonusGold: 0,
    bonusUltCharge: 0,
    bountyLabel: '',
    bountyProgress: 0,
    bountyTarget: 1,
    bountyDone: false,
    bountyRewardText: '',
    pulseCharges: (chaliceSynergyActive ? 2 : 1) + Math.max(0, extraPulseCharges),
    maxPulseCharges: (chaliceSynergyActive ? 2 : 1) + Math.max(0, extraPulseCharges),
    layoutName: '',
    combo: 0,
    maxCombo: 0,
    feverCharge: 0,
    feverActive: false,
    feverRemaining: 0,
    feverCount: 0,
  });

  // Keep the Cálice board sized to the largest crisp 540:640 fit inside the stage
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = (rectW: number, rectH: number) => {
      if (rectW <= 0 || rectH <= 0) return;
      const availW = Math.max(260, rectW - 8);
      const availH = Math.max(320, rectH - 4);
      const scale = Math.min(availW / BOARD_WIDTH, availH / BOARD_HEIGHT);
      const nextW = Math.max(260, Math.floor(BOARD_WIDTH * scale));
      const nextH = Math.max(308, Math.floor(BOARD_HEIGHT * scale));
      const prev = boardSizeRef.current;
      if (Math.abs(nextW - prev.w) >= 2 || Math.abs(nextH - prev.h) >= 2) {
        boardSizeRef.current = { w: nextW, h: nextH };
        setBoardSize({ w: nextW, h: nextH });
      }
    };

    const initialRect = el.getBoundingClientRect();
    updateSize(initialRect.width, initialRect.height);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-pause when the tab/window loses focus mid-drop
  useEffect(() => {
    const onVisibilityChange = () => {
      if (autoPauseRef.current && document.visibilityState === 'hidden') {
        setSelfPaused(true);
      }
    };
    const onBlur = () => {
      if (autoPauseRef.current) {
        setSelfPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    pausedRef.current = externalPaused || selfPaused;
    if (externalPaused || selfPaused) {
      keysRef.current.left = false;
      keysRef.current.right = false;
    }
  }, [externalPaused, selfPaused]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const triggerPour = useCallback(() => {
    if (pausedRef.current) return;
    const st = stateRef.current;
    if (!st || st.pouring) return;
    st.pouring = true;
    setHud((prev) => ({ ...prev, pouring: true }));
  }, []);

  const triggerPulse = useCallback((originX?: number) => {
    if (pausedRef.current) return;
    const st = stateRef.current;
    if (!st) return;
    if (triggerChalicePulse(st, originX)) {
      setHud((prev) => ({
        ...prev,
        pulseCharges: st.pulseCharges,
        maxPulseCharges: st.maxPulseCharges,
        bonusGold: st.bonusGoldEarned,
        layoutName: st.layoutName,
      }));
    }
  }, []);

  const toggleFastForward = useCallback(() => {
    if (pausedRef.current) return;
    setAutoFastTriggered(false);
    autoFastDoneRef.current = true;
    setFastForward((prev) => {
      const next = !prev;
      fastForwardRef.current = next;
      return next;
    });
  }, []);

  useGamepadActions(
    {
      onMoveAxis: (dir) => {
        const st = stateRef.current;
        if (!st || pausedRef.current) return;
        st.gobletX = Math.max(54, Math.min(BOARD_WIDTH - 54, st.gobletX + dir * 40));
      },
      onConfirm: () => {
        const st = stateRef.current;
        if (!st || pausedRef.current) return;
        if (st.pouring) triggerPulse(st.gobletX);
        else triggerPour();
      },
      onSpecial: () => {
        const st = stateRef.current;
        if (st?.pouring && !pausedRef.current) triggerPulse(st.gobletX);
      },
      onToggleSpeed: toggleFastForward,
      onPause: () => {
        if (!externalPaused) setSelfPaused((prev) => !prev);
      },
    },
    !externalPaused
  );

  useEffect(() => {
    const isLeft = (e: KeyboardEvent) =>
      e.code === keybindsRef.current.moveLeft || e.key === 'ArrowLeft';
    const isRight = (e: KeyboardEvent) =>
      e.code === keybindsRef.current.moveRight || e.key === 'ArrowRight';
    const isPour = (e: KeyboardEvent) =>
      e.code === keybindsRef.current.dodge || e.key === ' ' || e.key === 'Enter';
    const isPulse = (e: KeyboardEvent) => e.code === keybindsRef.current.ultimate;
    const isPauseKey = (e: KeyboardEvent) => e.code === keybindsRef.current.pause;

    const onKeyDown = (e: KeyboardEvent) => {
      if (isPauseKey(e)) {
        e.preventDefault();
        setSelfPaused((prev) => !prev);
        return;
      }
      if (pausedRef.current) return;
      if (isLeft(e)) {
        keysRef.current.left = true;
      } else if (isRight(e)) {
        keysRef.current.right = true;
      } else if (isPulse(e)) {
        e.preventDefault();
        if (stateRef.current?.pouring) {
          triggerPulse(stateRef.current.gobletX);
        }
      } else if (isPour(e)) {
        e.preventDefault();
        if (stateRef.current?.pouring) {
          triggerPulse(stateRef.current.gobletX);
        } else {
          triggerPour();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (isLeft(e)) {
        keysRef.current.left = false;
      } else if (isRight(e)) {
        keysRef.current.right = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerPour, triggerPulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = createCupBoard(
      initialBalls,
      wave,
      gateBonusValue,
      chaliceSynergyActive,
      chapterId,
      extraPulseCharges,
      heroId,
      {
        startFeverCharge,
        feverDurationBonus,
        upgradeGuardianOrbToFive,
      }
    );
    stateRef.current = state;
    fastForwardRef.current = false;
    pourElapsedRef.current = 0;
    autoFastDoneRef.current = false;
    setFastForward(false);
    setAutoFastTriggered(false);
    completedRef.current = false;
    setSelfPaused(false);
    setHud({
      pouring: false,
      remainingToPour: state.ballsRemainingToPour,
      activeBalls: 0,
      collected: 0,
      bonusGold: 0,
      bonusUltCharge: 0,
      bountyLabel: state.bounty.label,
      bountyProgress: state.bounty.progress,
      bountyTarget: state.bounty.target,
      bountyDone: state.bounty.completed,
      bountyRewardText:
        state.bounty.rewardGold > 0
          ? `+${state.bounty.rewardGold} Ouro • +${state.bounty.rewardUltCharge}% Ult`
          : `+${state.bounty.rewardUltCharge}% Supremo`,
      pulseCharges: state.pulseCharges,
      maxPulseCharges: state.maxPulseCharges,
      layoutName: state.layoutName,
      combo: 0,
      maxCombo: 0,
      feverCharge: state.feverCharge,
      feverActive: false,
      feverRemaining: 0,
      feverCount: 0,
    });

    const activeSprites = getPixelSprites();
    const bgCacheCanvas = document.createElement('canvas');
    let bgCacheKey = '';
    let animId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const render = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current) {
        const moveSpeed = 320;
        if (keysRef.current.left) state.gobletX -= moveSpeed * rawDt;
        if (keysRef.current.right) state.gobletX += moveSpeed * rawDt;
        state.gobletX = Math.max(54, Math.min(BOARD_WIDTH - 54, state.gobletX));

        const autoStep = advancePourAutoFast(
          pourElapsedRef.current,
          rawDt,
          state.pouring,
          fastForwardRef.current,
          autoFastDoneRef.current,
          pausedRef.current
        );
        pourElapsedRef.current = autoStep.nextElapsed;
        if (autoStep.triggerAutoFast) {
          fastForwardRef.current = true;
          autoFastDoneRef.current = true;
          setFastForward(true);
          setAutoFastTriggered(true);
        }

        const steps = fastForwardRef.current ? 4 : 1;
        for (let i = 0; i < steps; i++) {
          stepCupBoard(state, rawDt);
        }

        hudTimer += rawDt;
        if (hudTimer >= 0.06) {
          hudTimer = 0;
          const nextRewardText =
            state.bounty.rewardGold > 0
              ? `+${state.bounty.rewardGold} Ouro • +${state.bounty.rewardUltCharge}% Ult`
              : `+${state.bounty.rewardUltCharge}% Supremo`;
          const nextFeverCharge = Math.round(state.feverCharge);
          const nextFeverActive = state.feverTimer > 0;
          const nextFeverRemaining = Number(state.feverTimer.toFixed(1));
          setHud((prev) => {
            if (
              prev.pouring === state.pouring &&
              prev.remainingToPour === state.ballsRemainingToPour &&
              prev.activeBalls === state.balls.length &&
              prev.collected === state.collectedCount &&
              prev.bonusGold === state.bonusGoldEarned &&
              prev.bonusUltCharge === state.bonusUltCharge &&
              prev.bountyLabel === state.bounty.label &&
              prev.bountyProgress === state.bounty.progress &&
              prev.bountyTarget === state.bounty.target &&
              prev.bountyDone === state.bounty.completed &&
              prev.bountyRewardText === nextRewardText &&
              prev.pulseCharges === state.pulseCharges &&
              prev.maxPulseCharges === state.maxPulseCharges &&
              prev.layoutName === state.layoutName &&
              prev.combo === state.comboCount &&
              prev.maxCombo === state.maxComboCount &&
              prev.feverCharge === nextFeverCharge &&
              prev.feverActive === nextFeverActive &&
              prev.feverRemaining === nextFeverRemaining &&
              prev.feverCount === state.feverCount
            ) {
              return prev;
            }
            return {
              pouring: state.pouring,
              remainingToPour: state.ballsRemainingToPour,
              activeBalls: state.balls.length,
              collected: state.collectedCount,
              bonusGold: state.bonusGoldEarned,
              bonusUltCharge: state.bonusUltCharge,
              bountyLabel: state.bounty.label,
              bountyProgress: state.bounty.progress,
              bountyTarget: state.bounty.target,
              bountyDone: state.bounty.completed,
              bountyRewardText: nextRewardText,
              pulseCharges: state.pulseCharges,
              maxPulseCharges: state.maxPulseCharges,
              layoutName: state.layoutName,
              combo: state.comboCount,
              maxCombo: state.maxComboCount,
              feverCharge: nextFeverCharge,
              feverActive: nextFeverActive,
              feverRemaining: nextFeverRemaining,
              feverCount: state.feverCount,
            };
          });
        }

        if (!completedRef.current && state.finished) {
          completedRef.current = true;
          onCompleteRef.current(
            state.collectedCount,
            state.bonusGoldEarned,
            state.pulsesUsed,
            state.bonusUltCharge
          );
          return;
        }
      }

      const dpr = useMetaStore.getState().settings.performanceMode
        ? 1
        : Math.min(2, window.devicePixelRatio || 1);
      const { w: cssW, h: cssH } = boardSizeRef.current;
      const targetW = Math.max(260, Math.round(cssW * dpr));
      const targetH = Math.max(308, Math.round(cssH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(targetW / BOARD_WIDTH, targetH / BOARD_HEIGHT);
      if (state.boardShakeTimer > 0) {
        const shakeMag = (state.boardShakeTimer / 0.22) * 4.5;
        ctx.translate(
          (Math.random() - 0.5) * shakeMag,
          (Math.random() - 0.5) * shakeMag
        );
      }
      ctx.imageSmoothingEnabled = false;

      // Board Backdrop + Carved Marajoara side rails cached in offscreen canvas
      // Invalidado quando dimensão, DPR ou carregamento da imagem bg-cup-board.png mudam
      const boardBg = getCachedImage('./art/bg-cup-board.png');
      const nextBgKey = `${targetW}x${targetH}@${dpr}:${boardBg ? 1 : 0}`;
      if (bgCacheKey !== nextBgKey) {
        bgCacheKey = nextBgKey;
        bgCacheCanvas.width = targetW;
        bgCacheCanvas.height = targetH;
        const bgCtx = bgCacheCanvas.getContext('2d');
        if (bgCtx) {
          bgCtx.setTransform(targetW / BOARD_WIDTH, 0, 0, targetH / BOARD_HEIGHT, 0, 0);
          bgCtx.imageSmoothingEnabled = false;
          if (boardBg) {
            const imgRatio = boardBg.naturalWidth / boardBg.naturalHeight;
            const targetRatio = BOARD_WIDTH / BOARD_HEIGHT;
            let drawW = BOARD_WIDTH;
            let drawH = BOARD_HEIGHT;
            let drawX = 0;
            let drawY = 0;
            if (imgRatio > targetRatio) {
              drawW = BOARD_HEIGHT * imgRatio;
              drawX = (BOARD_WIDTH - drawW) / 2;
            } else {
              drawH = BOARD_WIDTH / imgRatio;
              drawY = (BOARD_HEIGHT - drawH) / 2;
            }
            bgCtx.drawImage(boardBg, drawX, drawY, drawW, drawH);
            bgCtx.fillStyle = 'rgba(11, 14, 20, 0.42)';
            bgCtx.fillRect(20, 0, BOARD_WIDTH - 40, BOARD_HEIGHT);
          } else {
            bgCtx.fillStyle = '#0b0e14';
            bgCtx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

            // Stepped pixel Marajoara diamond lattice
            bgCtx.fillStyle = 'rgba(245, 158, 11, 0.05)';
            for (let gy = 24; gy < BOARD_HEIGHT - 60; gy += 48) {
              for (let gx = 40; gx < BOARD_WIDTH - 40; gx += 48) {
                bgCtx.fillRect(gx - 2, gy - 10, 4, 20);
                bgCtx.fillRect(gx - 10, gy - 2, 20, 4);
                bgCtx.fillRect(gx - 6, gy - 6, 12, 12);
              }
            }
          }

          // Carved pixel-art Marajoara side rails (always crisp around playfield)
          bgCtx.fillStyle = '#1c0f08';
          bgCtx.fillRect(0, 0, 20, BOARD_HEIGHT);
          bgCtx.fillRect(BOARD_WIDTH - 20, 0, 20, BOARD_HEIGHT);
          bgCtx.fillStyle = '#78350f';
          bgCtx.fillRect(2, 0, 14, BOARD_HEIGHT);
          bgCtx.fillRect(BOARD_WIDTH - 16, 0, 14, BOARD_HEIGHT);
          bgCtx.fillStyle = '#d97706';
          bgCtx.fillRect(16, 0, 2, BOARD_HEIGHT);
          bgCtx.fillRect(BOARD_WIDTH - 18, 0, 2, BOARD_HEIGHT);
          for (let ry = 12; ry < BOARD_HEIGHT; ry += 32) {
            bgCtx.fillStyle = '#b45309';
            bgCtx.fillRect(5, ry, 8, 8);
            bgCtx.fillRect(BOARD_WIDTH - 13, ry, 8, 8);
            bgCtx.fillStyle = '#fbbf24';
            bgCtx.fillRect(7, ry + 2, 4, 4);
            bgCtx.fillRect(BOARD_WIDTH - 11, ry + 2, 4, 4);
          }
        }
      }
      ctx.drawImage(bgCacheCanvas, 0, 0, BOARD_WIDTH, BOARD_HEIGHT);

      // Bottom 5 Ornate Marajoara Ceramic Urns
      for (const bucket of state.buckets) {
        const bx = Math.round(bucket.x - bucket.width / 2);
        const bw = Math.round(bucket.width);
        const bh = BOARD_HEIGHT - COLLECTOR_Y;
        const isGold = bucket.multiplier >= 3;
        const isJade = bucket.multiplier === 2;

        // Recessed stone alcove behind urn
        ctx.fillStyle = bucket.flashTimer > 0 ? 'rgba(245, 158, 11, 0.25)' : '#090d14';
        ctx.fillRect(bx + 2, COLLECTOR_Y + 2, bw - 4, bh - 4);
        ctx.fillStyle = isGold ? '#f59e0b' : isJade ? '#14b8a6' : '#64748b';
        ctx.fillRect(bx + 2, COLLECTOR_Y + bh - 4, bw - 4, 2);

        const urnSprite = activeSprites
          ? isGold
            ? activeSprites.urnGold
            : isJade
              ? activeSprites.urnJade
              : activeSprites.urnTerracotta
          : null;

        if (urnSprite) {
          const urnW = 78;
          const urnH = 54;
          const urnX = Math.round(bucket.x - urnW / 2);
          const urnY = COLLECTOR_Y + (bucket.flashTimer > 0 ? 0 : 2);
          ctx.drawImage(urnSprite, urnX, urnY, urnW, urnH);
        }

        // Crisp pixel plaque for multiplier label
        const cb = cbRef.current;
        const plaqueW = cb ? 48 : 36;
        const plaqueH = 18;
        const px = Math.round(bucket.x - plaqueW / 2);
        const py = COLLECTOR_Y + 24;
        ctx.fillStyle = '#090d14';
        ctx.fillRect(px, py, plaqueW, plaqueH);
        ctx.fillStyle = isGold ? '#fbbf24' : isJade ? '#2dd4bf' : '#94a3b8';
        ctx.fillRect(px, py, plaqueW, 2);
        ctx.fillRect(px, py + plaqueH - 2, plaqueW, 2);
        ctx.fillRect(px, py, 2, plaqueH);
        ctx.fillRect(px + plaqueW - 2, py, 2, plaqueH);

        const feverOn = state.feverTimer > 0;
        const effectiveMult = bucket.multiplier + (feverOn ? 1 : 0);
        const plaqueText = `${feverOn ? '×' + effectiveMult : bucket.label}`;
        const urnSym = cb ? (isGold ? '★ ' : isJade ? '◆ ' : '● ') : '';
        ctx.font = '900 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(`${urnSym}${plaqueText}`, bucket.x + 1, py + 14);
        ctx.fillStyle = feverOn ? '#fde047' : isGold ? '#fef08a' : isJade ? '#ccfbf1' : '#f1f5f9';
        ctx.fillText(`${urnSym}${plaqueText}`, bucket.x, py + 13);
      }

      // Carved Obsidian & Gold/Jade Runic Archway Gates with Pixel Flames
      const flameFrame = Math.floor(now / 170) % 2;
      for (const gate of state.gates) {
        const x0 = Math.round(gate.x - gate.width / 2);
        const y0 = Math.round(gate.y - gate.height / 2);
        const gw = Math.round(gate.width);
        const gh = Math.round(gate.height);
        const isMult = gate.type === 'multiply';
        const flashing = gate.flashTimer > 0;

        // Obsidian archway body (pixel stepped, zero CSS pill)
        ctx.fillStyle = flashing
          ? isMult
            ? 'rgba(245, 158, 11, 0.55)'
            : 'rgba(16, 185, 129, 0.55)'
          : '#0e131e';
        ctx.fillRect(x0 + 4, y0, gw - 8, gh);

        // Inner runic energy channel
        ctx.fillStyle = isMult
          ? 'rgba(245, 158, 11, 0.24)'
          : 'rgba(16, 185, 129, 0.24)';
        ctx.fillRect(x0 + 8, y0 + 4, gw - 16, gh - 8);

        // Top & bottom runic borders + Marajoara stepped notches
        const trim = isMult ? (flashing ? '#fef08a' : '#f59e0b') : flashing ? '#a7f3d0' : '#10b981';
        const darkTrim = isMult ? '#78350f' : '#065f46';
        ctx.fillStyle = darkTrim;
        ctx.fillRect(x0 + 6, y0, gw - 12, 3);
        ctx.fillRect(x0 + 6, y0 + gh - 3, gw - 12, 3);
        ctx.fillStyle = trim;
        ctx.fillRect(x0 + 8, y0 + 1, gw - 16, 2);
        ctx.fillRect(x0 + 8, y0 + gh - 3, gw - 16, 2);

        for (let rx = x0 + 14; rx < x0 + gw - 16; rx += 10) {
          ctx.fillStyle = trim;
          ctx.fillRect(rx, y0 + 3, 4, 2);
          ctx.fillRect(rx, y0 + gh - 5, 4, 2);
        }

        // Left & right carved obsidian endcaps + flickering pixel flames
        if (activeSprites) {
          const capSprite = isMult ? activeSprites.gateCapGold : activeSprites.gateCapJade;
          ctx.drawImage(capSprite, x0 - 2, y0, 10, gh);
          ctx.drawImage(capSprite, x0 + gw - 8, y0, 10, gh);

          const flameSprite = flameFrame === 0 ? activeSprites.flameA : activeSprites.flameB;
          ctx.drawImage(flameSprite, x0 - 1, y0 - 10, 8, 10);
          ctx.drawImage(flameSprite, x0 + gw - 7, y0 - 10, 8, 10);
        }

        const gateText = isMult ? `×${gate.value} RUNA` : `+${gate.value} RUNA`;
        if (cbRef.current) {
          ctx.strokeStyle = isMult ? '#fde047' : '#e2e8f0';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x0 + 3, y0 + 2, gw - 6, gh - 4);
        }
        ctx.font = '900 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#05070b';
        ctx.fillText(gateText, gate.x + 1, gate.y + 5);
        ctx.fillStyle = isMult ? '#fef08a' : '#d1fae5';
        ctx.fillText(gateText, gate.x, gate.y + 4);
      }

      // Marajoara Hardwood Totem Pegs, Special Gold/Ember Pegs & Crimson Boitatá Drum Bumpers
      for (const peg of state.pegs) {
        if (peg.isBumper) {
          const pulsePx = peg.glowTimer > 0 ? 4 : Math.round(Math.sin(now * 0.007) * 1.5);
          // Glowing pixel ember ring
          ctx.strokeStyle =
            peg.glowTimer > 0 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(244, 63, 94, 0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.radius + 4 + pulsePx, 0, Math.PI * 2);
          ctx.stroke();

          if (activeSprites) {
            const bSprite = peg.glowTimer > 0 ? activeSprites.bumperGlow : activeSprites.bumperIdle;
            const size = 28;
            ctx.drawImage(bSprite, Math.round(peg.x - size / 2), Math.round(peg.y - size / 2), size, size);
          }
        } else if (peg.kind === 'gold') {
          const glowBoost = peg.glowTimer > 0 ? 3 : 0;
          ctx.strokeStyle =
            peg.glowTimer > 0 ? 'rgba(254, 240, 138, 0.95)' : 'rgba(250, 204, 21, 0.55)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.radius + 4 + glowBoost, 0, Math.PI * 2);
          ctx.stroke();

          if (activeSprites) {
            const gSprite =
              peg.glowTimer > 0 ? activeSprites.goldPegGlow : activeSprites.goldPegIdle;
            const size = 16;
            ctx.drawImage(gSprite, Math.round(peg.x - size / 2), Math.round(peg.y - size / 2), size, size);
          }
          if (cbRef.current) {
            ctx.font = '900 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#090d14';
            ctx.fillText('$', Math.round(peg.x) + 1, Math.round(peg.y) - 9);
            ctx.fillStyle = '#fef08a';
            ctx.fillText('$', Math.round(peg.x), Math.round(peg.y) - 10);
          }
        } else if (peg.kind === 'ember') {
          const glowBoost = peg.glowTimer > 0 ? 3 : Math.round(Math.sin(now * 0.012) * 1.2);
          ctx.strokeStyle =
            peg.glowTimer > 0 ? 'rgba(254, 240, 138, 0.95)' : 'rgba(249, 115, 22, 0.68)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.radius + 4 + glowBoost, 0, Math.PI * 2);
          ctx.stroke();

          if (activeSprites) {
            const eSprite =
              peg.glowTimer > 0 ? activeSprites.emberPegGlow : activeSprites.emberPegIdle;
            const size = 16;
            ctx.drawImage(eSprite, Math.round(peg.x - size / 2), Math.round(peg.y - size / 2), size, size);
          }
          if (cbRef.current) {
            ctx.font = '900 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#090d14';
            ctx.fillText('▲', Math.round(peg.x) + 1, Math.round(peg.y) - 9);
            ctx.fillStyle = '#fed7aa';
            ctx.fillText('▲', Math.round(peg.x), Math.round(peg.y) - 10);
          }
        } else if (peg.kind === 'split') {
          const glowBoost = peg.glowTimer > 0 ? 3 : Math.round(Math.sin(now * 0.01) * 1.2);
          ctx.strokeStyle =
            peg.glowTimer > 0 ? 'rgba(207, 250, 254, 0.95)' : 'rgba(34, 211, 238, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.radius + 4 + glowBoost, 0, Math.PI * 2);
          ctx.stroke();

          if (activeSprites) {
            const sSprite =
              peg.glowTimer > 0 ? activeSprites.splitPegGlow : activeSprites.splitPegIdle;
            const size = 16;
            ctx.drawImage(sSprite, Math.round(peg.x - size / 2), Math.round(peg.y - size / 2), size, size);
          }
          if (cbRef.current) {
            ctx.font = '900 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#090d14';
            ctx.fillText('✚', Math.round(peg.x) + 1, Math.round(peg.y) - 9);
            ctx.fillStyle = '#a5f3fc';
            ctx.fillText('✚', Math.round(peg.x), Math.round(peg.y) - 10);
          }
        } else {
          if (peg.glowTimer > 0) {
            ctx.fillStyle = `rgba(251, 191, 36, ${Math.min(0.55, peg.glowTimer * 2.2)})`;
            ctx.fillRect(Math.round(peg.x - 9), Math.round(peg.y - 9), 18, 18);
          }
          if (activeSprites) {
            const pSprite = peg.glowTimer > 0 ? activeSprites.pegGlow : activeSprites.pegIdle;
            const size = 14;
            ctx.drawImage(pSprite, Math.round(peg.x - size / 2), Math.round(peg.y - size / 2), size, size);
          }
        }
      }

      // Expanding Chalice Pulse Shockwave Rings
      for (const pw of state.pulseWaves) {
        ctx.globalAlpha = pw.alpha;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(pw.x, pw.y, pw.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pw.x, pw.y, Math.max(4, pw.radius * 0.72), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Tupã-Guará Guardian Orb Lightning Arcs
      for (const le of state.lightningEffects) {
        ctx.globalAlpha = Math.max(0, le.timer / Math.max(0.01, le.maxTimer));
        ctx.strokeStyle = le.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(le.x1, le.y1);
        ctx.lineTo((le.x1 + le.x2) / 2 + (Math.random() - 0.5) * 10, (le.y1 + le.y2) / 2 + (Math.random() - 0.5) * 10);
        ctx.lineTo(le.x2, le.y2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Thematic Balls: Guaraná (1x), Pepita de Rubi (5x), Cristal de Quartzo (10x)
      for (const ball of state.balls) {
        for (let t = 0; t < ball.trail.length; t++) {
          const pt = ball.trail[t];
          const alpha = (t + 1) * 0.11;
          if (ball.value === 10) {
            ctx.fillStyle = `rgba(103, 232, 249, ${alpha})`;
          } else if (ball.value === 5) {
            ctx.fillStyle = `rgba(251, 113, 133, ${alpha})`;
          } else {
            ctx.fillStyle = `rgba(251, 191, 36, ${alpha * 0.85})`;
          }
          const ts = Math.max(3, Math.round(ball.radius * 0.95));
          ctx.fillRect(Math.round(pt.x - ts / 2), Math.round(pt.y - ts / 2), ts, ts);
        }

        if (ball.guardianOrb) {
          const orbColor = GUARDIAN_ORB_META[ball.guardianOrb].color;
          const haloPulse = 1 + Math.sin(now * 0.016) * 0.18;
          ctx.strokeStyle = orbColor;
          ctx.lineWidth = 2;
          ctx.globalAlpha = ball.guardianTriggered ? 0.4 : 0.92;
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, (ball.radius + 4) * haloPulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        if (activeSprites) {
          const bSprite =
            ball.value === 10
              ? activeSprites.ball10
              : ball.value === 5
                ? activeSprites.ball5
                : activeSprites.ball1;
          const size = ball.value === 10 ? 20 : ball.value === 5 ? 17 : 14;
          ctx.drawImage(
            bSprite,
            Math.round(ball.x - size / 2),
            Math.round(ball.y - size / 2),
            size,
            size
          );
        }

        if (cbRef.current) {
          const sym = ball.value === 10 ? '★' : ball.value === 5 ? '◆' : '●';
          ctx.font = '900 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#090d14';
          ctx.fillText(sym, Math.round(ball.x) + 1, Math.round(ball.y) + 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(sym, Math.round(ball.x), Math.round(ball.y) + 3);
        } else if (ball.value > 1) {
          const label = `${ball.value}`;
          ctx.font = '900 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#090d14';
          ctx.fillText(label, Math.round(ball.x) + 1, Math.round(ball.y) + 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(label, Math.round(ball.x), Math.round(ball.y) + 3);
        }
      }

      // Pixel Particles
      for (const p of state.particles) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        const ps = Math.max(2, Math.round(p.radius * 1.4));
        ctx.fillRect(Math.round(p.x - ps / 2), Math.round(p.y - ps / 2), ps, ps);
      }
      ctx.globalAlpha = 1;

      // Floating Texts
      ctx.textAlign = 'center';
      for (const ft of state.floatingTexts) {
        ctx.globalAlpha = 1 - ft.life / ft.maxLife;
        ctx.font = `900 ${Math.round(13 * ft.scale)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#05070b';
        ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      }
      ctx.globalAlpha = 1;

      // Cálice de Barro Marajoara & Ouro
      ctx.save();
      ctx.translate(state.gobletX, 42);
      ctx.rotate(state.pouring ? 0.52 : 0);

      const cupImg = getCachedImage('./art/sprites/cup-goblet.png');
      if (cupImg) {
        if (state.ballsRemainingToPour > 0) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
          ctx.fillRect(-18, -18, 36, 36);
        }
        const scale = Math.min(56 / cupImg.naturalWidth, 56 / cupImg.naturalHeight);
        const drawW = Math.round(cupImg.naturalWidth * scale);
        const drawH = Math.round(cupImg.naturalHeight * scale);
        ctx.drawImage(cupImg, Math.round(-drawW / 2), Math.round(2 - drawH / 2), drawW, drawH);
      } else {
        if (state.ballsRemainingToPour > 0 && activeSprites) {
          const previewCount = Math.min(5, state.ballsRemainingToPour);
          for (let b = 0; b < previewCount; b++) {
            ctx.drawImage(activeSprites.ball1, -14 + b * 5, -20 - (b % 2) * 3, 9, 9);
          }
        }
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-20, -16, 40, 22);
        ctx.fillRect(-12, 6, 24, 8);
        ctx.fillRect(-4, 14, 8, 8);
        ctx.fillRect(-10, 20, 20, 4);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-22, -18, 44, 4);
        ctx.fillRect(-16, -6, 32, 3);
      }
      ctx.restore();

      // Simulated Aim Trajectory Preview (gravity + first peg bounce)
      if (!state.pouring) {
        const aimPts = computeAimPreviewPoints(state);
        for (let i = 0; i < aimPts.length; i++) {
          const pt = aimPts[i];
          const alpha = Math.max(0.18, 0.72 - (i / Math.max(1, aimPts.length)) * 0.54);
          ctx.fillStyle = `rgba(251, 191, 36, ${alpha})`;
          const sz = i === aimPts.length - 1 ? 5 : 4;
          ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
        }
        if (aimPts.length > 0) {
          const last = aimPts[aimPts.length - 1];
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Fever Mode glowing frame & top banner
      if (state.feverTimer > 0) {
        const pulse = 0.5 + 0.4 * Math.sin(now * 0.018);
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${pulse})`;
        ctx.lineWidth = 6;
        ctx.strokeRect(23, 3, BOARD_WIDTH - 46, BOARD_HEIGHT - 6);
        ctx.fillStyle = 'rgba(120, 20, 12, 0.88)';
        ctx.fillRect(BOARD_WIDTH / 2 - 122, 6, 244, 22);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(BOARD_WIDTH / 2 - 122, 6, 244, 22);
        ctx.font = '900 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(
          `✦ FEBRE DE BRASA · +1× (${state.feverTimer.toFixed(1)}s)`,
          BOARD_WIDTH / 2,
          21
        );
        ctx.restore();
      }

      // Floating Combo Multiplier Indicator on Canvas
      if (state.comboCount >= 2) {
        const badgeW = 104;
        const badgeH = 22;
        const bx = BOARD_WIDTH - 28 - badgeW;
        const by = 14;
        ctx.fillStyle = 'rgba(11, 14, 20, 0.9)';
        ctx.fillRect(bx, by, badgeW, badgeH);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bx, by, badgeW, 2);
        ctx.fillRect(bx, by + badgeH - 2, badgeW, 2);
        ctx.fillRect(bx, by, 2, badgeH);
        ctx.fillRect(bx + badgeW - 2, by, 2, badgeH);

        if (activeSprites) {
          const fSprite = flameFrame === 0 ? activeSprites.flameA : activeSprites.flameB;
          ctx.drawImage(fSprite, bx + 6, by + 4, 10, 13);
        }
        ctx.font = '900 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`COMBO ×${state.comboCount}`, bx + 20, by + 15);
      }

      // Subtle Canvas Pause Overlay when externalPaused is active
      if (pausedRef.current) {
        ctx.fillStyle = 'rgba(11, 14, 20, 0.62)';
        ctx.fillRect(20, 0, BOARD_WIDTH - 40, BOARD_HEIGHT);
        ctx.fillStyle = '#111622';
        ctx.fillRect(BOARD_WIDTH / 2 - 72, BOARD_HEIGHT / 2 - 20, 144, 40);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.strokeRect(BOARD_WIDTH / 2 - 72, BOARD_HEIGHT / 2 - 20, 144, 40);
        ctx.font = '900 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('PAUSADO', BOARD_WIDTH / 2, BOARD_HEIGHT / 2 + 5);
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [
    initialBalls,
    wave,
    chapterId,
    heroId,
    gateBonusValue,
    chaliceSynergyActive,
    extraPulseCharges,
    startFeverCharge,
    feverDurationBonus,
    upgradeGuardianOrbToFive,
  ]);

  const aimGobletFromPointer = useCallback((e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const st = stateRef.current;
    if (!canvas || !st) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const scaleX = BOARD_WIDTH / rect.width;
    const x = (e.clientX - rect.left) * scaleX;
    st.gobletX = Math.max(54, Math.min(BOARD_WIDTH - 54, x));
  }, []);

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current) return;
    aimGobletFromPointer(e);
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    aimGobletFromPointer(e);
    const st = stateRef.current;
    if (st?.pouring) {
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0) {
          const x = (e.clientX - rect.left) * (BOARD_WIDTH / rect.width);
          triggerPulse(x);
          return;
        }
      }
      triggerPulse(st.gobletX);
      return;
    }
    triggerPour();
  };

  return (
    <div className="w-full flex-1 min-h-0 px-3 sm:px-4 py-2 flex flex-col md:flex-row items-center justify-center gap-3 lg:gap-5 overflow-y-auto md:overflow-hidden">
      {/* Hero Cálice Board Stage */}
      <div
        ref={stageRef}
        className="w-full md:flex-1 md:min-w-0 h-[66vh] min-h-[420px] md:h-full md:min-h-0 shrink-0 md:shrink flex items-center justify-center"
      >
        <div
          style={{ width: boardSize.w, height: boardSize.h }}
          className={`relative shrink-0 overflow-hidden border-2 bg-[#0c0a08] transition-shadow duration-200 ${
            hud.feverActive
              ? 'border-[#fde047] shadow-[0_0_46px_rgba(253,224,71,0.55),0_18px_42px_rgba(0,0,0,0.78)]'
              : 'border-[#c2781a] shadow-[0_0_36px_rgba(217,119,6,0.22),0_18px_42px_rgba(0,0,0,0.78)]'
          }`}
        >
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            className="block w-full h-full cursor-crosshair touch-none"
          />

          {/* Self-Pause Resume Overlay */}
          {selfPaused && !externalPaused && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0c0a08]/60 backdrop-blur-[1px]">
              <button
                type="button"
                onClick={() => setSelfPaused(false)}
                className="pixel-btn-gold inline-flex items-center gap-2 px-6 py-3.5 font-black text-sm uppercase tracking-wide cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Continuar Despejo
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Ultra-Minimal Chalice Control Strip */}
      <PixelPanel
        variant="gold"
        fret
        className="w-full max-w-[320px] md:w-[264px] xl:w-[276px] shrink-0 p-4 space-y-3.5"
      >
        <div className="flex items-center justify-center gap-2">
          <img
            src="./art/calice-marajoara.png"
            alt="Cálice Marajoara"
            className="h-9 w-9 shrink-0 object-contain drop-shadow-[0_4px_10px_rgba(245,158,11,0.45)] [image-rendering:pixelated]"
          />
          <div className="font-display text-sm font-black tracking-wide text-amber-300">
            Cálice Marajoara
          </div>
        </div>

        {/* Big Clean Counters: Remaining & Collected */}
        <div className="grid grid-cols-2 gap-2 font-mono-num text-center">
          <div className="border border-[#4a3724] bg-[#0b0e14]/90 px-2 py-2">
            <div className="text-[9px] uppercase tracking-wider text-[#b9a487]">No Cálice</div>
            <div className="text-xl font-black text-[#fef3c7] leading-tight mt-0.5">
              {hud.remainingToPour}
            </div>
          </div>
          <div className="border border-[#c2781a]/80 bg-[#1a130b]/95 px-2 py-2">
            <div className="text-[9px] uppercase tracking-wider text-amber-300/85">Coletadas</div>
            <div className="text-xl font-black text-amber-300 leading-tight mt-0.5">
              {hud.collected}
            </div>
          </div>
        </div>

        {hud.bonusGold > 0 && (
          <div className="flex items-center justify-center gap-1.5 font-mono-num text-xs font-bold text-yellow-200">
            <Coins className="w-3.5 h-3.5 text-yellow-400" />
            <span>+{hud.bonusGold} Ouro</span>
          </div>
        )}

        {/* Primary Action: Pour Chalice */}
        <button
          type="button"
          onClick={triggerPour}
          disabled={hud.pouring || externalPaused || selfPaused}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-3 font-black text-xs uppercase tracking-wide whitespace-nowrap ${
            hud.pouring || externalPaused || selfPaused
              ? 'pixel-btn opacity-65 cursor-not-allowed'
              : 'pixel-btn-gold cursor-pointer'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {hud.pouring ? `Despejando (${hud.activeBalls})` : 'Virar o Cálice'}
          </span>
          {!hud.pouring && (
            <kbd className="border border-[#451a03]/45 bg-[#451a03]/20 px-1.5 py-0.5 text-[9px] font-mono-num font-black text-[#1a1004]">
              {formatKeyCode(keybinds.dodge)}
            </kbd>
          )}
        </button>

        {/* Active Pulse appears only when usable */}
        {hud.pouring && hud.pulseCharges > 0 && hud.activeBalls > 0 && (
          <button
            type="button"
            onClick={() => triggerPulse(stateRef.current?.gobletX)}
            disabled={externalPaused || selfPaused}
            className="w-full flex items-center justify-between gap-1.5 px-3 py-2 border-2 border-cyan-300 bg-gradient-to-r from-cyan-950 via-teal-900 to-cyan-950 text-cyan-100 font-black text-[11px] tracking-wide font-mono-num hover:brightness-110 cursor-pointer shadow-[0_0_16px_rgba(34,211,238,0.3)] disabled:opacity-50"
          >
            <span className="inline-flex items-center gap-1.5">
              <Waves className="w-3.5 h-3.5" />
              PULSO
            </span>
            <span className="inline-flex items-center gap-1">
              <span>{'◆'.repeat(hud.pulseCharges)}</span>
              <kbd className="hotkey-cap px-1 py-0.5 text-[8.5px]">
                {formatKeyCode(keybinds.ultimate)}
              </kbd>
            </span>
          </button>
        )}

        {/* Minimal Speed (auto 4x after 10s) & Pause Row */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={toggleFastForward}
            disabled={externalPaused || selfPaused}
            aria-pressed={fastForward}
            title="Alternar velocidade 1× / 4× (ativa 4× automaticamente após 10s despejando)"
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[10.5px] font-black font-mono-num cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              fastForward ? 'pixel-btn-gold' : 'pixel-btn'
            }`}
          >
            <FastForward className="w-3 h-3" />
            {autoFastTriggered ? 'Auto 4×' : fastForward ? 'Vel. 4×' : 'Vel. 1×'}
          </button>

          <button
            type="button"
            onClick={() => setSelfPaused((prev) => !prev)}
            disabled={externalPaused}
            title={`Pausar/retomar o despejo (${formatKeyCode(keybinds.pause)})`}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[10.5px] font-black cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              selfPaused ? 'pixel-btn-gold' : 'pixel-btn'
            }`}
          >
            {selfPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            {selfPaused ? 'Retomar' : 'Pausar'}
          </button>
        </div>
      </PixelPanel>
    </div>
  );
}
