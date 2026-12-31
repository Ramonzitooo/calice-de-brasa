import { HEROES, isChapterUnlocked } from './data';
import type {
  AchievementId,
  ActiveContractProgress,
  ActiveRunSnapshot,
  AscensionLevel,
  ChapterId,
  ContractId,
  EquipmentSlots,
  FusionId,
  HeroId,
  KeybindConfig,
  LegacyHeroId,
  MetaSave,
  RunHistoryEntry,
  RunRelicId,
} from './types';

const STORAGE_KEY = 'goblet_vanguard_save_v1';
const MAX_IMPORT_BYTES = 512 * 1024;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function toSafeNonNegInt(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: unknown; code?: unknown };
  if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
    return true;
  }
  if (e.code === 22 || e.code === 1014) {
    return true;
  }
  if (typeof DOMException !== 'undefined' && err instanceof DOMException) {
    return err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED';
  }
  return false;
}

function trySetItem(key: string, value: string): { ok: boolean; quotaExceeded: boolean } {
  try {
    window.localStorage.setItem(key, value);
    return { ok: true, quotaExceeded: false };
  } catch (err) {
    const quotaExceeded = isQuotaExceededError(err);
    if (quotaExceeded) {
      console.warn(`[storage] QuotaExceededError ao gravar "${key}".`);
    }
    return { ok: false, quotaExceeded };
  }
}

function safeSetItem(key: string, value: string): boolean {
  return trySetItem(key, value).ok;
}

const VALID_HEROES: HeroId[] = [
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

const LEGACY_HERO_MAP: Record<LegacyHeroId, HeroId> = {
  cedric: 'mapinguari',
  lyra: 'curupira',
  pyra: 'cuca',
  kael: 'tupa_guara',
  vesper: 'iara',
};

function normalizeHeroId(raw: unknown): HeroId | null {
  if (typeof raw !== 'string') return null;
  if (VALID_HEROES.includes(raw as HeroId)) {
    return raw as HeroId;
  }
  if (raw in LEGACY_HERO_MAP) {
    return LEGACY_HERO_MAP[raw as LegacyHeroId];
  }
  return null;
}

const DEFAULT_CONTRACTS: ActiveContractProgress[] = [
  { id: 'slay_20', progress: 0 },
  { id: 'waves_4', progress: 0 },
  { id: 'dodge_6', progress: 0 },
];

const VALID_CONTRACT_IDS: ContractId[] = [
  'slay_20',
  'dodge_6',
  'waves_4',
  'pulses_3',
  'crit_150',
  'bosses_2',
  'gold_180',
  'synergy_1',
];

const DEFAULT_SAVE: MetaSave = {
  gold: 80,
  unlockedHeroes: ['mapinguari'],
  selectedHero: 'mapinguari',
  selectedChapter: 1,
  equipment: {
    weapon: 0,
    armor: 0,
    ring: 0,
    chalice: 0,
  },
  upgrades: {
    atkLevel: 0,
    hpLevel: 0,
    ballLevel: 0,
    goldLevel: 0,
  },
  bestWave: 0,
  runsCompleted: 0,
  clearedChapters: [],
  highestCrit: 0,
  totalKills: 0,
  lastDailyCompletedDate: '',
  bossRushClears: 0,
  bestAbyssWave: 0,
  claimedAchievements: [],
  heroMastery: {},
  activeContracts: DEFAULT_CONTRACTS.map((c) => ({ ...c })),
  contractsCompleted: 0,
  totalPulsesUsed: 0,
  totalGoldenSpirits: 0,
  totalDodges: 0,
  maxSynergiesInRun: 0,
  discoveredFusions: [],
  maxUnlockedAscension: 0,
  selectedAscension: 0,
  discoveredRelics: [],
  runHistory: [],
  totalReactions: 0,
  bloodMoonClears: 0,
};

function clampAscensionLevel(value: unknown): AscensionLevel {
  const num = toSafeNonNegInt(value, 0);
  if (num <= 0) return 0;
  if (num >= 5) return 5;
  return num as AscensionLevel;
}

function isValidChapterId(value: unknown): value is ChapterId {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function normalizeMetaSave(rawObj: unknown): MetaSave {
  const parsed = isPlainObject(rawObj) ? rawObj : {};

  const migratedSet = new Set<HeroId>(['mapinguari']);
  if (Array.isArray(parsed.unlockedHeroes)) {
    for (const entry of parsed.unlockedHeroes) {
      const mapped = normalizeHeroId(entry);
      if (mapped) migratedSet.add(mapped);
    }
  }
  const unlockedHeroes = Array.from(migratedSet);

  const mappedSelected = normalizeHeroId(parsed.selectedHero);
  const selectedHero: HeroId =
    mappedSelected && unlockedHeroes.includes(mappedSelected) ? mappedSelected : 'mapinguari';

  const bestWave = toSafeNonNegInt(parsed.bestWave, 0);

  const rawUpgrades = isPlainObject(parsed.upgrades) ? parsed.upgrades : {};
  const upgrades = {
    atkLevel: toSafeNonNegInt(rawUpgrades.atkLevel, 0),
    hpLevel: toSafeNonNegInt(rawUpgrades.hpLevel, 0),
    ballLevel: toSafeNonNegInt(rawUpgrades.ballLevel, 0),
    goldLevel: toSafeNonNegInt(rawUpgrades.goldLevel, 0),
  };

  const equipment: EquipmentSlots = isPlainObject(parsed.equipment)
    ? {
        weapon: toSafeNonNegInt(parsed.equipment.weapon, 0),
        armor: toSafeNonNegInt(parsed.equipment.armor, 0),
        ring: toSafeNonNegInt(parsed.equipment.ring, 0),
        chalice: toSafeNonNegInt(parsed.equipment.chalice, 0),
      }
    : {
        weapon: upgrades.atkLevel,
        armor: upgrades.hpLevel,
        ring: upgrades.goldLevel,
        chalice: upgrades.ballLevel,
      };

  const clearedSet = new Set<ChapterId>();
  if (Array.isArray(parsed.clearedChapters)) {
    for (const ch of parsed.clearedChapters) {
      if (isValidChapterId(ch)) clearedSet.add(ch);
    }
  }
  const clearedChapters = Array.from(clearedSet).sort((a, b) => a - b);

  const highestCrit = toSafeNonNegInt(parsed.highestCrit, 0);
  const totalKills = toSafeNonNegInt(parsed.totalKills, 0);
  const lastDailyCompletedDate =
    typeof parsed.lastDailyCompletedDate === 'string' ? parsed.lastDailyCompletedDate : '';
  const bossRushClears = toSafeNonNegInt(parsed.bossRushClears, 0);
  const bestAbyssWave = toSafeNonNegInt(parsed.bestAbyssWave, 0);
  const claimedAchievements = Array.isArray(parsed.claimedAchievements)
    ? Array.from(
        new Set(
          parsed.claimedAchievements.filter((id): id is AchievementId => typeof id === 'string')
        )
      )
    : [];
  const heroMastery: Partial<Record<HeroId, number>> = {};
  if (isPlainObject(parsed.heroMastery)) {
    for (const [k, v] of Object.entries(parsed.heroMastery)) {
      const mapped = normalizeHeroId(k);
      if (mapped && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        heroMastery[mapped] = Math.floor(v);
      }
    }
  }
  const activeContracts: ActiveContractProgress[] = [];
  if (Array.isArray(parsed.activeContracts)) {
    const seen = new Set<ContractId>();
    for (const entry of parsed.activeContracts) {
      if (
        isPlainObject(entry) &&
        typeof entry.id === 'string' &&
        VALID_CONTRACT_IDS.includes(entry.id as ContractId) &&
        !seen.has(entry.id as ContractId)
      ) {
        const contractId = entry.id as ContractId;
        seen.add(contractId);
        activeContracts.push({
          id: contractId,
          progress: toSafeNonNegInt(entry.progress, 0),
        });
      }
    }
  }
  for (const fallback of DEFAULT_CONTRACTS) {
    if (activeContracts.length >= 3) break;
    if (!activeContracts.some((c) => c.id === fallback.id)) {
      activeContracts.push({ ...fallback });
    }
  }
  const contractsCompleted = toSafeNonNegInt(parsed.contractsCompleted, 0);
  const totalPulsesUsed = toSafeNonNegInt(parsed.totalPulsesUsed, 0);
  const totalGoldenSpirits = toSafeNonNegInt(parsed.totalGoldenSpirits, 0);
  const totalDodges = toSafeNonNegInt(parsed.totalDodges, 0);
  const maxSynergiesInRun = toSafeNonNegInt(parsed.maxSynergiesInRun, 0);
  const discoveredFusions = Array.isArray(parsed.discoveredFusions)
    ? Array.from(
        new Set(
          parsed.discoveredFusions.filter((id): id is FusionId => typeof id === 'string')
        )
      )
    : [];

  const discoveredRelics = Array.isArray(parsed.discoveredRelics)
    ? Array.from(
        new Set(
          parsed.discoveredRelics.filter((id): id is RunRelicId => typeof id === 'string')
        )
      )
    : [];

  const runHistory: RunHistoryEntry[] = [];
  if (Array.isArray(parsed.runHistory)) {
    for (const rawEntry of parsed.runHistory) {
      if (!isPlainObject(rawEntry)) continue;
      const mappedHero = normalizeHeroId(rawEntry.heroId);
      if (!mappedHero || !isValidChapterId(rawEntry.chapterId)) continue;
      const mode =
        rawEntry.mode === 'boss_rush' || rawEntry.mode === 'daily' || rawEntry.mode === 'abyss_frenzy'
          ? rawEntry.mode
          : 'campaign';
      runHistory.push({
        id:
          typeof rawEntry.id === 'string' && rawEntry.id.trim().length > 0
            ? rawEntry.id.slice(0, 64)
            : `${Date.now()}-${runHistory.length}`,
        timestamp:
          typeof rawEntry.timestamp === 'number' && Number.isFinite(rawEntry.timestamp) && rawEntry.timestamp >= 0
            ? Math.floor(rawEntry.timestamp)
            : Date.now(),
        heroId: mappedHero,
        chapterId: rawEntry.chapterId,
        mode,
        waveReached: Math.max(1, toSafeNonNegInt(rawEntry.waveReached, 1)),
        victory: Boolean(rawEntry.victory),
        ascensionLevel: clampAscensionLevel(rawEntry.ascensionLevel),
        oathCount: toSafeNonNegInt(rawEntry.oathCount, 0),
        goldEarned: toSafeNonNegInt(rawEntry.goldEarned, 0),
        highestCrit: toSafeNonNegInt(rawEntry.highestCrit, 0),
        kills: toSafeNonNegInt(rawEntry.kills, 0),
        relicCount: toSafeNonNegInt(rawEntry.relicCount, 0),
        reactionsTriggered: toSafeNonNegInt(rawEntry.reactionsTriggered, 0),
        seedCode:
          typeof rawEntry.seedCode === 'string' ? rawEntry.seedCode.slice(0, 24) : '',
      });
      if (runHistory.length >= 12) break;
    }
  }

  const totalReactions = toSafeNonNegInt(parsed.totalReactions, 0);
  const bloodMoonClears = toSafeNonNegInt(parsed.bloodMoonClears, 0);

  const candidateChapter: ChapterId = isValidChapterId(parsed.selectedChapter)
    ? parsed.selectedChapter
    : 1;

  const rawMaxAsc = clampAscensionLevel(parsed.maxUnlockedAscension);
  const maxUnlockedAscension: AscensionLevel =
    clearedChapters.length > 0 && rawMaxAsc < 1 ? 1 : rawMaxAsc;
  const rawSelAsc = clampAscensionLevel(parsed.selectedAscension);
  const selectedAscension: AscensionLevel =
    rawSelAsc <= maxUnlockedAscension ? rawSelAsc : maxUnlockedAscension;

  const normalized: MetaSave = {
    gold: toSafeNonNegInt(parsed.gold, 80),
    unlockedHeroes,
    selectedHero,
    selectedChapter: candidateChapter,
    equipment,
    upgrades,
    bestWave,
    runsCompleted: toSafeNonNegInt(parsed.runsCompleted, 0),
    clearedChapters,
    highestCrit,
    totalKills,
    lastDailyCompletedDate,
    bossRushClears,
    bestAbyssWave,
    claimedAchievements,
    heroMastery,
    activeContracts,
    contractsCompleted,
    totalPulsesUsed,
    totalGoldenSpirits,
    totalDodges,
    maxSynergiesInRun,
    discoveredFusions,
    maxUnlockedAscension,
    selectedAscension,
    discoveredRelics,
    runHistory,
    totalReactions,
    bloodMoonClears,
  };

  if (!isChapterUnlocked(normalized, normalized.selectedChapter)) {
    normalized.selectedChapter = 1;
  }

  return normalized;
}

export function loadMetaSave(): MetaSave {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return normalizeMetaSave(parsed);
  } catch {
    try {
      safeSetItem(`${STORAGE_KEY}_corrupt_backup`, raw);
    } catch {
      // Ignore corrupt backup write failures
    }
    return structuredClone(DEFAULT_SAVE);
  }
}

export function saveMetaSave(save: MetaSave): void {
  try {
    const primary = trySetItem(STORAGE_KEY, JSON.stringify(save));
    if (
      !primary.ok &&
      primary.quotaExceeded &&
      Array.isArray(save.runHistory) &&
      save.runHistory.length > 3
    ) {
      const compacted: MetaSave = {
        ...save,
        runHistory: save.runHistory.slice(0, 3),
      };
      safeSetItem(STORAGE_KEY, JSON.stringify(compacted));
    }
  } catch {
    // Ignore serialization errors or unavailable storage
  }
}

export function exportSaveJson(save: MetaSave): string {
  return JSON.stringify(save, null, 2);
}

export function importSaveJson(raw: string): MetaSave | null {
  try {
    if (typeof raw !== 'string' || raw.length > MAX_IMPORT_BYTES) {
      return null;
    }
    if (typeof TextEncoder !== 'undefined' && new TextEncoder().encode(raw).byteLength > MAX_IMPORT_BYTES) {
      return null;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!isPlainObject(parsed)) {
      return null;
    }
    const hasValidGold =
      typeof parsed.gold === 'number' && Number.isFinite(parsed.gold) && parsed.gold >= 0;
    if (parsed.gold !== undefined && !hasValidGold) {
      return null;
    }
    const hasValidBestWave =
      typeof parsed.bestWave === 'number' && Number.isFinite(parsed.bestWave) && parsed.bestWave >= 0;
    const hasKnownShape =
      hasValidGold ||
      hasValidBestWave ||
      typeof parsed.selectedHero === 'string' ||
      Array.isArray(parsed.unlockedHeroes);
    if (!hasKnownShape) {
      return null;
    }
    const normalized = normalizeMetaSave(parsed);
    saveMetaSave(normalized);
    return normalized;
  } catch {
    return null;
  }
}

export function resetMetaSave(): MetaSave {
  const fresh = structuredClone(DEFAULT_SAVE);
  saveMetaSave(fresh);
  return fresh;
}

export const DEFAULT_KEYBINDS: KeybindConfig = {
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  dodge: 'Space',
  ultimate: 'KeyQ',
  pause: 'KeyP',
  attack: 'Space',
  guard: 'KeyE',
  autoTurn: 'KeyT',
};

export interface GameSettings {
  speedMultiplier: 1 | 2;
  autoUltimate: boolean;
  autoTurn: boolean;
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  keybinds: KeybindConfig;
  uiScale: 0.9 | 1 | 1.15;
  shakeIntensity: 0 | 0.5 | 1;
  colorblindMode: boolean;
  reduceFlashes: boolean;
  autoPauseOnBlur: boolean;
  performanceMode: boolean;
}

const SETTINGS_KEY = 'goblet_vanguard_settings_v1';
const ACTIVE_RUN_KEY = 'goblet_vanguard_active_run_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  speedMultiplier: 1,
  autoUltimate: false,
  autoTurn: true,
  muted: false,
  musicVolume: 0.7,
  sfxVolume: 0.85,
  keybinds: { ...DEFAULT_KEYBINDS },
  uiScale: 1,
  shakeIntensity: 1,
  colorblindMode: false,
  reduceFlashes: false,
  autoPauseOnBlur: true,
  performanceMode: false,
};

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (code === 'Space') return 'Espaço';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'Escape') return 'Esc';
  if (code === 'Enter') return 'Enter';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

function normalizeKeybinds(raw: unknown): KeybindConfig {
  const obj = isPlainObject(raw) ? raw : {};
  return {
    moveLeft: typeof obj.moveLeft === 'string' && obj.moveLeft ? obj.moveLeft : DEFAULT_KEYBINDS.moveLeft,
    moveRight: typeof obj.moveRight === 'string' && obj.moveRight ? obj.moveRight : DEFAULT_KEYBINDS.moveRight,
    dodge: typeof obj.dodge === 'string' && obj.dodge ? obj.dodge : DEFAULT_KEYBINDS.dodge,
    ultimate: typeof obj.ultimate === 'string' && obj.ultimate ? obj.ultimate : DEFAULT_KEYBINDS.ultimate,
    pause: typeof obj.pause === 'string' && obj.pause ? obj.pause : DEFAULT_KEYBINDS.pause,
    attack: typeof obj.attack === 'string' && obj.attack ? obj.attack : DEFAULT_KEYBINDS.attack,
    guard: typeof obj.guard === 'string' && obj.guard ? obj.guard : DEFAULT_KEYBINDS.guard,
    autoTurn: typeof obj.autoTurn === 'string' && obj.autoTurn ? obj.autoTurn : DEFAULT_KEYBINDS.autoTurn,
  };
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
    const parsedRaw = JSON.parse(raw) as unknown;
    if (!isPlainObject(parsedRaw)) {
      return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
    }
    const uiScale: GameSettings['uiScale'] =
      parsedRaw.uiScale === 0.9 || parsedRaw.uiScale === 1.15 ? parsedRaw.uiScale : 1;
    const shakeIntensity: GameSettings['shakeIntensity'] =
      parsedRaw.shakeIntensity === 0 || parsedRaw.shakeIntensity === 0.5 ? parsedRaw.shakeIntensity : 1;
    const musicVolume =
      typeof parsedRaw.musicVolume === 'number' && Number.isFinite(parsedRaw.musicVolume)
        ? Math.max(0, Math.min(1, parsedRaw.musicVolume))
        : DEFAULT_SETTINGS.musicVolume;
    const sfxVolume =
      typeof parsedRaw.sfxVolume === 'number' && Number.isFinite(parsedRaw.sfxVolume)
        ? Math.max(0, Math.min(1, parsedRaw.sfxVolume))
        : DEFAULT_SETTINGS.sfxVolume;
    return {
      speedMultiplier: parsedRaw.speedMultiplier === 2 ? 2 : 1,
      autoUltimate: Boolean(parsedRaw.autoUltimate),
      autoTurn: typeof parsedRaw.autoTurn === 'boolean' ? parsedRaw.autoTurn : true,
      muted: Boolean(parsedRaw.muted),
      musicVolume,
      sfxVolume,
      keybinds: normalizeKeybinds(parsedRaw.keybinds),
      uiScale,
      shakeIntensity,
      colorblindMode: Boolean(parsedRaw.colorblindMode),
      reduceFlashes: Boolean(parsedRaw.reduceFlashes),
      autoPauseOnBlur: parsedRaw.autoPauseOnBlur === undefined ? true : Boolean(parsedRaw.autoPauseOnBlur),
      performanceMode: Boolean(parsedRaw.performanceMode),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    safeSetItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore serialization or storage errors
  }
}

export function loadActiveRun(): ActiveRunSnapshot | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_RUN_KEY);
    if (!raw) return null;
    const parsedRaw = JSON.parse(raw) as unknown;
    if (
      !isPlainObject(parsedRaw) ||
      parsedRaw.version !== 1 ||
      typeof parsedRaw.wave !== 'number' ||
      !Number.isFinite(parsedRaw.wave) ||
      parsedRaw.wave < 1 ||
      !isPlainObject(parsedRaw.heroStats)
    ) {
      return null;
    }
    if (parsedRaw.runTelemetry !== undefined && !isPlainObject(parsedRaw.runTelemetry)) {
      return null;
    }
    if (parsedRaw.directorMemory !== undefined && !isPlainObject(parsedRaw.directorMemory)) {
      return null;
    }
    const validPhase =
      parsedRaw.phase === 'battle' ||
      parsedRaw.phase === 'chest' ||
      parsedRaw.phase === 'event' ||
      parsedRaw.phase === 'upgrade';
    if (!validPhase) return null;
    const stats = parsedRaw.heroStats;
    if (
      typeof stats.maxHp !== 'number' ||
      !Number.isFinite(stats.maxHp) ||
      stats.maxHp <= 0 ||
      typeof stats.hp !== 'number' ||
      !Number.isFinite(stats.hp) ||
      typeof stats.atk !== 'number' ||
      !Number.isFinite(stats.atk) ||
      stats.atk < 0
    ) {
      return null;
    }
    if (stats.acquiredSkills !== undefined && !isPlainObject(stats.acquiredSkills)) {
      return null;
    }
    const normalizedHeroId = normalizeHeroId(stats.heroId) ?? 'mapinguari';
    const heroDef = HEROES[normalizedHeroId];
    const moveTiles = Math.max(1, toSafeNonNegInt(stats.moveTiles, heroDef.baseMoveTiles));
    const attackRangeTiles = Math.max(1, toSafeNonNegInt(stats.attackRangeTiles, heroDef.baseRangeTiles));
    const hitsPerTurn = Math.max(1, toSafeNonNegInt(stats.hitsPerTurn, heroDef.baseHitsPerTurn));
    const activeFusions = Array.isArray(stats.activeFusions)
      ? stats.activeFusions.filter((id): id is FusionId => typeof id === 'string' && id.trim().length > 0)
      : [];
    const safePurchasedCount = Array.isArray(parsedRaw.purchasedCardIds)
      ? parsedRaw.purchasedCardIds.length
      : 0;
    const selectedChapter: ChapterId = isValidChapterId(parsedRaw.selectedChapter)
      ? parsedRaw.selectedChapter
      : 1;
    const snapshotBase = parsedRaw as unknown as ActiveRunSnapshot;
    const heroStatsBase = stats as unknown as ActiveRunSnapshot['heroStats'];
    const bannedCardIds = Array.isArray(stats.bannedCardIds)
      ? stats.bannedCardIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];
    const lockedCardId =
      typeof stats.lockedCardId === 'string' && stats.lockedCardId.trim().length > 0
        ? stats.lockedCardId
        : null;
    const focusedRootId =
      typeof stats.focusedRootId === 'string' && stats.focusedRootId.trim().length > 0
        ? stats.focusedRootId
        : null;
    const banishesRemaining =
      typeof stats.banishesRemaining === 'number' && Number.isFinite(stats.banishesRemaining)
        ? Math.max(0, Math.floor(stats.banishesRemaining))
        : 2;
    return {
      ...snapshotBase,
      wave: Math.floor(parsedRaw.wave),
      selectedChapter,
      ballsBank: toSafeNonNegInt(parsedRaw.ballsBank, 0),
      runGoldEarned: toSafeNonNegInt(parsedRaw.runGoldEarned, 0),
      rerollCost: toSafeNonNegInt(parsedRaw.rerollCost, 0),
      altarPicksUsed: toSafeNonNegInt(parsedRaw.altarPicksUsed, safePurchasedCount),
      heroStats: {
        ...heroStatsBase,
        heroId: normalizedHeroId,
        hp: Math.max(0, stats.hp),
        maxHp: stats.maxHp,
        atk: stats.atk,
        moveTiles,
        attackRangeTiles,
        hitsPerTurn,
        activeFusions,
        dissonantCount: toSafeNonNegInt(stats.dissonantCount, 0),
        corruptedMutationActive: Boolean(stats.corruptedMutationActive),
        audacityBonusActive: Boolean(stats.audacityBonusActive),
        bannedCardIds,
        banishesRemaining,
        lockedCardId,
        focusedRootId,
      },
    };
  } catch {
    return null;
  }
}

export function saveActiveRun(snapshot: ActiveRunSnapshot): void {
  try {
    safeSetItem(ACTIVE_RUN_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore serialization or storage errors
  }
}

export function clearActiveRun(): void {
  try {
    window.localStorage.removeItem(ACTIVE_RUN_KEY);
  } catch {
    // Ignore storage errors
  }
}
