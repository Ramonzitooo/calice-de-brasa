import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Coins,
  FastForward,
  Home,
  RotateCcw,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { areRunHeroStatsEquivalent } from './components/hudSyncUtils';
import { MainMenu } from './components/MainMenu';
import { PixelButton, PixelPanel } from './components/PixelUI';
import { SettingsModal } from './components/SettingsModal';
import { Onboarding } from './components/Onboarding';

const BattleCanvas = lazy(() =>
  import('./components/BattleCanvas').then((m) => ({ default: m.BattleCanvas }))
);
const CupDropCanvas = lazy(() =>
  import('./components/CupDropCanvas').then((m) => ({ default: m.CupDropCanvas }))
);
const EventModal = lazy(() =>
  import('./components/EventModal').then((m) => ({ default: m.EventModal }))
);
const RunGrimoireModal = lazy(() =>
  import('./components/RunGrimoireModal').then((m) => ({ default: m.RunGrimoireModal }))
);
const TreasureChestModal = lazy(() =>
  import('./components/TreasureChestModal').then((m) => ({ default: m.TreasureChestModal }))
);
const UpgradeShop = lazy(() =>
  import('./components/UpgradeShop').then((m) => ({ default: m.UpgradeShop }))
);

function StageLoadingFallback({ label }: { label: string }) {
  return (
    <div className="flex flex-1 min-h-0 w-full items-center justify-center bg-[#0b0e14] p-6">
      <div className="border-2 border-[#5c4328] bg-[#111622] px-6 py-4 text-center shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
        <div className="font-display text-sm font-black uppercase tracking-[0.16em] text-[#f59e0b]">
          {label}
        </div>
        <div className="mt-1 text-xs text-[#c7b396]">Invocando santuário…</div>
      </div>
    </div>
  );
}

function PanelLoadingFallback({ label }: { label: string }) {
  return (
    <div className="mx-auto max-w-xl border-2 border-[#5c4328] bg-[#111622]/95 px-6 py-10 text-center">
      <div className="font-display text-base font-black uppercase tracking-[0.14em] text-[#f59e0b]">
        {label}
      </div>
      <div className="mt-1.5 text-xs text-[#c7b396]">Preparando oferendas…</div>
    </div>
  );
}

function ModalLoadingFallback() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="border-2 border-[#5c4328] bg-[#111622] px-5 py-3 text-center">
        <div className="font-display text-xs font-black uppercase tracking-[0.16em] text-[#f59e0b]">
          Abrindo Grimório…
        </div>
      </div>
    </div>
  );
}
import {
  ACHIEVEMENTS,
  ASCENSION_DEFS,
  CHAPTERS,
  FOLKLORE_EVENTS,
  HEROES,
  HERO_EVOLUTION_ROOTS,
  RUN_RELICS,
  SYNERGIES,
  UPGRADE_CARDS,
  advanceContracts,
  applyFolkloreEventChoice,
  applyRunRelicImmediate,
  applyUpgradeCardToStats,
  canClaimHeroByFeat,
  computeRunMasteryXp,
  createInitialRunStats,
  draftRunRelics,
  draftUpgradeCards,
  generateRunSeedCode,
  getActiveSynergies,
  getCardDynamicCost,
  getCardEvolutionState,
  getDailyChallenge,
  getFusionRecipeById,
  getHeroMasteryInfo,
  getTrailChoicePair,
  isChapterUnlocked,
  parseRunSeedCode,
  pickFolkloreEvent,
  previewWaveComposition,
  updateDirectorMemoryAfterOffer,
  willCompleteSynergy,
} from './game/data';
import {
  createInitialDirectorMemory,
  evaluateWaveDirector,
  recordWavePerformance,
} from './game/director';
import { sound } from './game/sound';
import { getHeroResultArtUrl } from './game/sprites';
import { celebrateVictory, celebrateLevelUp } from './game/celebrate';
import { useMetaStore } from './game/metaStore';
import {
  clearActiveRun,
  loadActiveRun,
  saveActiveRun,
} from './game/storage';
import type {
  AchievementId,
  ActiveRunSnapshot,
  AscensionLevel,
  BattleHudMeta,
  ChapterId,
  ContractDef,
  EquipmentSlots,
  FolkloreEventId,
  GameModeId,
  GamePhase,
  HeroId,
  MetaSave,
  OathId,
  RunDirectorMemory,
  RunHeroStats,
  RunHistoryEntry,
  RunRelicDef,
  RunRelicId,
  RunTelemetry,
  TrailModifierId,
  UpgradeCard,
  WaveWindowEntry,
} from './game/types';

const EMPTY_TELEMETRY: RunTelemetry = {
  totalDamageDealt: 0,
  highestCrit: 0,
  totalKills: 0,
  ultimatesUsed: 0,
  bestCupDrop: 0,
  dodgesPerformed: 0,
  durationSeconds: 0,
  bossesDefeated: 0,
  pulsesUsed: 0,
  maxSynergies: 0,
  goldenSpiritsSlain: 0,
  reactionsTriggered: 0,
};

const VICTORY_TITLES: Record<ChapterId, string> = {
  1: 'Mata Purificada!',
  2: 'Runas Silenciadas!',
  3: 'Lavra Libertada!',
  4: 'Brasa Apaziguada!',
  5: 'Igapó Apaziguado!',
};

function mergeWaveTelemetry(acc: RunTelemetry, waveStats: RunTelemetry): RunTelemetry {
  return {
    totalDamageDealt: acc.totalDamageDealt + waveStats.totalDamageDealt,
    highestCrit: Math.max(acc.highestCrit, waveStats.highestCrit),
    totalKills: acc.totalKills + waveStats.totalKills,
    ultimatesUsed: acc.ultimatesUsed + waveStats.ultimatesUsed,
    bestCupDrop: acc.bestCupDrop,
    dodgesPerformed: acc.dodgesPerformed + waveStats.dodgesPerformed,
    durationSeconds: (acc.durationSeconds ?? 0) + (waveStats.durationSeconds ?? 0),
    bossesDefeated: (acc.bossesDefeated ?? 0) + (waveStats.bossesDefeated ?? 0),
    pulsesUsed: (acc.pulsesUsed ?? 0) + (waveStats.pulsesUsed ?? 0),
    maxSynergies: Math.max(acc.maxSynergies ?? 0, waveStats.maxSynergies ?? 0),
    goldenSpiritsSlain: (acc.goldenSpiritsSlain ?? 0) + (waveStats.goldenSpiritsSlain ?? 0),
    reactionsTriggered: (acc.reactionsTriggered ?? 0) + (waveStats.reactionsTriggered ?? 0),
  };
}

export default function App() {
  const save = useMetaStore((s) => s.save);
  const [gameMode, setGameMode] = useState<GameModeId>('campaign');
  const [runSeedCode, setRunSeedCode] = useState<string>(() => generateRunSeedCode());
  const [selectedOaths, setSelectedOaths] = useState<OathId[]>([]);
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [wave, setWave] = useState(1);
  const [chestOptions, setChestOptions] = useState<RunRelicDef[]>([]);
  const [dailyBonusAwarded, setDailyBonusAwarded] = useState(false);
  const [activeRun, setActiveRun] = useState<ActiveRunSnapshot | null>(() => loadActiveRun());
  const [lastRunSummary, setLastRunSummary] = useState<{
    masteryXp: number;
    masteryLevelBefore: number;
    masteryLevelAfter: number;
    completedContracts: ContractDef[];
    contractsGold: number;
  } | null>(null);
  const [sessionContracts, setSessionContracts] = useState<{
    completed: ContractDef[];
    gold: number;
  }>({ completed: [], gold: 0 });
  const dailyChallenge = useMemo(() => getDailyChallenge(), []);
  useEffect(() => {
    if (phase !== 'victory') return;
    celebrateVictory();
    if (lastRunSummary && lastRunSummary.masteryLevelAfter > lastRunSummary.masteryLevelBefore) {
      const t = window.setTimeout(celebrateLevelUp, 550);
      return () => window.clearTimeout(t);
    }
  }, [phase, lastRunSummary]);
  const [heroStats, setHeroStats] = useState<RunHeroStats>(() =>
    createInitialRunStats(
      save.selectedHero,
      save.equipment,
      CHAPTERS[save.selectedChapter],
      []
    )
  );
  const [runTelemetry, setRunTelemetry] = useState<RunTelemetry>(EMPTY_TELEMETRY);
  const [ballsBank, setBallsBank] = useState(0);
  const [waveBallsEarned, setWaveBallsEarned] = useState(0);
  const [runGoldEarned, setRunGoldEarned] = useState(0);
  const [liveWaveGold, setLiveWaveGold] = useState(0);
  const [liveWaveBalls, setLiveWaveBalls] = useState(0);
  const [battleHudMeta, setBattleHudMeta] = useState<BattleHudMeta | null>(null);
  const [shopCards, setShopCards] = useState<UpgradeCard[]>([]);
  const [purchasedCardIds, setPurchasedCardIds] = useState<string[]>([]);
  const [altarPicksUsed, setAltarPicksUsed] = useState(0);
  const [rerollCost, setRerollCost] = useState(3);
  const [activeTrail, setActiveTrail] = useState<TrailModifierId | undefined>(undefined);
  const [selectedNextTrail, setSelectedNextTrail] = useState<TrailModifierId>('safe_clearing');
  const [guaranteedChestAfterWave, setGuaranteedChestAfterWave] = useState(false);
  const [currentEventId, setCurrentEventId] = useState<FolkloreEventId>('encruzilhada');
  const [seenEventIds, setSeenEventIds] = useState<FolkloreEventId[]>([]);
  const maxAltarPicks = gameMode === 'boss_rush' || wave % 5 === 0 ? 2 : 1;
  const [awakeningNotice, setAwakeningNotice] = useState<{
    title: string;
    subtitle: string;
    effect: string;
    kind: 'supreme' | 'universal' | 'corrupted';
  } | null>(null);
  const [directorMemory, setDirectorMemory] = useState<RunDirectorMemory>(() =>
    createInitialDirectorMemory()
  );
  const settings = useMetaStore((s) => s.settings);
  const updateSettings = useMetaStore((s) => s.updateSettings);
  const toggleAutoTurn = useMetaStore((s) => s.toggleAutoTurn);
  const toggleMute = useMetaStore((s) => s.toggleMute);
  const toggleSpeed = useMetaStore((s) => s.toggleSpeed);
  const [selectedRootsByHero, setSelectedRootsByHero] = useState<Partial<Record<HeroId, string>>>({});
  const [confirmExit, setConfirmExit] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [grimoireOpen, setGrimoireOpen] = useState(false);

  useEffect(() => {
    sound.setMuted(settings.muted);
    sound.setMusicVolume(settings.musicVolume);
    sound.setSfxVolume(settings.sfxVolume);
    document.documentElement.style.fontSize = `${Math.round(16 * settings.uiScale)}px`;
  }, [settings]);

  const speedMultiplier = settings.speedMultiplier;
  const muted = settings.muted;

  const handleOpenGrimoire = useCallback(() => {
    setGrimoireOpen(true);
  }, []);

  const handleCloseGrimoire = useCallback(() => {
    setGrimoireOpen(false);
  }, []);

  const handleAbandonRun = useCallback(() => {
    setPhase('menu');
  }, []);

  const handleRandomizeRunSeed = useCallback(() => {
    setRunSeedCode(generateRunSeedCode());
  }, []);

  // Prefetch não bloqueante do chunk de combate durante idle ou com run ativa salva
  const hasActiveRun = activeRun !== null;
  useEffect(() => {
    if (hasActiveRun) {
      void import('./components/BattleCanvas');
      return;
    }
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(() => {
        void import('./components/BattleCanvas');
      }, { timeout: 2500 });
      return () => win.cancelIdleCallback?.(idleId);
    }
    const timerId = window.setTimeout(() => {
      void import('./components/BattleCanvas');
    }, 900);
    return () => window.clearTimeout(timerId);
  }, [hasActiveRun]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyG' && ['battle', 'upgrade', 'event', 'chest', 'cup_drop'].includes(phase)) {
        if (confirmExit) return;
        e.preventDefault();
        setGrimoireOpen((open) => !open);
        return;
      }
      if (e.key === 'Escape' && confirmExit) {
        e.preventDefault();
        setConfirmExit(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmExit, phase]);

  const activeChapter = useMemo(() => {
    if (gameMode === 'boss_rush') {
      const id = ((((wave - 1) % 5) + 1) as ChapterId);
      return CHAPTERS[id];
    }
    if (gameMode === 'daily') {
      return CHAPTERS[dailyChallenge.chapterId];
    }
    if (gameMode === 'abyss_frenzy') {
      const id = (((Math.floor((wave - 1) / 5) % 5) + 1) as ChapterId);
      return CHAPTERS[id];
    }
    return CHAPTERS[save.selectedChapter];
  }, [gameMode, wave, dailyChallenge.chapterId, save.selectedChapter]);

  // Adaptive procedural music & biome timbre follow the current phase/chapter
  useEffect(() => {
    sound.setChapterBiome(activeChapter.id);
    const isBossBattle =
      phase === 'battle' &&
      (gameMode === 'boss_rush' ||
        (gameMode === 'abyss_frenzy'
          ? wave % 5 === 0
          : wave % activeChapter.wavesPerChapter === 0));
    sound.setMusicMode(
      phase === 'battle'
        ? isBossBattle
          ? 'boss'
          : 'battle'
        : phase === 'cup_drop' || phase === 'upgrade' || phase === 'chest' || phase === 'event'
          ? 'cup'
          : 'menu'
    );
  }, [phase, wave, gameMode, activeChapter.id, activeChapter.wavesPerChapter]);

  const updateSave = useMetaStore((s) => s.updateSave);
  const replaceSave = useMetaStore((s) => s.replaceSave);

  const handleReplaceSave = useCallback(
    (nextSave: MetaSave) => {
      replaceSave(nextSave);
    },
    [replaceSave]
  );

  const handleToggleOath = useCallback((oathId: OathId) => {
    sound.playUiClick();
    setSelectedOaths((prev) =>
      prev.includes(oathId) ? prev.filter((id) => id !== oathId) : [...prev, oathId]
    );
  }, []);

  const handleSelectHero = useCallback(
    (heroId: HeroId) => {
      updateSave((prev) => ({ ...prev, selectedHero: heroId }));
      if (gameMode === 'daily' && heroId !== dailyChallenge.heroId) {
        setGameMode('campaign');
      }
    },
    [updateSave, gameMode, dailyChallenge.heroId]
  );

  const handleUnlockHero = useCallback(
    (heroId: HeroId) => {
      const cost = HEROES[heroId].unlockCost;
      const freeNow = canClaimHeroByFeat(heroId, save);
      if (save.unlockedHeroes.includes(heroId) || (!freeNow && save.gold < cost)) return;
      updateSave((prev) => {
        const freeByFeat = canClaimHeroByFeat(heroId, prev);
        if (prev.unlockedHeroes.includes(heroId) || (!freeByFeat && prev.gold < cost)) return prev;
        sound.playBuyCard();
        return {
          ...prev,
          gold: freeByFeat ? prev.gold : prev.gold - cost,
          unlockedHeroes: [...prev.unlockedHeroes, heroId],
          selectedHero: heroId,
        };
      });
      if (gameMode === 'daily' && heroId !== dailyChallenge.heroId) {
        setGameMode('campaign');
      }
    },
    [updateSave, gameMode, dailyChallenge.heroId, save]
  );

  const handleSelectChapter = useCallback(
    (chapterId: ChapterId) => {
      updateSave((prev) => {
        if (!isChapterUnlocked(prev, chapterId)) return prev;
        return { ...prev, selectedChapter: chapterId };
      });
    },
    [updateSave]
  );

  const handleUpgradeEquipment = useCallback(
    (slot: keyof EquipmentSlots, cost: number) => {
      updateSave((prev) => {
        if (prev.gold < cost) return prev;
        sound.playBuyCard();
        return {
          ...prev,
          gold: prev.gold - cost,
          equipment: {
            ...prev.equipment,
            [slot]: prev.equipment[slot] + 1,
          },
        };
      });
    },
    [updateSave]
  );

  const persistSnapshot = useCallback(
    (snapshot: ActiveRunSnapshot) => {
      saveActiveRun(snapshot);
      setActiveRun(snapshot);
    },
    []
  );

  const handleDiscardActiveRun = useCallback(() => {
    sound.playUiClick();
    clearActiveRun();
    setActiveRun(null);
  }, []);

  const handleClaimAchievement = useCallback(
    (id: AchievementId) => {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (!def) return;
      updateSave((prev) => {
        const claimed = prev.claimedAchievements ?? [];
        if (claimed.includes(id) || !def.isUnlocked(prev)) return prev;
        sound.playAchievement();
        return {
          ...prev,
          gold: prev.gold + def.rewardGold,
          claimedAchievements: [...claimed, id],
        };
      });
    },
    [updateSave]
  );

  const handleSelectAscension = useCallback((level: AscensionLevel) => {
    updateSave((prev) => {
      const maxAsc = prev.maxUnlockedAscension ?? 0;
      if (level > maxAsc) return prev;
      return { ...prev, selectedAscension: level };
    });
  }, [updateSave]);

  const handleReplaySeed = useCallback((seedCode: string) => {
    setRunSeedCode(seedCode);
    setGameMode((prev) => (prev === 'daily' ? 'campaign' : prev));
  }, []);

  const handleStartRun = useCallback(() => {
    clearActiveRun();
    setActiveRun(null);
    setLastRunSummary(null);
    setSessionContracts({ completed: [], gold: 0 });
    const runHeroId: HeroId = gameMode === 'daily' ? dailyChallenge.heroId : save.selectedHero;
    const masteryLevel = getHeroMasteryInfo(save.heroMastery?.[runHeroId] ?? 0).level;
    const runMutators = gameMode === 'daily' ? dailyChallenge.mutators : [];
    const runOaths = gameMode === 'daily' ? [] : selectedOaths;
    const startChapter =
      gameMode === 'boss_rush' || gameMode === 'abyss_frenzy'
        ? CHAPTERS[1]
        : gameMode === 'daily'
          ? CHAPTERS[dailyChallenge.chapterId]
          : CHAPTERS[save.selectedChapter];
    const runAscension: AscensionLevel =
      gameMode === 'daily' ? 0 : (save.selectedAscension ?? 0);
    const initial = createInitialRunStats(
      runHeroId,
      save.equipment,
      startChapter,
      runOaths,
      gameMode,
      runMutators,
      masteryLevel,
      runAscension,
      selectedRootsByHero[runHeroId] ?? HERO_EVOLUTION_ROOTS[runHeroId][0].id
    );
    const modeBonusBalls =
      (gameMode === 'boss_rush' ? 8 : 0) +
      (runMutators.includes('abundant_chalice') ? 5 : 0) +
      (masteryLevel >= 5 ? 3 : 0);
    setHeroStats(initial);
    setDirectorMemory(createInitialDirectorMemory());
    setRunTelemetry(EMPTY_TELEMETRY);
    setShopCards([]);
    setPurchasedCardIds([]);
    setAltarPicksUsed(0);
    setChestOptions([]);
    setActiveTrail(undefined);
    setSelectedNextTrail('safe_clearing');
    setGuaranteedChestAfterWave(false);
    setCurrentEventId('encruzilhada');
    setSeenEventIds([]);
    setDailyBonusAwarded(false);
    setWave(1);
    setBallsBank(save.equipment.chalice * 2 + modeBonusBalls);
    setWaveBallsEarned(0);
    setRunGoldEarned(0);
    setLiveWaveGold(0);
    setLiveWaveBalls(0);
    setBattleHudMeta(null);
    setGrimoireOpen(false);
    setPhase('battle');
  }, [save, selectedOaths, gameMode, dailyChallenge, selectedRootsByHero]);

  const handleResumeRun = useCallback(() => {
    const snap = activeRun ?? loadActiveRun();
    if (!snap) return;
    sound.playUiClick();
    setGameMode(snap.gameMode);
    setWave(snap.wave);
    setHeroStats(snap.heroStats);
    setBallsBank(snap.ballsBank);
    setRunGoldEarned(snap.runGoldEarned);
    setRunTelemetry(snap.runTelemetry);
    setDirectorMemory(snap.directorMemory);
    setShopCards(
      snap.shopCardIds
        .map((id) => UPGRADE_CARDS.find((c) => c.id === id))
        .filter((c): c is UpgradeCard => Boolean(c))
    );
    setPurchasedCardIds(snap.purchasedCardIds);
    setAltarPicksUsed(snap.altarPicksUsed ?? snap.purchasedCardIds.length);
    setRerollCost(snap.rerollCost);
    setActiveTrail(snap.activeTrail);
    setSelectedNextTrail('safe_clearing');
    setGuaranteedChestAfterWave(Boolean(snap.guaranteedChestAfterWave));
    setCurrentEventId(snap.currentEventId ?? 'encruzilhada');
    setSeenEventIds(snap.seenEventIds ?? []);
    setChestOptions(
      snap.chestOptionIds
        .map((id) => RUN_RELICS.find((r) => r.id === id))
        .filter((r): r is RunRelicDef => Boolean(r))
    );
    setLiveWaveGold(0);
    setLiveWaveBalls(0);
    setBattleHudMeta(null);
    setLastRunSummary(null);
    setSessionContracts({ completed: [], gold: 0 });
    setPhase(snap.phase);
  }, [activeRun]);

  const handleStatsSync = useCallback(
    (
      syncedStats: RunHeroStats,
      goldEarned: number,
      ballsEarned: number,
      _telemetry?: RunTelemetry,
      hudMeta?: BattleHudMeta
    ) => {
      setHeroStats((prev) => (areRunHeroStatsEquivalent(prev, syncedStats) ? prev : syncedStats));
      setLiveWaveGold(goldEarned);
      setLiveWaveBalls(ballsEarned);
      if (hudMeta) {
        setBattleHudMeta((prev) => {
          if (
            prev &&
            prev.defeatedCount === hudMeta.defeatedCount &&
            prev.totalEnemiesInWave === hudMeta.totalEnemiesInWave &&
            prev.directorTierLabel === hudMeta.directorTierLabel &&
            prev.anomalyName === hudMeta.anomalyName &&
            prev.anomalyColor === hudMeta.anomalyColor
          ) {
            return prev;
          }
          return hudMeta;
        });
      }
    },
    []
  );

  const handleWaveWon = useCallback(
    (
      finalStats: RunHeroStats,
      goldEarned: number,
      ballsEarned: number,
      waveTelemetry: RunTelemetry,
      waveWindowEntry: WaveWindowEntry
    ) => {
      setHeroStats(finalStats);
      setRunGoldEarned((prev) => prev + goldEarned);
      setLiveWaveGold(0);
      setLiveWaveBalls(0);
      setBattleHudMeta(null);
      const mergedTel = mergeWaveTelemetry(runTelemetry, waveTelemetry);
      setRunTelemetry(mergedTel);
      setDirectorMemory((prev) => recordWavePerformance(prev, waveWindowEntry));

      const isChapterWin =
        gameMode === 'boss_rush'
          ? wave === 5
          : gameMode === 'abyss_frenzy'
            ? false
            : gameMode === 'daily'
              ? wave === 10
              : wave === activeChapter.wavesPerChapter;

      const grantDailyChest =
        isChapterWin &&
        gameMode === 'daily' &&
        (save.lastDailyCompletedDate ?? '') !== dailyChallenge.dateKey;
      const dailyBonusGold = grantDailyChest ? 150 : 0;

      if (grantDailyChest) {
        setDailyBonusAwarded(true);
        setRunGoldEarned((prev) => prev + dailyBonusGold);
      }

      const ascBonus = ASCENSION_DEFS[finalStats.ascensionLevel ?? 0].masteryBonus;
      const masteryDelta = isChapterWin
        ? computeRunMasteryXp(wave, mergedTel.bossesDefeated ?? 0, gameMode, true, ascBonus)
        : 0;
      const prevMasteryXp = save.heroMastery?.[finalStats.heroId] ?? 0;
      const prevMasteryLevel = getHeroMasteryInfo(prevMasteryXp).level;
      const nextMasteryLevel = getHeroMasteryInfo(prevMasteryXp + masteryDelta).level;

      let waveContractsDone: ContractDef[] = [];
      let waveContractsGold = 0;

      updateSave((prev) => {
        const nextCleared =
          isChapterWin && gameMode === 'campaign'
            ? Array.from(
                new Set<ChapterId>([...(prev.clearedChapters ?? []), activeChapter.id])
              ).sort((a, b) => a - b)
            : prev.clearedChapters ?? [];
        const prevMaxAsc = prev.maxUnlockedAscension ?? 0;
        const nextMaxAsc: AscensionLevel =
          isChapterWin && gameMode === 'campaign'
            ? (Math.max(
                prevMaxAsc,
                Math.min(5, (finalStats.ascensionLevel ?? 0) + 1)
              ) as AscensionLevel)
            : prevMaxAsc;
        const cRes = advanceContracts(prev.activeContracts ?? [], {
          kills: waveTelemetry.totalKills,
          dodges: waveTelemetry.dodgesPerformed,
          waves: 1,
          highestCrit: waveTelemetry.highestCrit,
          bosses: waveTelemetry.bossesDefeated ?? 0,
          gold: goldEarned,
          synergies: waveTelemetry.maxSynergies ?? 0,
        });
        waveContractsDone = cRes.completed;
        waveContractsGold = cRes.goldAwarded;

        const nextMasteryMap = { ...(prev.heroMastery ?? {}) };
        if (masteryDelta > 0) {
          nextMasteryMap[finalStats.heroId] = (nextMasteryMap[finalStats.heroId] ?? 0) + masteryDelta;
        }

        return {
          ...prev,
          gold: prev.gold + goldEarned + dailyBonusGold + cRes.goldAwarded,
          bestWave: Math.max(prev.bestWave, wave),
          runsCompleted: isChapterWin ? prev.runsCompleted + 1 : prev.runsCompleted,
          clearedChapters: nextCleared,
          bloodMoonClears:
            isChapterWin &&
            gameMode === 'campaign' &&
            finalStats.oaths.includes('blood_moon')
              ? (prev.bloodMoonClears ?? 0) + 1
              : prev.bloodMoonClears ?? 0,
          maxUnlockedAscension: nextMaxAsc,
          highestCrit: Math.max(prev.highestCrit ?? 0, waveTelemetry.highestCrit),
          totalKills: (prev.totalKills ?? 0) + waveTelemetry.totalKills,
          totalDodges: (prev.totalDodges ?? 0) + waveTelemetry.dodgesPerformed,
          totalGoldenSpirits:
            (prev.totalGoldenSpirits ?? 0) + (waveTelemetry.goldenSpiritsSlain ?? 0),
          totalReactions: (prev.totalReactions ?? 0) + (waveTelemetry.reactionsTriggered ?? 0),
          runHistory: isChapterWin
            ? [
                {
                  id: `${Date.now()}-${wave}`,
                  timestamp: Date.now(),
                  heroId: finalStats.heroId,
                  chapterId: activeChapter.id,
                  mode: gameMode,
                  waveReached: wave,
                  victory: true,
                  ascensionLevel: finalStats.ascensionLevel ?? 0,
                  oathCount: finalStats.oaths.length,
                  goldEarned: runGoldEarned + goldEarned + dailyBonusGold + cRes.goldAwarded,
                  highestCrit: mergedTel.highestCrit,
                  kills: mergedTel.totalKills,
                  relicCount: finalStats.runRelics.length,
                  reactionsTriggered: mergedTel.reactionsTriggered ?? 0,
                  seedCode: gameMode === 'daily' ? dailyChallenge.dateKey : runSeedCode,
                } satisfies RunHistoryEntry,
                ...(prev.runHistory ?? []),
              ].slice(0, 12)
            : prev.runHistory ?? [],
          maxSynergiesInRun: Math.max(
            prev.maxSynergiesInRun ?? 0,
            waveTelemetry.maxSynergies ?? 0
          ),
          activeContracts: cRes.nextActive,
          contractsCompleted: (prev.contractsCompleted ?? 0) + cRes.completed.length,
          heroMastery: nextMasteryMap,
          bossRushClears:
            isChapterWin && gameMode === 'boss_rush'
              ? (prev.bossRushClears ?? 0) + 1
              : prev.bossRushClears ?? 0,
          bestAbyssWave:
            gameMode === 'abyss_frenzy'
              ? Math.max(prev.bestAbyssWave ?? 0, wave)
              : prev.bestAbyssWave ?? 0,
          lastDailyCompletedDate: grantDailyChest
            ? dailyChallenge.dateKey
            : prev.lastDailyCompletedDate ?? '',
        };
      });

      if (waveContractsDone.length > 0) {
        setSessionContracts((prev) => ({
          completed: [...prev.completed, ...waveContractsDone],
          gold: prev.gold + waveContractsGold,
        }));
      }

      setWaveBallsEarned(Math.max(3, ballsEarned));

      if (isChapterWin) {
        clearActiveRun();
        setActiveRun(null);
        setLastRunSummary({
          masteryXp: masteryDelta,
          masteryLevelBefore: prevMasteryLevel,
          masteryLevelAfter: nextMasteryLevel,
          completedContracts: [...sessionContracts.completed, ...waveContractsDone],
          contractsGold: sessionContracts.gold + waveContractsGold,
        });
        setPhase('victory');
      } else {
        setPhase('cup_drop');
      }
    },
    [
      updateSave,
      wave,
      gameMode,
      activeChapter.id,
      activeChapter.wavesPerChapter,
      save.lastDailyCompletedDate,
      save.heroMastery,
      dailyChallenge.dateKey,
      runTelemetry,
      runGoldEarned,
      runSeedCode,
      sessionContracts,
    ]
  );

  const handleDefeat = useCallback(
    (goldEarned: number, waveTelemetry: RunTelemetry) => {
      setRunGoldEarned((prev) => prev + goldEarned);
      setLiveWaveGold(0);
      setLiveWaveBalls(0);
      setBattleHudMeta(null);
      const mergedTel = mergeWaveTelemetry(runTelemetry, waveTelemetry);
      setRunTelemetry(mergedTel);

      const defeatAscBonus = ASCENSION_DEFS[heroStats.ascensionLevel ?? 0].masteryBonus;
      const masteryDelta = computeRunMasteryXp(
        Math.max(0, wave - 1),
        mergedTel.bossesDefeated ?? 0,
        gameMode,
        false,
        defeatAscBonus
      );
      const prevMasteryXp = save.heroMastery?.[heroStats.heroId] ?? 0;
      const prevMasteryLevel = getHeroMasteryInfo(prevMasteryXp).level;
      const nextMasteryLevel = getHeroMasteryInfo(prevMasteryXp + masteryDelta).level;

      updateSave((prev) => ({
        ...prev,
        gold: prev.gold + goldEarned,
        bestWave: Math.max(prev.bestWave, Math.max(0, wave - 1)),
        highestCrit: Math.max(prev.highestCrit ?? 0, waveTelemetry.highestCrit),
        totalKills: (prev.totalKills ?? 0) + waveTelemetry.totalKills,
        totalDodges: (prev.totalDodges ?? 0) + waveTelemetry.dodgesPerformed,
        totalGoldenSpirits:
          (prev.totalGoldenSpirits ?? 0) + (waveTelemetry.goldenSpiritsSlain ?? 0),
        totalReactions: (prev.totalReactions ?? 0) + (waveTelemetry.reactionsTriggered ?? 0),
        runHistory: [
          {
            id: `${Date.now()}-${wave}`,
            timestamp: Date.now(),
            heroId: heroStats.heroId,
            chapterId: activeChapter.id,
            mode: gameMode,
            waveReached: wave,
            victory: false,
            ascensionLevel: heroStats.ascensionLevel ?? 0,
            oathCount: heroStats.oaths.length,
            goldEarned: runGoldEarned + goldEarned,
            highestCrit: mergedTel.highestCrit,
            kills: mergedTel.totalKills,
            relicCount: heroStats.runRelics.length,
            reactionsTriggered: mergedTel.reactionsTriggered ?? 0,
            seedCode: gameMode === 'daily' ? dailyChallenge.dateKey : runSeedCode,
          } satisfies RunHistoryEntry,
          ...(prev.runHistory ?? []),
        ].slice(0, 12),
        heroMastery: {
          ...(prev.heroMastery ?? {}),
          [heroStats.heroId]: (prev.heroMastery?.[heroStats.heroId] ?? 0) + masteryDelta,
        },
      }));
      clearActiveRun();
      setActiveRun(null);
      setLastRunSummary({
        masteryXp: masteryDelta,
        masteryLevelBefore: prevMasteryLevel,
        masteryLevelAfter: nextMasteryLevel,
        completedContracts: sessionContracts.completed,
        contractsGold: sessionContracts.gold,
      });
      setPhase('defeat');
    },
    [
      updateSave,
      wave,
      runTelemetry,
      runGoldEarned,
      runSeedCode,
      gameMode,
      activeChapter.id,
      dailyChallenge.dateKey,
      save.heroMastery,
      heroStats.heroId,
      heroStats.ascensionLevel,
      heroStats.oaths.length,
      heroStats.runRelics.length,
      sessionContracts,
    ]
  );

  const handleCupDropComplete = useCallback(
    (collectedBalls: number, bonusGold = 0, pulsesUsed = 0, bonusUltCharge = 0) => {
      const nextBalls = ballsBank + collectedBalls;
      const nextGoldRun = runGoldEarned + bonusGold;
      setBallsBank(nextBalls);
      if (bonusGold > 0) {
        setRunGoldEarned(nextGoldRun);
      }
      if (bonusGold > 0 || pulsesUsed > 0) {
        let pulseContractsDone: ContractDef[] = [];
        let pulseContractsGold = 0;
        updateSave((prev) => {
          const cRes = advanceContracts(prev.activeContracts ?? [], {
            pulses: pulsesUsed,
            gold: bonusGold,
          });
          pulseContractsDone = cRes.completed;
          pulseContractsGold = cRes.goldAwarded;
          return {
            ...prev,
            gold: prev.gold + bonusGold + cRes.goldAwarded,
            totalPulsesUsed: (prev.totalPulsesUsed ?? 0) + pulsesUsed,
            activeContracts: cRes.nextActive,
            contractsCompleted: (prev.contractsCompleted ?? 0) + cRes.completed.length,
          };
        });
        if (pulseContractsDone.length > 0) {
          setSessionContracts((prev) => ({
            completed: [...prev.completed, ...pulseContractsDone],
            gold: prev.gold + pulseContractsGold,
          }));
        }
      }
      const totalUltBonus =
        (heroStats.runRelics.includes('saci_pipe') && pulsesUsed > 0 ? 25 : 0) + bonusUltCharge;
      const nextHeroStats =
        totalUltBonus > 0
          ? {
              ...heroStats,
              nextWaveBonusUlt: Math.min(100, heroStats.nextWaveBonusUlt + totalUltBonus),
            }
          : heroStats;
      if (nextHeroStats !== heroStats) {
        setHeroStats(nextHeroStats);
      }
      const nextTelemetry: RunTelemetry = {
        ...runTelemetry,
        bestCupDrop: Math.max(runTelemetry.bestCupDrop, collectedBalls),
        pulsesUsed: (runTelemetry.pulsesUsed ?? 0) + pulsesUsed,
      };
      setRunTelemetry(nextTelemetry);
      const activeSeedNum =
        gameMode === 'daily' ? dailyChallenge.seed : parseRunSeedCode(runSeedCode);
      const nextShopCards = draftUpgradeCards(3, wave, nextHeroStats, directorMemory, activeSeedNum);
      const ascDef = ASCENSION_DEFS[nextHeroStats.ascensionLevel ?? 0];
      const nextRerollCost = nextHeroStats.runRelics.includes('taquara_flute')
        ? 0
        : 3 + ascDef.rerollCostBonus;
      setShopCards(nextShopCards);
      setPurchasedCardIds([]);
      setAltarPicksUsed(0);
      setRerollCost(nextRerollCost);

      const shrineChest = activeTrail === 'ancient_shrine' || guaranteedChestAfterWave;
      const openChest =
        shrineChest ||
        (gameMode === 'boss_rush' && wave < 5) ||
        (gameMode !== 'boss_rush' && wave % 5 === 0);
      const openEvent =
        !openChest && gameMode !== 'boss_rush' && (wave % 10 === 3 || wave % 10 === 7);

      let nextEventId: FolkloreEventId = currentEventId;
      let nextSeenEventIds: FolkloreEventId[] = seenEventIds;
      if (openEvent) {
        const pickedEvent = pickFolkloreEvent(wave, activeChapter.id, seenEventIds, activeSeedNum);
        nextEventId = pickedEvent.id;
        nextSeenEventIds = Array.from(new Set<FolkloreEventId>([...seenEventIds, pickedEvent.id]));
        setCurrentEventId(nextEventId);
        setSeenEventIds(nextSeenEventIds);
      }
      if (shrineChest) {
        setGuaranteedChestAfterWave(false);
      }

      const nextPhase: ActiveRunSnapshot['phase'] = openChest
        ? 'chest'
        : openEvent
          ? 'event'
          : 'upgrade';
      const nextChestOptions = openChest ? draftRunRelics(nextHeroStats.runRelics, 3) : [];
      if (openChest) {
        setChestOptions(nextChestOptions);
      }
      persistSnapshot({
        version: 1,
        savedAt: Date.now(),
        gameMode,
        wave,
        phase: nextPhase,
        selectedChapter: save.selectedChapter,
        heroStats: nextHeroStats,
        ballsBank: nextBalls,
        runGoldEarned: nextGoldRun,
        runTelemetry: nextTelemetry,
        directorMemory,
        shopCardIds: nextShopCards.map((c) => c.id),
        purchasedCardIds: [],
        altarPicksUsed: 0,
        rerollCost: nextRerollCost,
        chestOptionIds: nextChestOptions.map((r) => r.id),
        dailyDateKey: gameMode === 'daily' ? dailyChallenge.dateKey : undefined,
        activeTrail,
        currentEventId: nextEventId,
        seenEventIds: nextSeenEventIds,
        guaranteedChestAfterWave: false,
      });
      setPhase(nextPhase);
    },
    [
      wave,
      gameMode,
      activeChapter.id,
      activeTrail,
      guaranteedChestAfterWave,
      currentEventId,
      seenEventIds,
      ballsBank,
      runGoldEarned,
      heroStats,
      runTelemetry,
      directorMemory,
      save.selectedChapter,
      dailyChallenge.dateKey,
      runSeedCode,
      dailyChallenge.seed,
      updateSave,
      persistSnapshot,
    ]
  );

  const handleSelectRunRelic = useCallback(
    (choice: RunRelicId | 'fallback' | 'skip_chest') => {
      sound.playBuyCard();
      let nextStats = heroStats;
      let nextBalls = ballsBank;
      let nextGoldRun = runGoldEarned;
      let nextReroll = rerollCost;
      if (choice === 'fallback') {
        nextBalls += 8;
        nextGoldRun += 50;
        setBallsBank(nextBalls);
        setRunGoldEarned(nextGoldRun);
        updateSave((prev) => ({ ...prev, gold: prev.gold + 50 }));
      } else if (choice === 'skip_chest') {
        nextBalls += 4;
        nextGoldRun += 35;
        setBallsBank(nextBalls);
        setRunGoldEarned(nextGoldRun);
        updateSave((prev) => ({ ...prev, gold: prev.gold + 35 }));
      } else {
        nextStats = applyRunRelicImmediate(heroStats, choice);
        setHeroStats(nextStats);
        updateSave((prev) => ({
          ...prev,
          discoveredRelics: Array.from(new Set([...(prev.discoveredRelics ?? []), choice])),
        }));
        if (choice === 'taquara_flute') {
          nextReroll = 0;
          setRerollCost(0);
        }
      }
      persistSnapshot({
        version: 1,
        savedAt: Date.now(),
        gameMode,
        wave,
        phase: 'upgrade',
        selectedChapter: save.selectedChapter,
        heroStats: nextStats,
        ballsBank: nextBalls,
        runGoldEarned: nextGoldRun,
        runTelemetry,
        directorMemory,
        shopCardIds: shopCards.map((c) => c.id),
        purchasedCardIds,
        rerollCost: nextReroll,
        chestOptionIds: [],
        dailyDateKey: gameMode === 'daily' ? dailyChallenge.dateKey : undefined,
      });
      setPhase('upgrade');
    },
    [
      heroStats,
      ballsBank,
      runGoldEarned,
      rerollCost,
      gameMode,
      wave,
      save.selectedChapter,
      runTelemetry,
      directorMemory,
      shopCards,
      purchasedCardIds,
      dailyChallenge.dateKey,
      updateSave,
      persistSnapshot,
    ]
  );

  const handleSelectEventChoice = useCallback(
    (choiceId: string) => {
      const result = applyFolkloreEventChoice(currentEventId, choiceId, heroStats, {
        runGold: runGoldEarned,
        ballsBank,
      });
      if (result.grantRelicId || result.upgradedCardName) {
        sound.playEvolutionStinger();
      } else {
        sound.playBuyCard();
      }
      const nextBalls = ballsBank + result.bonusBalls;
      const nextGoldRun = Math.max(0, runGoldEarned + result.bonusGold - result.goldCost);
      const nextGuaranteedChest = Boolean(
        guaranteedChestAfterWave || result.grantChestAfterNextWave
      );
      setHeroStats(result.nextStats);
      if (result.bonusGold > 0 || result.goldCost > 0) {
        setRunGoldEarned(nextGoldRun);
        updateSave((prev) => ({
          ...prev,
          gold: Math.max(0, prev.gold + result.bonusGold - result.goldCost),
        }));
      }
      if (result.bonusBalls > 0) {
        setBallsBank(nextBalls);
      }
      if (nextGuaranteedChest !== guaranteedChestAfterWave) {
        setGuaranteedChestAfterWave(nextGuaranteedChest);
      }
      persistSnapshot({
        version: 1,
        savedAt: Date.now(),
        gameMode,
        wave,
        phase: 'upgrade',
        selectedChapter: save.selectedChapter,
        heroStats: result.nextStats,
        ballsBank: nextBalls,
        runGoldEarned: nextGoldRun,
        runTelemetry,
        directorMemory,
        shopCardIds: shopCards.map((c) => c.id),
        purchasedCardIds,
        rerollCost,
        chestOptionIds: [],
        dailyDateKey: gameMode === 'daily' ? dailyChallenge.dateKey : undefined,
        activeTrail,
        currentEventId,
        seenEventIds,
        guaranteedChestAfterWave: nextGuaranteedChest,
      });
      setPhase('upgrade');
    },
    [
      currentEventId,
      seenEventIds,
      activeTrail,
      guaranteedChestAfterWave,
      heroStats,
      ballsBank,
      runGoldEarned,
      gameMode,
      wave,
      save.selectedChapter,
      runTelemetry,
      directorMemory,
      shopCards,
      purchasedCardIds,
      rerollCost,
      dailyChallenge.dateKey,
      updateSave,
      persistSnapshot,
    ]
  );

  const handleBuyCard = useCallback(
    (card: UpgradeCard) => {
      const currentStack = heroStats.acquiredSkills[card.id] ?? 0;
      const cost = getCardDynamicCost(card, currentStack);
      if (altarPicksUsed >= maxAltarPicks || purchasedCardIds.includes(card.id) || ballsBank < cost) return;

      const result = applyUpgradeCardToStats(heroStats, card);
      const nextBalls = ballsBank - cost;
      const nextStats: RunHeroStats = {
        ...result.nextStats,
        lockedCardId: result.nextStats.lockedCardId === card.id ? null : result.nextStats.lockedCardId,
      };
      const nextPurchased = [...purchasedCardIds, card.id];
      const nextPicksUsed = altarPicksUsed + 1;

      const completedSyn = willCompleteSynergy(heroStats.acquiredSkills, card);
      const evoState = getCardEvolutionState(currentStack);

      if (result.newlyUnlockedFusions.length > 0) {
        sound.playEvolutionStinger();
        const topFusion =
          result.newlyUnlockedFusions.find((r) => r.kind === 'supreme') ??
          result.newlyUnlockedFusions[0];
        setAwakeningNotice({
          title: topFusion.name,
          subtitle:
            topFusion.kind === 'supreme'
              ? 'ARMA SUPREMA DESPERTADA!'
              : 'FUSÃO ANCESTRAL DESPERTADA!',
          effect: topFusion.combatEffect,
          kind: topFusion.kind,
        });
        const newIds = result.newlyUnlockedFusions.map((r) => r.id);
        updateSave((prev) => ({
          ...prev,
          discoveredFusions: Array.from(
            new Set([...(prev.discoveredFusions ?? []), ...newIds])
          ),
        }));
      } else if (result.corruptedJustAwakened) {
        sound.playBossEnrage();
        setAwakeningNotice({
          title: result.corruptedJustAwakened.name,
          subtitle: 'MUTAÇÃO CORROMPIDA DESPERTADA!',
          effect: `${result.corruptedJustAwakened.bonus} (${result.corruptedJustAwakened.tradeOff})`,
          kind: 'corrupted',
        });
      } else if (completedSyn || evoState.isEvolved) {
        sound.playEvolutionStinger();
      } else {
        sound.playBuyCard();
      }

      setBallsBank(nextBalls);
      setHeroStats(nextStats);
      setPurchasedCardIds(nextPurchased);
      setAltarPicksUsed(nextPicksUsed);
      persistSnapshot({
        version: 1,
        savedAt: Date.now(),
        gameMode,
        wave,
        phase: 'upgrade',
        selectedChapter: save.selectedChapter,
        heroStats: nextStats,
        ballsBank: nextBalls,
        runGoldEarned,
        runTelemetry,
        directorMemory,
        shopCardIds: shopCards.map((c) => c.id),
        purchasedCardIds: nextPurchased,
        altarPicksUsed: nextPicksUsed,
        rerollCost,
        chestOptionIds: [],
        dailyDateKey: gameMode === 'daily' ? dailyChallenge.dateKey : undefined,
      });
    },
    [
      altarPicksUsed,
      maxAltarPicks,
      ballsBank,
      heroStats,
      purchasedCardIds,
      gameMode,
      wave,
      save.selectedChapter,
      runGoldEarned,
      runTelemetry,
      directorMemory,
      shopCards,
      rerollCost,
      dailyChallenge.dateKey,
      updateSave,
      persistSnapshot,
    ]
  );

  const handleSelectFocusedRoot = useCallback((heroId: HeroId, rootId: string) => {
    setSelectedRootsByHero((prev) => ({ ...prev, [heroId]: rootId }));
  }, []);

  const handleToggleLockCard = useCallback(
    (cardId: string) => {
      if (purchasedCardIds.includes(cardId)) return;
      sound.playUiClick();
      const nextLocked = heroStats.lockedCardId === cardId ? null : cardId;
      const nextStats: RunHeroStats = { ...heroStats, lockedCardId: nextLocked };
      setHeroStats(nextStats);
      persistSnapshot({
        version: 1,
        savedAt: Date.now(),
        gameMode,
        wave,
        phase: 'upgrade',
        selectedChapter: save.selectedChapter,
        heroStats: nextStats,
        ballsBank,
        runGoldEarned,
        runTelemetry,
        directorMemory,
        shopCardIds: shopCards.map((c) => c.id),
        purchasedCardIds,
        altarPicksUsed,
        rerollCost,
        chestOptionIds: [],
        dailyDateKey: gameMode === 'daily' ? dailyChallenge.dateKey : undefined,
      });
    },
    [
      altarPicksUsed,
      ballsBank,
      dailyChallenge.dateKey,
      directorMemory,
      gameMode,
      heroStats,
      persistSnapshot,
      purchasedCardIds,
      rerollCost,
      runGoldEarned,
      runTelemetry,
      save.selectedChapter,
      shopCards,
      wave,
    ]
  );

  const handleBanishCard = useCallback(
    (cardId: string) => {
      const remaining = heroStats.banishesRemaining ?? 0;
      if (remaining <= 0 || altarPicksUsed >= maxAltarPicks || purchasedCardIds.includes(cardId)) {
        return;
      }
      sound.playPegHit(0.78);
      const nextBanned = Array.from(new Set([...(heroStats.bannedCardIds ?? []), cardId]));
      const nextStats: RunHeroStats = {
        ...heroStats,
        bannedCardIds: nextBanned,
        banishesRemaining: remaining - 1,
        lockedCardId: heroStats.lockedCardId === cardId ? null : heroStats.lockedCardId,
      };
      const existingIds = new Set(shopCards.map((c) => c.id));
      const activeSeedNum =
        gameMode === 'daily' ? dailyChallenge.seed : parseRunSeedCode(runSeedCode);
      const candidates = draftUpgradeCards(
        6,
        wave,
        { ...nextStats, lockedCardId: null },
        directorMemory,
        activeSeedNum + remaining * 131
      ).filter((c) => !existingIds.has(c.id) && !nextBanned.includes(c.id));
      const replacement = candidates[0];
      const nextCards = replacement
        ? shopCards.map((c) => (c.id === cardId ? replacement : c))
        : shopCards.filter((c) => c.id !== cardId);
      setHeroStats(nextStats);
      setShopCards(nextCards);
      persistSnapshot({
        version: 1,
        savedAt: Date.now(),
        gameMode,
        wave,
        phase: 'upgrade',
        selectedChapter: save.selectedChapter,
        heroStats: nextStats,
        ballsBank,
        runGoldEarned,
        runTelemetry,
        directorMemory,
        shopCardIds: nextCards.map((c) => c.id),
        purchasedCardIds,
        altarPicksUsed,
        rerollCost,
        chestOptionIds: [],
        dailyDateKey: gameMode === 'daily' ? dailyChallenge.dateKey : undefined,
      });
    },
    [
      altarPicksUsed,
      ballsBank,
      dailyChallenge.dateKey,
      dailyChallenge.seed,
      directorMemory,
      gameMode,
      heroStats,
      maxAltarPicks,
      persistSnapshot,
      purchasedCardIds,
      rerollCost,
      runGoldEarned,
      runSeedCode,
      runTelemetry,
      save.selectedChapter,
      shopCards,
      wave,
    ]
  );

  const handleReroll = useCallback(() => {
    if (altarPicksUsed >= maxAltarPicks || ballsBank < rerollCost) return;
    sound.playPegHit(1.3);
    const updatedMemory = updateDirectorMemoryAfterOffer(
      directorMemory,
      shopCards,
      purchasedCardIds,
      heroStats
    );
    const nextBalls = ballsBank - rerollCost;
    const activeSeedNum =
      gameMode === 'daily' ? dailyChallenge.seed : parseRunSeedCode(runSeedCode);
    const nextCards = draftUpgradeCards(3, wave, heroStats, updatedMemory, activeSeedNum);
    const ascDef = ASCENSION_DEFS[heroStats.ascensionLevel ?? 0];
    const baseReroll = 3 + ascDef.rerollCostBonus;
    const nextRerollCost = rerollCost === 0 ? baseReroll : rerollCost + 2;
    setDirectorMemory(updatedMemory);
    setBallsBank(nextBalls);
    setShopCards(nextCards);
    setPurchasedCardIds([]);
    setRerollCost(nextRerollCost);
    persistSnapshot({
      version: 1,
      savedAt: Date.now(),
      gameMode,
      wave,
      phase: 'upgrade',
      selectedChapter: save.selectedChapter,
      heroStats,
      ballsBank: nextBalls,
      runGoldEarned,
      runTelemetry,
      directorMemory: updatedMemory,
      shopCardIds: nextCards.map((c) => c.id),
      purchasedCardIds: [],
      altarPicksUsed,
      rerollCost: nextRerollCost,
      chestOptionIds: [],
      dailyDateKey: gameMode === 'daily' ? dailyChallenge.dateKey : undefined,
    });
  }, [
    altarPicksUsed,
    maxAltarPicks,
    ballsBank,
    rerollCost,
    wave,
    heroStats,
    directorMemory,
    shopCards,
    purchasedCardIds,
    gameMode,
    save.selectedChapter,
    runGoldEarned,
    runTelemetry,
    dailyChallenge.dateKey,
    persistSnapshot,
  ]);

  const handleNextWave = useCallback(() => {
    const nextMemory = updateDirectorMemoryAfterOffer(
      directorMemory,
      shopCards,
      purchasedCardIds,
      heroStats
    );
    const nextWave = wave + 1;
    const nextTrail: TrailModifierId | undefined =
      gameMode === 'boss_rush' ? undefined : selectedNextTrail;
    setAwakeningNotice(null);
    setBattleHudMeta(null);
    setDirectorMemory(nextMemory);
    setActiveTrail(nextTrail);
    setSelectedNextTrail('safe_clearing');
    setWave(nextWave);
    persistSnapshot({
      version: 1,
      savedAt: Date.now(),
      gameMode,
      wave: nextWave,
      phase: 'battle',
      selectedChapter: save.selectedChapter,
      heroStats,
      ballsBank,
      runGoldEarned,
      runTelemetry,
      directorMemory: nextMemory,
      shopCardIds: [],
      purchasedCardIds: [],
      rerollCost: 3,
      chestOptionIds: [],
      dailyDateKey: gameMode === 'daily' ? dailyChallenge.dateKey : undefined,
      activeTrail: nextTrail,
      currentEventId,
      seenEventIds,
      guaranteedChestAfterWave,
    });
    setPhase('battle');
  }, [
    directorMemory,
    shopCards,
    purchasedCardIds,
    heroStats,
    wave,
    gameMode,
    selectedNextTrail,
    currentEventId,
    seenEventIds,
    guaranteedChestAfterWave,
    save.selectedChapter,
    ballsBank,
    runGoldEarned,
    runTelemetry,
    dailyChallenge.dateKey,
    persistSnapshot,
  ]);

  const handleContinueEndless = useCallback(() => {
    setPhase('cup_drop');
  }, []);

  const heroDef = useMemo(() => HEROES[heroStats.heroId], [heroStats.heroId]);
  const hpPercent = Math.max(0, Math.min(100, (heroStats.hp / heroStats.maxHp) * 100));
  const menuBackdropUrl = useMemo(() => {
    if (gameMode === 'daily') return CHAPTERS[dailyChallenge.chapterId].bgUrl;
    return CHAPTERS[save.selectedChapter].bgUrl;
  }, [gameMode, dailyChallenge.chapterId, save.selectedChapter]);
  const fireflies = useMemo(
    () => [
      { left: '6%', top: '76%', delay: '0s', dur: '8.5s', size: 4 },
      { left: '14%', top: '38%', delay: '1.4s', dur: '10.2s', size: 3 },
      { left: '22%', top: '84%', delay: '2.8s', dur: '9.1s', size: 4 },
      { left: '31%', top: '24%', delay: '0.6s', dur: '11.4s', size: 3 },
      { left: '42%', top: '72%', delay: '3.2s', dur: '8.8s', size: 3 },
      { left: '53%', top: '31%', delay: '1.9s', dur: '10.6s', size: 4 },
      { left: '64%', top: '81%', delay: '0.9s', dur: '9.6s', size: 3 },
      { left: '72%', top: '42%', delay: '2.4s', dur: '11.1s', size: 4 },
      { left: '81%', top: '68%', delay: '4.1s', dur: '8.2s', size: 3 },
      { left: '88%', top: '27%', delay: '1.1s', dur: '10.4s', size: 4 },
      { left: '93%', top: '79%', delay: '3.6s', dur: '9.4s', size: 3 },
      { left: '48%', top: '58%', delay: '2.1s', dur: '12.0s', size: 3 },
    ],
    []
  );
  const chaliceSynergyActive = useMemo(
    () => getActiveSynergies(heroStats.acquiredSkills).includes('Cálice'),
    [heroStats.acquiredSkills]
  );
  const parsedRunSeed = useMemo(() => parseRunSeedCode(runSeedCode), [runSeedCode]);
  const battleDailySeed = gameMode === 'daily' ? dailyChallenge.seed : parsedRunSeed;
  const trailOptions = useMemo(() => {
    if (gameMode === 'boss_rush') return undefined;
    return getTrailChoicePair(wave + 1, activeChapter.id, battleDailySeed);
  }, [gameMode, wave, activeChapter.id, battleDailySeed]);
  const activeRunSynergies = useMemo(
    () => getActiveSynergies(heroStats.acquiredSkills),
    [heroStats.acquiredSkills]
  );
  const nextWavePreview = useMemo(() => {
    if (phase !== 'upgrade') return null;
    const nextWave = wave + 1;
    const nextChapter =
      gameMode === 'boss_rush'
        ? CHAPTERS[((((nextWave - 1) % 5) + 1) as ChapterId)]
        : gameMode === 'abyss_frenzy'
          ? CHAPTERS[(((Math.floor((nextWave - 1) / 5) % 5) + 1) as ChapterId)]
          : activeChapter;
    const nextDirector = evaluateWaveDirector(nextWave, nextChapter, heroStats, directorMemory);
    return previewWaveComposition(
      nextWave,
      nextChapter,
      nextDirector,
      gameMode,
      heroStats.dailyMutators,
      battleDailySeed,
      heroStats.ascensionLevel ?? 0
    );
  }, [phase, wave, gameMode, activeChapter, heroStats, directorMemory, battleDailySeed]);
  const skillBadges = useMemo(() => {
    return Object.entries(heroStats.acquiredSkills).map(([id, count]) => {
      const card = UPGRADE_CARDS.find((c) => c.id === id);
      const evolved = count >= 2;
      return { id, name: card?.name ?? id, count, evolved };
    });
  }, [heroStats.acquiredSkills]);

  const isFullStage = phase === 'battle' || phase === 'cup_drop';

  return (
    <div
      className={`relative bg-[#0c0a08] text-[#f5efe6] flex flex-col overflow-x-hidden ${
        isFullStage ? 'h-screen overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Full-Bleed Living Sanctuary Backdrop (oculto atrás do canvas em tela cheia para poupar GPU/blur) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {!isFullStage && (
          <img
            src={phase === 'menu' ? menuBackdropUrl : activeChapter.bgUrl}
            alt=""
            className={`h-full w-full object-cover [image-rendering:pixelated] transition-opacity duration-500 ${
              phase === 'menu' ? 'opacity-55 scale-[1.03]' : 'opacity-20 blur-[1px]'
            }`}
          />
        )}
        <div
          className={`absolute inset-0 ${
            phase === 'menu'
              ? 'bg-gradient-to-b from-[#0c0a08]/78 via-[#0c0a08]/48 to-[#0c0a08]/95'
              : 'bg-gradient-to-b from-[#0c0a08]/88 via-[#0c0a08]/80 to-[#0c0a08]/96'
          }`}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(217,119,6,0.14),transparent_58%)]" />
        {phase === 'menu' &&
          fireflies.map((ff, idx) => (
            <span
              key={idx}
              className="animate-firefly absolute rounded-full bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)]"
              style={{
                left: ff.left,
                top: ff.top,
                width: `${ff.size}px`,
                height: `${ff.size}px`,
                animationDelay: ff.delay,
                animationDuration: ff.dur,
              }}
            />
          ))}
      </div>

      {/* Diegetic Sanctuary Top Bar */}
      <Onboarding />
      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} />
      <header className="relative z-20 border-b-2 border-[#5c4328]/85 bg-[#0b0e14]/96 backdrop-blur-md shadow-[0_4px_16px_rgba(0,0,0,0.62)] sticky top-0">
        <div
          className={`mx-auto min-h-[60px] px-3 xl:px-4 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 xl:gap-3 ${
            isFullStage ? 'max-w-none py-1.5' : 'max-w-6xl 2xl:max-w-7xl py-2'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0 shrink">
            {phase === 'menu' ? (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#f59e0b] bg-[#111622] shadow-[0_0_14px_rgba(245,158,11,0.28)]">
                <img
                  src="./art/calice-marajoara.png"
                  alt="Cálice de Brasa"
                  className="h-8 w-8 object-contain [image-rendering:pixelated]"
                />
              </div>
            ) : (
              <img
                src={heroDef.portraitUrl}
                alt={heroDef.name}
                className="h-10 w-10 shrink-0 object-cover border-2 border-[#f59e0b] [image-rendering:pixelated]"
              />
            )}
            <div className="min-w-0">
              <div className="font-display text-sm sm:text-base font-black tracking-wide text-[#fef3c7] leading-tight whitespace-nowrap">
                CÁLICE <span className="text-[#f59e0b]">DE BRASA</span>
              </div>
              {phase === 'menu' ? (
                <div className="text-[11px] text-[#c7b396] whitespace-nowrap">
                  Santuário da Vanguarda
                </div>
              ) : (
                <div className="text-[10.5px] xl:text-[11px] text-[#c7b396] flex items-center gap-1 whitespace-nowrap min-w-0 overflow-hidden">
                  <span className="text-[#e8dcc8] font-medium shrink-0">{heroDef.name}</span>
                  <span className="text-[#5c4328] shrink-0">·</span>
                  <span
                    title={activeChapter.name}
                    className="truncate max-w-[150px] 2xl:max-w-none"
                  >
                    {activeChapter.name}
                  </span>
                  <span className="text-[#5c4328] shrink-0">·</span>
                  <span className="font-mono-num text-[#fef3c7] font-semibold shrink-0">
                    Onda {wave}
                    {wave > activeChapter.wavesPerChapter ? ' (Inf)' : `/${activeChapter.wavesPerChapter}`}
                  </span>
                  {phase === 'battle' && battleHudMeta && (
                    <>
                      <span className="text-[#5c4328] shrink-0">·</span>
                      <span className="font-mono-num text-amber-200/95 font-semibold shrink-0">
                        {battleHudMeta.defeatedCount}/{battleHudMeta.totalEnemiesInWave}
                      </span>
                      {battleHudMeta.anomalyName && (
                        <span
                          className="ml-1 inline-flex shrink-0 items-center border bg-[#111622]/90 px-1.5 py-0.25 text-[9px] font-mono-num font-bold uppercase tracking-wider"
                          style={{
                            borderColor: battleHudMeta.anomalyColor ?? '#f59e0b',
                            color: battleHudMeta.anomalyColor ?? '#fbbf24',
                          }}
                        >
                          ✦ {battleHudMeta.anomalyName}
                        </span>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {phase === 'menu' ? (
            <div className="flex flex-nowrap items-center gap-2.5 font-mono-num shrink-0">
              <div className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 border border-[#f59e0b]/75 bg-[#111622]/90 px-2.5 py-1 text-xs">
                <Coins className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span className="font-black text-amber-300">{save.gold}</span>
              </div>
              <div className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 border border-[#5c4328] bg-[#111622]/85 px-2.5 py-1 text-xs">
                <Trophy className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span className="text-[10px] uppercase text-[#a99375] hidden sm:inline">Onda</span>
                <span className="font-black text-[#f5efe6]">{save.bestWave}</span>
              </div>
              <div
                title={`Maior Crítico: ${save.highestCrit} • Abates: ${save.totalKills}`}
                className="hidden md:inline-flex items-center gap-2.5 text-[11px] text-[#b9a487] pl-1"
              >
                <span className="inline-flex items-center gap-1">
                  <Zap className="w-3 h-3 text-rose-400/80" />
                  {save.highestCrit}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Skull className="w-3 h-3 text-emerald-400/80" />
                  {save.totalKills}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-nowrap items-center gap-2 shrink-0 font-mono-num">
              <div className="flex items-center gap-2 border-2 border-[#5c4328] bg-[#111622]/95 px-2.5 py-1 min-w-[156px] 2xl:min-w-[205px]">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-[10.5px] font-bold mb-0.5 whitespace-nowrap">
                    <span className={hpPercent < 35 ? 'text-rose-300' : 'text-emerald-300'}>
                      HP {Math.ceil(heroStats.hp)} / {heroStats.maxHp}
                    </span>
                    {heroStats.shield > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-cyan-300 ml-2">
                        <Shield className="w-3 h-3" />
                        {Math.ceil(heroStats.shield)}
                      </span>
                    )}
                  </div>
                  <div className="relative h-2 w-full bg-[#0b0e14] border border-[#5c4328]/80 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        hpPercent < 35 ? 'bg-rose-500' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${hpPercent}%` }}
                    />
                    {heroStats.shield > 0 && (
                      <div
                        className="absolute inset-x-0 bottom-0 h-[2.5px] bg-cyan-400/95 transition-all duration-150"
                        style={{
                          width: `${Math.min(100, (heroStats.shield / Math.max(1, heroStats.maxHp)) * 100)}%`,
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 border-2 border-[#f59e0b]/85 bg-[#111622]/95 px-2 2xl:px-2.5 py-1.5 text-xs font-black text-amber-300">
                <Coins className="w-3.5 h-3.5 text-[#f59e0b]" />+{runGoldEarned + liveWaveGold} Ouro
              </div>

              <div className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 border-2 border-[#5c4328] bg-[#111622]/95 px-2 2xl:px-2.5 py-1.5 text-xs font-black text-[#fef3c7]">
                <Sparkles className="w-3.5 h-3.5 text-[#f59e0b]" />
                {ballsBank + liveWaveBalls} Esferas
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {phase === 'battle' && (
              <PixelButton
                variant={speedMultiplier === 2 ? 'gold' : 'obsidian'}
                size="sm"
                onClick={toggleSpeed}
                title={`Velocidade ${speedMultiplier}×`}
                className="font-mono-num shrink-0 whitespace-nowrap px-2.5 py-1.5"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline">Speed </span>{speedMultiplier}×
              </PixelButton>
            )}

            <PixelButton
              variant="obsidian"
              size="sm"
              onClick={() => setShowSettings(true)}
              title="Configurações"
              className="shrink-0 whitespace-nowrap px-2.5 py-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
            </PixelButton>

            <PixelButton
              variant="obsidian"
              size="sm"
              onClick={toggleMute}
              title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
              className="shrink-0 whitespace-nowrap px-2.5 py-1.5"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span className="hidden 2xl:inline">{muted ? 'Mudo' : 'Áudio'}</span>
            </PixelButton>

            {phase !== 'menu' && (
              <PixelButton
                variant="obsidian"
                size="sm"
                onClick={() => {
                  if (
                    phase === 'battle' ||
                    phase === 'cup_drop' ||
                    phase === 'chest' ||
                    phase === 'event' ||
                    phase === 'upgrade'
                  ) {
                    setConfirmExit(true);
                  } else {
                    setPhase('menu');
                  }
                }}
                title="Voltar ao Terreiro"
                className="shrink-0 whitespace-nowrap px-2.5 py-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                Menu
              </PixelButton>
            )}
          </div>
        </div>
        <div className="marajoara-divider opacity-70" aria-hidden="true" />
      </header>

      {/* Main Content */}
      <main
        className={
          isFullStage
            ? 'relative z-10 flex-1 min-h-0 w-full max-w-none p-0 flex flex-col overflow-hidden'
            : 'relative z-10 flex-1 mx-auto w-full max-w-6xl 2xl:max-w-7xl px-4 py-4 sm:py-5'
        }
      >
        <div key={phase} className={isFullStage ? 'flex-1 flex flex-col min-h-0' : 'animate-phase-in'}>
          {phase === 'menu' && (
            <MainMenu
              save={save}
              settings={settings}
              gameMode={gameMode}
              dailyChallenge={dailyChallenge}
              activeRun={activeRun}
              selectedOaths={selectedOaths}
              runSeedCode={runSeedCode}
              onChangeRunSeedCode={setRunSeedCode}
              onRandomizeRunSeed={handleRandomizeRunSeed}
              onSelectGameMode={setGameMode}
              onToggleOath={handleToggleOath}
              onSelectAscension={handleSelectAscension}
              onReplaySeed={handleReplaySeed}
              onSelectHero={handleSelectHero}
              onUnlockHero={handleUnlockHero}
              onSelectChapter={handleSelectChapter}
              onUpgradeEquipment={handleUpgradeEquipment}
              onClaimAchievement={handleClaimAchievement}
              onResumeRun={handleResumeRun}
              onDiscardActiveRun={handleDiscardActiveRun}
              onReplaceSave={handleReplaceSave}
              onUpdateSettings={updateSettings}
              onStartRun={handleStartRun}
              selectedRootsByHero={selectedRootsByHero}
              onSelectFocusedRoot={handleSelectFocusedRoot}
            />
          )}

          {phase === 'battle' && (
            <Suspense fallback={<StageLoadingFallback label="Preparando o Terreiro" />}>
              <BattleCanvas
                wave={wave}
                chapter={activeChapter}
                heroStats={heroStats}
                directorMemory={directorMemory}
                speedMultiplier={speedMultiplier}
                autoTurn={settings.autoTurn}
                onToggleAutoTurn={toggleAutoTurn}
                keybinds={settings.keybinds}
                shakeIntensity={settings.shakeIntensity}
                colorblindMode={settings.colorblindMode}
                reduceFlashes={settings.reduceFlashes}
                autoPauseOnBlur={settings.autoPauseOnBlur}
                isFirstRun={save.bestWave === 0}
                dailySeed={battleDailySeed}
                activeTrail={activeTrail}
                externalPaused={confirmExit || grimoireOpen}
                skillBadges={skillBadges}
                ballsBank={ballsBank}
                onOpenGrimoire={handleOpenGrimoire}
                onStatsSync={handleStatsSync}
                onWaveWon={handleWaveWon}
                onDefeat={handleDefeat}
                onAbandon={handleAbandonRun}
              />
            </Suspense>
          )}

          {phase === 'cup_drop' && (
            <Suspense fallback={<StageLoadingFallback label="Erguendo o Cálice" />}>
              <CupDropCanvas
                initialBalls={waveBallsEarned}
                wave={wave}
                chapterId={activeChapter.id}
                heroId={heroStats.heroId}
                gateBonusValue={heroStats.gateBonusValue}
                chaliceSynergyActive={chaliceSynergyActive}
                extraPulseCharges={heroStats.runRelics.includes('saci_pipe') ? 1 : 0}
                startFeverCharge={heroStats.runRelics.includes('brasa_marajoara') ? 35 : 0}
                feverDurationBonus={heroStats.runRelics.includes('brasa_marajoara') ? 1.5 : 0}
                upgradeGuardianOrbToFive={heroStats.runRelics.includes('colar_quartzo')}
                colorblindMode={settings.colorblindMode}
                autoPauseOnBlur={settings.autoPauseOnBlur}
                keybinds={settings.keybinds}
                externalPaused={confirmExit || grimoireOpen}
                onComplete={handleCupDropComplete}
              />
            </Suspense>
          )}

          {phase === 'chest' && (
            <Suspense fallback={<PanelLoadingFallback label="Abrindo Baú Ancestral" />}>
              <TreasureChestModal
                waveCleared={wave}
                options={chestOptions}
                ownedRelicCount={heroStats.runRelics.length}
                discoveredRelics={save.discoveredRelics ?? []}
                onSelect={handleSelectRunRelic}
              />
            </Suspense>
          )}

          {phase === 'event' && (
            <Suspense fallback={<PanelLoadingFallback label="Encruzilhada da Mata" />}>
              <EventModal
                waveCleared={wave}
                eventDef={FOLKLORE_EVENTS[currentEventId]}
                runGold={runGoldEarned}
                hasUpgradableCard={Object.keys(heroStats.acquiredSkills).some(
                  (id) => (heroStats.acquiredSkills[id] ?? 0) > 0
                )}
                onChoose={handleSelectEventChoice}
              />
            </Suspense>
          )}

          {phase === 'upgrade' && nextWavePreview && (
            <Suspense fallback={<PanelLoadingFallback label="Acendendo o Altar" />}>
              <UpgradeShop
                waveCleared={wave}
                ballsBank={ballsBank}
                rerollCost={rerollCost}
                cards={shopCards}
                purchasedCardIds={purchasedCardIds}
                picksUsed={altarPicksUsed}
                maxPicks={maxAltarPicks}
                heroStats={heroStats}
                nextWavePreview={nextWavePreview}
                chapterId={activeChapter.id}
                colorblindMode={settings.colorblindMode}
                externalPaused={confirmExit || grimoireOpen}
                awakeningNotice={awakeningNotice}
                trailOptions={trailOptions}
                selectedTrail={selectedNextTrail}
                onSelectTrail={setSelectedNextTrail}
                onOpenGrimoire={handleOpenGrimoire}
                onBuyCard={handleBuyCard}
                onToggleLockCard={handleToggleLockCard}
                onBanishCard={handleBanishCard}
                onReroll={handleReroll}
                onNextWave={handleNextWave}
              />
            </Suspense>
          )}

          {phase === 'victory' && (
            <PixelPanel
              variant="gold"
              className="overflow-hidden mx-auto max-w-xl p-8 text-center"
            >
              <img
                src="./art/bg-victory.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45 [image-rendering:pixelated]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0e14]/55 via-[#111622]/82 to-[#111622]/96"
              />
              <div className="relative z-10 space-y-5">
                <div className="mx-auto flex items-center justify-center">
                  <img
                    src={getHeroResultArtUrl(heroStats.heroId, 'special')}
                    alt={heroDef.name}
                    className="h-28 object-contain [image-rendering:pixelated] drop-shadow-[0_6px_18px_rgba(245,158,11,0.35)]"
                  />
                </div>
                <div>
                  <h2 className="font-display text-3xl font-black text-amber-400">
                    {gameMode === 'boss_rush'
                      ? 'Provação Concluída!'
                      : gameMode === 'daily'
                        ? dailyBonusAwarded
                          ? 'Ritual do Dia Purificado! (+150 Ouro)'
                          : 'Ritual do Dia Purificado!'
                        : VICTORY_TITLES[activeChapter.id]}
                  </h2>
                  <p className="mt-2 text-sm text-slate-300">
                    Você derrotou <span className="font-bold text-white">{activeChapter.bossName}</span>{' '}
                    em <span className="font-bold text-white">{activeChapter.name}</span> na Onda{' '}
                    {activeChapter.wavesPerChapter} e acumulou{' '}
                    <span className="font-bold text-amber-400 font-mono-num">
                      {runGoldEarned} Ouro
                    </span>
                    .
                  </p>
                </div>

                {/* Full Telemetry Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center font-mono-num">
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Onda</div>
                    <div className="text-base font-black text-white mt-0.5">{wave}</div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Ouro</div>
                    <div className="text-base font-black text-amber-400 mt-0.5">
                      {runGoldEarned}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Maior Crítico</div>
                    <div className="text-base font-black text-rose-300 mt-0.5">
                      {runTelemetry.highestCrit}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Dano Total</div>
                    <div className="text-base font-black text-amber-300 mt-0.5">
                      {runTelemetry.totalDamageDealt.toLocaleString('pt-BR')}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Abates</div>
                    <div className="text-base font-black text-emerald-300 mt-0.5">
                      {runTelemetry.totalKills}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Esquivas</div>
                    <div className="text-base font-black text-cyan-300 mt-0.5">
                      {runTelemetry.dodgesPerformed}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Supremos</div>
                    <div className="text-base font-black text-orange-300 mt-0.5">
                      {runTelemetry.ultimatesUsed}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Melhor Cálice</div>
                    <div className="text-base font-black text-yellow-300 mt-0.5">
                      {runTelemetry.bestCupDrop} ●
                    </div>
                  </div>
                </div>

                {lastRunSummary && (
                  <div className="flex flex-wrap items-center justify-center gap-2 border-2 border-amber-500/45 bg-[#0b0e14]/92 px-3 py-2 text-xs font-mono-num">
                    <span className="text-amber-300 font-bold">
                      DPS Médio:{' '}
                      {Math.round(
                        runTelemetry.totalDamageDealt /
                          Math.max(1, runTelemetry.durationSeconds ?? 1)
                      )}
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="text-emerald-300 font-bold">
                      +{lastRunSummary.masteryXp} XP Maestria ({heroDef.name})
                      {lastRunSummary.masteryLevelAfter > lastRunSummary.masteryLevelBefore
                        ? ` → Nv.${lastRunSummary.masteryLevelAfter}!`
                        : ''}
                    </span>
                    {lastRunSummary.completedContracts.length > 0 && (
                      <>
                        <span className="text-slate-600">•</span>
                        <span className="text-yellow-300 font-bold">
                          {lastRunSummary.completedContracts.length} Contrato(s) (+
                          {lastRunSummary.contractsGold} Ouro)
                        </span>
                      </>
                    )}
                  </div>
                )}

                {/* Build Summary Card */}
                <div className="border-2 border-[#5c4328]/80 bg-[#0b0e14]/92 p-3 text-left space-y-2 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-num">
                    <span className="font-pixel text-[9.5px] uppercase text-amber-400">
                      Build da Expedição
                    </span>
                    <span className="text-[#c7b396]">
                      Seed:{' '}
                      <strong className="text-amber-300">
                        {gameMode === 'daily' ? dailyChallenge.dateKey : runSeedCode}
                      </strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(heroStats.activeFusions ?? []).map((fid) => {
                      const rec = getFusionRecipeById(fid);
                      if (!rec) return null;
                      return (
                        <span
                          key={fid}
                          className="border border-amber-400/80 bg-amber-950/60 px-2 py-0.5 font-bold text-amber-200"
                        >
                          {rec.kind === 'supreme' ? '★' : '⚡'} {rec.name}
                        </span>
                      );
                    })}
                    {activeRunSynergies.map((cat) => {
                      const syn = SYNERGIES.find((s) => s.category === cat);
                      return (
                        <span
                          key={cat}
                          className="border border-emerald-400/65 bg-emerald-950/50 px-2 py-0.5 font-bold text-emerald-200"
                        >
                          ◆ {syn?.name ?? cat}
                        </span>
                      );
                    })}
                    {heroStats.runRelics.map((rid) => {
                      const rel = RUN_RELICS.find((r) => r.id === rid);
                      if (!rel) return null;
                      return (
                        <span
                          key={rid}
                          className="inline-flex items-center gap-1 border border-sky-400/60 bg-sky-950/45 px-1.5 py-0.5 font-bold text-sky-200"
                        >
                          <img
                            src={rel.imageUrl}
                            alt={rel.name}
                            className="h-3.5 w-3.5 object-contain [image-rendering:pixelated]"
                          />
                          {rel.name}
                        </span>
                      );
                    })}
                    {(runTelemetry.reactionsTriggered ?? 0) > 0 && (
                      <span className="border border-cyan-400/65 bg-cyan-950/50 px-2 py-0.5 font-bold text-cyan-200 font-mono-num">
                        ⚡ {runTelemetry.reactionsTriggered} Reações
                      </span>
                    )}
                    {(heroStats.activeFusions ?? []).length === 0 &&
                      activeRunSynergies.length === 0 &&
                      heroStats.runRelics.length === 0 && (
                        <span className="text-[#a99375]">
                          {Object.keys(heroStats.acquiredSkills).length} carta(s) consagrada(s)
                        </span>
                      )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                  <PixelButton variant="gold" onClick={handleContinueEndless}>
                    Continuar no Modo Infinito
                  </PixelButton>
                  <PixelButton variant="obsidian" onClick={handleStartRun}>
                    <RotateCcw className="w-4 h-4" />
                    Repetir Mesma Seed
                  </PixelButton>
                  <PixelButton variant="obsidian" onClick={() => setPhase('menu')}>
                    Voltar ao Terreiro
                  </PixelButton>
                </div>
              </div>
            </PixelPanel>
          )}

          {phase === 'defeat' && (
            <PixelPanel
              variant="crimson"
              className="overflow-hidden mx-auto max-w-xl p-8 text-center"
            >
              <img
                src="./art/bg-defeat.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45 [image-rendering:pixelated]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0e14]/55 via-[#111622]/82 to-[#111622]/96"
              />
              <div className="relative z-10 space-y-5">
                <div className="mx-auto flex items-center justify-center">
                  <img
                    src={getHeroResultArtUrl(heroStats.heroId, 'defeat')}
                    alt={heroDef.name}
                    className="h-24 object-contain [image-rendering:pixelated] opacity-85 grayscale-[25%]"
                  />
                </div>
                <h2 className="font-display text-3xl font-black text-rose-400">
                  Vigília Interrompida
                </h2>
                <p className="text-sm text-slate-300">
                  {heroDef.name} tombou na <span className="font-bold text-white">Onda {wave}</span>{' '}
                  em <span className="font-bold text-white">{activeChapter.name}</span>, trazendo{' '}
                  <span className="font-bold text-amber-400 font-mono-num">
                    {runGoldEarned} Ouro
                  </span>{' '}
                  para consagrar suas relíquias.
                </p>

                {/* Full Telemetry Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center font-mono-num">
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Onda</div>
                    <div className="text-base font-black text-white mt-0.5">{wave}</div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Ouro</div>
                    <div className="text-base font-black text-amber-400 mt-0.5">
                      {runGoldEarned}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Maior Crítico</div>
                    <div className="text-base font-black text-rose-300 mt-0.5">
                      {runTelemetry.highestCrit}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Dano Total</div>
                    <div className="text-base font-black text-amber-300 mt-0.5">
                      {runTelemetry.totalDamageDealt.toLocaleString('pt-BR')}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Abates</div>
                    <div className="text-base font-black text-emerald-300 mt-0.5">
                      {runTelemetry.totalKills}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Esquivas</div>
                    <div className="text-base font-black text-cyan-300 mt-0.5">
                      {runTelemetry.dodgesPerformed}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Supremos</div>
                    <div className="text-base font-black text-orange-300 mt-0.5">
                      {runTelemetry.ultimatesUsed}
                    </div>
                  </div>
                  <div className="border-2 border-slate-800 bg-[#0b0e14]/92 p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">Melhor Onda</div>
                    <div className="text-base font-black text-amber-300 mt-0.5">
                      {save.bestWave}
                    </div>
                  </div>
                </div>

                {lastRunSummary && (
                  <div className="flex flex-wrap items-center justify-center gap-2 border-2 border-rose-500/40 bg-[#0b0e14]/92 px-3 py-2 text-xs font-mono-num">
                    <span className="text-amber-300 font-bold">
                      DPS Médio:{' '}
                      {Math.round(
                        runTelemetry.totalDamageDealt /
                          Math.max(1, runTelemetry.durationSeconds ?? 1)
                      )}
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="text-emerald-300 font-bold">
                      +{lastRunSummary.masteryXp} XP Maestria ({heroDef.name})
                      {lastRunSummary.masteryLevelAfter > lastRunSummary.masteryLevelBefore
                        ? ` → Nv.${lastRunSummary.masteryLevelAfter}!`
                        : ''}
                    </span>
                    {lastRunSummary.completedContracts.length > 0 && (
                      <>
                        <span className="text-slate-600">•</span>
                        <span className="text-yellow-300 font-bold">
                          {lastRunSummary.completedContracts.length} Contrato(s) (+
                          {lastRunSummary.contractsGold} Ouro)
                        </span>
                      </>
                    )}
                  </div>
                )}

                {/* Build Summary Card */}
                <div className="border-2 border-[#5c4328]/80 bg-[#0b0e14]/92 p-3 text-left space-y-2 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-num">
                    <span className="font-pixel text-[9.5px] uppercase text-amber-400">
                      Build da Expedição
                    </span>
                    <span className="text-[#c7b396]">
                      Melhor Cálice:{' '}
                      <strong className="text-yellow-300">{runTelemetry.bestCupDrop} ●</strong> •
                      Seed:{' '}
                      <strong className="text-amber-300">
                        {gameMode === 'daily' ? dailyChallenge.dateKey : runSeedCode}
                      </strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(heroStats.activeFusions ?? []).map((fid) => {
                      const rec = getFusionRecipeById(fid);
                      if (!rec) return null;
                      return (
                        <span
                          key={fid}
                          className="border border-amber-400/80 bg-amber-950/60 px-2 py-0.5 font-bold text-amber-200"
                        >
                          {rec.kind === 'supreme' ? '★' : '⚡'} {rec.name}
                        </span>
                      );
                    })}
                    {activeRunSynergies.map((cat) => {
                      const syn = SYNERGIES.find((s) => s.category === cat);
                      return (
                        <span
                          key={cat}
                          className="border border-emerald-400/65 bg-emerald-950/50 px-2 py-0.5 font-bold text-emerald-200"
                        >
                          ◆ {syn?.name ?? cat}
                        </span>
                      );
                    })}
                    {heroStats.runRelics.map((rid) => {
                      const rel = RUN_RELICS.find((r) => r.id === rid);
                      if (!rel) return null;
                      return (
                        <span
                          key={rid}
                          className="inline-flex items-center gap-1 border border-sky-400/60 bg-sky-950/45 px-1.5 py-0.5 font-bold text-sky-200"
                        >
                          <img
                            src={rel.imageUrl}
                            alt={rel.name}
                            className="h-3.5 w-3.5 object-contain [image-rendering:pixelated]"
                          />
                          {rel.name}
                        </span>
                      );
                    })}
                    {(runTelemetry.reactionsTriggered ?? 0) > 0 && (
                      <span className="border border-cyan-400/65 bg-cyan-950/50 px-2 py-0.5 font-bold text-cyan-200 font-mono-num">
                        ⚡ {runTelemetry.reactionsTriggered} Reações
                      </span>
                    )}
                    {(heroStats.activeFusions ?? []).length === 0 &&
                      activeRunSynergies.length === 0 &&
                      heroStats.runRelics.length === 0 && (
                        <span className="text-[#a99375]">
                          {Object.keys(heroStats.acquiredSkills).length} carta(s) consagrada(s)
                        </span>
                      )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                  <PixelButton variant="gold" onClick={handleStartRun}>
                    <RotateCcw className="w-4 h-4" />
                    Repetir Mesma Seed
                  </PixelButton>
                  <PixelButton variant="obsidian" onClick={() => setPhase('menu')}>
                    Aprimorar Relíquias
                  </PixelButton>
                </div>
              </div>
            </PixelPanel>
          )}
        </div>
      </main>

      {grimoireOpen && (
        <Suspense fallback={<ModalLoadingFallback />}>
          <RunGrimoireModal
            heroStats={heroStats}
            wave={wave}
            chapterName={activeChapter.name}
            ballsBank={ballsBank}
            runGoldEarned={runGoldEarned}
            onClose={handleCloseGrimoire}
          />
        </Suspense>
      )}

      {confirmExit && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-exit-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <PixelPanel variant="gold" className="animate-banner-pop w-full max-w-md p-6 space-y-4">
            <h3 id="confirm-exit-title" className="font-display text-xl font-black text-amber-400">
              Abandonar expedição?
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              O ouro das ondas vencidas já está consagrado nas suas relíquias.
            </p>
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <PixelButton variant="gold" size="sm" onClick={() => setConfirmExit(false)}>
                Continuar lutando
              </PixelButton>
              <PixelButton
                variant="crimson"
                size="sm"
                onClick={() => {
                  setConfirmExit(false);
                  setPhase('menu');
                }}
              >
                Voltar ao Terreiro
              </PixelButton>
            </div>
          </PixelPanel>
        </div>
      )}
    </div>
  );
}
