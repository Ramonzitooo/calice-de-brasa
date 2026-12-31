import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Crown,
  Dices,
  Download,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  Moon,
  Play,
  RotateCcw,
  ScrollText,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  Sun,
  Sword,
  Swords,
  Upload,
  Users,
  Wind,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  ARCHETYPE_LABELS,
  ASCENSION_DEFS,
  BESTIARY_ENTRIES,
  BOIUNA_BOSS_META,
  CHAPTERS,
  CHAPTER_TACTICAL_PROFILES,
  CONTRACTS,
  CORRUPTED_MUTATIONS,
  DAILY_MUTATORS,
  ELEMENTAL_REACTIONS,
  ELEMENT_META,
  ENEMY_TACTICAL_PROFILES,
  EQUIPMENT_DEFS,
  EQUIPMENT_TIERS,
  FUSION_RECIPES,
  GAME_MODES,
  HEROES,
  HERO_AFFINITY_PROFILES,
  HERO_EVOLUTION_ROOTS,
  HERO_TACTICAL_PROFILES,
  ITEM_ART,
  OATHS,
  RELIC_ART,
  RELIC_CARD_ART,
  RUN_RELICS,
  SYNERGIES,
  canClaimHeroByFeat,
  evaluateChapterHeroMatchup,
  getCardNameById,
  getChapterRecommendations,
  getEquipmentTierName,
  getFusionRecipeCategories,
  getHeroMasteryInfo,
  getHeroSignatureCards,
  isChapterUnlocked,
} from '../game/data';
import { sound } from '../game/sound';
import {
  BOIUNA_SPRITE_SHEET,
  BOSS_SPRITE_SHEETS,
  ENEMY_SPRITE_SHEETS,
  HERO_SPRITE_SHEETS,
  getSheetPortraitStyle,
  preloadAllFolkloreSprites,
} from '../game/sprites';
import { GuardianSpriteStage } from './GuardianSpriteStage';
import {
  DEFAULT_KEYBINDS,
  exportSaveJson,
  formatKeyCode,
  importSaveJson,
  resetMetaSave,
  type GameSettings,
} from '../game/storage';
import type {
  AchievementId,
  ActiveRunSnapshot,
  AscensionLevel,
  CardCategory,
  ChapterId,
  DailyChallengeDef,
  EquipmentSlots,
  GameModeId,
  HeroId,
  KeybindConfig,
  MetaSave,
  OathId,
} from '../game/types';
import { PixelBadge, PixelButton, PixelPanel } from './PixelUI';

type MenuTab = 'expedicao' | 'guardioes' | 'reliquias' | 'codice';
type GuardianFilter = 'all' | 'idle' | 'attack' | 'special';
type GuardianCardTab = 'combat' | 'roots' | 'cards';

const CHAPTER_FRAME_CLASSES: Record<ChapterId, { border: string; accent: string; bg: string }> = {
  1: { border: 'border-emerald-500/55', accent: 'text-emerald-300', bg: 'from-emerald-950/35 to-[#0b0e14]' },
  2: { border: 'border-amber-500/60', accent: 'text-amber-300', bg: 'from-amber-950/35 to-[#0b0e14]' },
  3: { border: 'border-purple-500/55', accent: 'text-purple-300', bg: 'from-purple-950/35 to-[#0b0e14]' },
  4: { border: 'border-rose-500/65', accent: 'text-rose-300', bg: 'from-rose-950/40 to-[#0b0e14]' },
  5: { border: 'border-cyan-400/70', accent: 'text-cyan-300', bg: 'from-cyan-950/45 to-[#0b0e14]' },
};

const OATH_ICONS: Record<OathId, typeof Moon> = {
  blood_moon: Moon,
  swift_horde: Wind,
  glass_pact: ShieldAlert,
};

interface MainMenuProps {
  save: MetaSave;
  settings: GameSettings;
  gameMode: GameModeId;
  dailyChallenge: DailyChallengeDef;
  activeRun: ActiveRunSnapshot | null;
  selectedOaths: OathId[];
  runSeedCode: string;
  onChangeRunSeedCode: (code: string) => void;
  onRandomizeRunSeed: () => void;
  onSelectGameMode: (mode: GameModeId) => void;
  onToggleOath: (oathId: OathId) => void;
  onSelectAscension?: (level: AscensionLevel) => void;
  onReplaySeed?: (seedCode: string) => void;
  onSelectHero: (heroId: HeroId) => void;
  onUnlockHero: (heroId: HeroId) => void;
  onSelectChapter: (chapterId: ChapterId) => void;
  onUpgradeEquipment: (slot: keyof EquipmentSlots, cost: number) => void;
  onClaimAchievement: (id: AchievementId) => void;
  onResumeRun: () => void;
  onDiscardActiveRun: () => void;
  onReplaceSave: (nextSave: MetaSave) => void;
  onUpdateSettings: (nextSettings: GameSettings) => void;
  onStartRun: () => void;
  selectedRootsByHero?: Partial<Record<HeroId, string>>;
  onSelectFocusedRoot?: (heroId: HeroId, rootId: string) => void;
}

export function MainMenu({
  save,
  settings,
  gameMode,
  dailyChallenge,
  activeRun,
  selectedOaths,
  runSeedCode,
  onChangeRunSeedCode,
  onRandomizeRunSeed,
  onSelectGameMode,
  onToggleOath,
  onSelectAscension,
  onReplaySeed,
  onSelectHero,
  onUnlockHero,
  onSelectChapter,
  onUpgradeEquipment,
  onClaimAchievement,
  onResumeRun,
  onDiscardActiveRun,
  onReplaceSave,
  onUpdateSettings,
  onStartRun,
  selectedRootsByHero,
  onSelectFocusedRoot,
}: MainMenuProps) {
  const [activeTab, setActiveTab] = useState<MenuTab>('expedicao');
  const [expeditionSubTab, setExpeditionSubTab] = useState<'juramentos' | 'contratos'>('juramentos');
  const [openTacticChapter, setOpenTacticChapter] = useState<ChapterId | null>(null);
  const [hoveredTacticChapter, setHoveredTacticChapter] = useState<ChapterId | null>(null);
  const [listeningAction, setListeningAction] = useState<keyof KeybindConfig | null>(null);
  const [showcasePose, setShowcasePose] = useState<'idle' | 'special'>('idle');
  const [guardianFilter, setGuardianFilter] = useState<GuardianFilter>('all');
  const [guardianCardTabs, setGuardianCardTabs] = useState<Record<HeroId, GuardianCardTab>>({
    mapinguari: 'combat',
    curupira: 'combat',
    cuca: 'combat',
    tupa_guara: 'combat',
    iara: 'combat',
    saci_perere: 'combat',
    lobisomem: 'combat',
    mula_sem_cabeca: 'combat',
    boto_cor_de_rosa: 'combat',
    vitoria_regia: 'combat',
  });
  const [grimoireCategory, setGrimoireCategory] = useState<'Todas' | CardCategory>('Todas');
  const [grimoireState, setGrimoireState] = useState<'all' | 'discovered' | 'locked'>('all');
  const [seedCopied, setSeedCopied] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [backupNotice, setBackupNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const guardianSpritePose: 'idle' | 'attack' | 'special' =
    guardianFilter === 'all' ? 'idle' : guardianFilter;

  const handleSetGuardianFilter = (next: GuardianFilter) => {
    sound.playUiClick();
    setGuardianFilter(next);
    if (next === 'attack') {
      setGuardianCardTabs({
        mapinguari: 'roots',
        curupira: 'roots',
        cuca: 'roots',
        tupa_guara: 'roots',
        iara: 'roots',
        saci_perere: 'roots',
        lobisomem: 'roots',
        mula_sem_cabeca: 'roots',
        boto_cor_de_rosa: 'roots',
        vitoria_regia: 'roots',
      });
    } else if (next === 'special' || next === 'idle') {
      setGuardianCardTabs({
        mapinguari: 'combat',
        curupira: 'combat',
        cuca: 'combat',
        tupa_guara: 'combat',
        iara: 'combat',
        saci_perere: 'combat',
        lobisomem: 'combat',
        mula_sem_cabeca: 'combat',
        boto_cor_de_rosa: 'combat',
        vitoria_regia: 'combat',
      });
    }
  };

  const handleCopySeed = async () => {
    const text = gameMode === 'daily' ? `DIA-${dailyChallenge.dateKey}` : runSeedCode;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in restricted contexts
    }
    sound.playUiClick();
    setSeedCopied(true);
    window.setTimeout(() => setSeedCopied(false), 1600);
  };

  const heroList = Object.values(HEROES);
  const chapterList = Object.values(CHAPTERS);
  const activeChapter = CHAPTERS[save.selectedChapter];
  const selectedHeroDef = HEROES[save.selectedHero];
  const dailyChapter = CHAPTERS[dailyChallenge.chapterId];
  const dailyHero = HEROES[dailyChallenge.heroId];
  const displayedHeroDef = gameMode === 'daily' ? dailyHero : selectedHeroDef;
  const dailyCompletedToday = (save.lastDailyCompletedDate ?? '') === dailyChallenge.dateKey;
  const ctaLabel =
    gameMode === 'boss_rush'
      ? 'Iniciar Provação dos Soberanos'
      : gameMode === 'daily'
        ? 'Iniciar Ritual do Dia'
        : gameMode === 'abyss_frenzy'
          ? 'Adentrar Frenesi do Abismo'
          : `Adentrar: ${activeChapter.name}`;

  useEffect(() => {
    preloadAllFolkloreSprites();
  }, []);

  // Dual Keyboard Navigation for 4 Menu Tabs (1-4 or [ / ]) & Keybind Capture
  useEffect(() => {
    const tabOrder: MenuTab[] = ['expedicao', 'guardioes', 'reliquias', 'codice'];

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        return;
      }

      if (listeningAction) {
        e.preventDefault();
        if (e.key === 'Escape') {
          setListeningAction(null);
          return;
        }
        const newCode = e.code;
        if (!newCode) return;
        const nextBinds: KeybindConfig = { ...settings.keybinds };
        const prevCode = nextBinds[listeningAction];
        for (const k of Object.keys(nextBinds) as Array<keyof KeybindConfig>) {
          // 'dodge' é a tecla de despejo do Cálice: não entra na troca de atalhos
          if (k !== listeningAction && k !== 'dodge' && nextBinds[k] === newCode) {
            nextBinds[k] = prevCode;
          }
        }
        nextBinds[listeningAction] = newCode;
        sound.playUiClick();
        onUpdateSettings({ ...settings, keybinds: nextBinds });
        setListeningAction(null);
        return;
      }

      if (confirmResetOpen) return;

      if (e.key === '1') setActiveTab('expedicao');
      else if (e.key === '2') setActiveTab('guardioes');
      else if (e.key === '3') setActiveTab('reliquias');
      else if (e.key === '4') setActiveTab('codice');
      else if (e.key === '[') {
        const idx = tabOrder.indexOf(activeTab);
        setActiveTab(tabOrder[(idx - 1 + tabOrder.length) % tabOrder.length]);
      } else if (e.key === ']') {
        const idx = tabOrder.indexOf(activeTab);
        setActiveTab(tabOrder[(idx + 1) % tabOrder.length]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, confirmResetOpen, listeningAction, onUpdateSettings, settings]);

  const totalOathGoldPct = useMemo(
    () =>
      Math.round(
        selectedOaths.reduce(
          (sum, id) => sum + (OATHS.find((o) => o.id === id)?.goldBonus ?? 0),
          0
        ) * 100
      ),
    [selectedOaths]
  );

  const selectedHeroMastery = useMemo(
    () => getHeroMasteryInfo(save.heroMastery?.[displayedHeroDef.id] ?? 0),
    [save.heroMastery, displayedHeroDef.id]
  );
  const selectedMasteryPct =
    selectedHeroMastery.nextThreshold !== null
      ? Math.min(
          100,
          Math.round(
            ((selectedHeroMastery.xp - selectedHeroMastery.currentFloor) /
              Math.max(1, selectedHeroMastery.nextThreshold - selectedHeroMastery.currentFloor)) *
              100
          )
        )
      : 100;

  const cycleUnlockedHero = (delta: -1 | 1) => {
    const unlocked = save.unlockedHeroes;
    if (unlocked.length <= 1) return;
    const idx = Math.max(0, unlocked.indexOf(save.selectedHero));
    const nextHero = unlocked[(idx + delta + unlocked.length) % unlocked.length];
    sound.playUiClick();
    onSelectHero(nextHero);
  };

  const MODE_ICONS: Record<GameModeId, typeof Compass> = {
    campaign: Compass,
    boss_rush: Skull,
    daily: Sun,
    abyss_frenzy: InfinityIcon,
  };
  const effectiveSubTab = gameMode === 'daily' ? 'contratos' : expeditionSubTab;

  const handleExportSave = () => {
    const json = exportSaveJson(save);
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dark-brazilian-folklore-save-onda-${save.bestWave}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupNotice({ kind: 'ok', text: 'Save exportado em JSON.' });
    } catch {
      setBackupNotice({ kind: 'err', text: 'Não foi possível baixar o arquivo JSON.' });
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const imported = importSaveJson(raw);
      if (!imported) {
        setBackupNotice({ kind: 'err', text: 'Arquivo inválido ou corrompido.' });
        return;
      }
      sound.playBuyCard();
      onReplaceSave(imported);
      setBackupNotice({
        kind: 'ok',
        text: `Save restaurado! Ouro: ${imported.gold} • Melhor Onda: ${imported.bestWave}.`,
      });
    } catch {
      setBackupNotice({ kind: 'err', text: 'Falha ao ler o arquivo selecionado.' });
    }
  };

  const handleConfirmReset = () => {
    if (resetConfirmText.trim().toUpperCase() !== 'REINICIAR') return;
    const fresh = resetMetaSave();
    onReplaceSave(fresh);
    setConfirmResetOpen(false);
    setResetConfirmText('');
    setBackupNotice({ kind: 'ok', text: 'Progresso reiniciado para o início.' });
  };

  const claimableCount = useMemo(
    () =>
      ACHIEVEMENTS.filter(
        (a) => a.isUnlocked(save) && !(save.claimedAchievements ?? []).includes(a.id)
      ).length,
    [save]
  );

  const filteredFusions = useMemo(() => {
    const discoveredSet = new Set(save.discoveredFusions ?? []);
    return FUSION_RECIPES.filter((recipe) => {
      const isDiscovered = discoveredSet.has(recipe.id);
      if (grimoireState === 'discovered' && !isDiscovered) return false;
      if (grimoireState === 'locked' && isDiscovered) return false;
      if (grimoireCategory !== 'Todas') {
        const cats = getFusionRecipeCategories(recipe);
        if (!cats.includes(grimoireCategory)) return false;
      }
      return true;
    });
  }, [save.discoveredFusions, grimoireCategory, grimoireState]);

  const sortedAchievements = useMemo(() => {
    const claimedSet = new Set(save.claimedAchievements ?? []);
    return [...ACHIEVEMENTS].sort((a, b) => {
      const rank = (ach: (typeof ACHIEVEMENTS)[number]) => {
        if (claimedSet.has(ach.id)) return 2;
        if (ach.isUnlocked(save)) return 0;
        return 1;
      };
      return rank(a) - rank(b);
    });
  }, [save]);

  const tabs: Array<{ id: MenuTab; label: string; icon: typeof Compass; badge?: number }> = [
    { id: 'expedicao', label: 'Expedição', icon: Compass },
    { id: 'guardioes', label: 'Guardiões', icon: Users },
    { id: 'reliquias', label: 'Relíquias', icon: Sparkles },
    { id: 'codice', label: 'Códice', icon: BookOpen, badge: claimableCount },
  ];

  return (
    <div className="mx-auto max-w-6xl 2xl:max-w-7xl space-y-4">
      {/* Slim Gilded Active Run Resume Banner */}
      {activeRun && (
        <PixelPanel
          variant="gold"
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={HEROES[activeRun.heroStats.heroId].portraitUrl}
              alt={HEROES[activeRun.heroStats.heroId].name}
              className="h-10 w-10 shrink-0 object-cover border-2 border-amber-400 [image-rendering:pixelated]"
            />
            <div className="min-w-0">
              <div className="font-pixel text-[9px] uppercase tracking-wider text-amber-300">
                Expedição em Andamento
              </div>
              <div className="text-xs sm:text-sm font-bold text-[#fef3c7] truncate">
                {GAME_MODES.find((m) => m.id === activeRun.gameMode)?.name ?? 'Campanha'} •{' '}
                {HEROES[activeRun.heroStats.heroId].name} • Onda {activeRun.wave}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PixelButton variant="gold" size="sm" onClick={onResumeRun}>
              <Play className="w-3.5 h-3.5 fill-current" />
              Retomar Expedição
            </PixelButton>
            <PixelButton variant="obsidian" size="sm" onClick={onDiscardActiveRun}>
              Descartar
            </PixelButton>
          </div>
        </PixelPanel>
      )}

      {/* Carved Marajoara 4-Tab Sanctuary Navigation */}
      <nav
        aria-label="Navegação do Santuário"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                sound.playUiClick();
                setActiveTab(tab.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative h-11 overflow-hidden flex items-center justify-center gap-2 px-9 text-xs sm:text-sm font-bold tracking-wide cursor-pointer ${
                isActive ? 'sanctuary-tab-active font-pixel' : 'sanctuary-tab'
              }`}
            >
              {/* Discrete Marajoara side filigree */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-5 w-1 border-l-2 border-r ${
                  isActive ? 'border-[#78350f]/60' : 'border-[#c2781a]/45'
                }`}
              />
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-5 w-1 border-r-2 border-l ${
                  isActive ? 'border-[#78350f]/60' : 'border-[#c2781a]/45'
                } ${tab.badge !== undefined && tab.badge > 0 ? 'hidden' : ''}`}
              />
              <Icon className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex min-w-[24px] items-center justify-center border border-emerald-200/80 bg-emerald-400 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-slate-950 shadow-sm">
                  +{tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: EXPEDIÇÃO — 2-Column Living Sanctuary */}
      {activeTab === 'expedicao' && (
        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] xl:grid-cols-[360px_1fr] gap-4 items-start animate-phase-in">
          {/* LEFT COLUMN: Monumental Guardian Altar Stage */}
          <PixelPanel
            variant="gold"
            fret
            className="overflow-hidden p-4 xl:p-5 flex flex-col justify-between gap-3"
          >
            <img
              src="./art/bg-menu.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 [image-rendering:pixelated]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1a130d]/65 via-[#120e0b]/78 to-[#0e0a07]/96"
            />

            <div className="relative z-10 space-y-4">
              {/* Emblem & Quick Pose Toggle */}
              <div className="flex items-center justify-between gap-2">
                <PixelBadge variant="gold" className="text-[10px]">
                  {gameMode === 'daily' ? (
                    <>
                      <Sun className="w-3 h-3" />
                      GUARDIÃO DO RITUAL
                    </>
                  ) : (
                    <>
                      <Flame className="w-3 h-3" />
                      GUARDIÃO
                    </>
                  )}
                </PixelBadge>
                <button
                  type="button"
                  onClick={() => {
                    sound.playUiClick();
                    setShowcasePose((prev) => (prev === 'idle' ? 'special' : 'idle'));
                  }}
                  className="border border-[#78552d] bg-[#1a130d]/90 px-2 py-0.5 font-pixel text-[9px] uppercase text-amber-300 hover:border-amber-400 cursor-pointer"
                  title="Alternar pose entre Vigília e Especial"
                >
                  {showcasePose === 'special'
                    ? `Especial [${formatKeyCode(settings.keybinds.ultimate)}]`
                    : 'Pose: Vigília'}
                </button>
              </div>

              {/* Monumental Pedestal with Hero + Floating Chalice + Quick Switcher */}
              <div className="relative flex w-full items-center justify-between gap-2 py-3">
                <div
                  aria-hidden="true"
                  className="sanctuary-pedestal-glow pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 h-24 w-64 rounded-full"
                  style={{
                    boxShadow: `0 0 60px ${displayedHeroDef.accentColor}26`,
                  }}
                />
                {/* Stone Rune Pedestal Ellipse */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 h-6 w-52 rounded-[100%] border-2 border-[#c2781a]/75 bg-[#1e150d]/90 shadow-[inset_0_2px_8px_rgba(251,191,36,0.35),0_6px_14px_rgba(0,0,0,0.8)]"
                />

                {save.unlockedHeroes.length > 1 && gameMode !== 'daily' ? (
                  <button
                    type="button"
                    onClick={() => cycleUnlockedHero(-1)}
                    aria-label="Guardião anterior"
                    title="Guardião anterior"
                    className="pixel-btn z-20 flex h-9 w-9 shrink-0 items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                ) : (
                  <div className="w-9 shrink-0" aria-hidden="true" />
                )}

                <div className="relative z-10 flex flex-1 items-end justify-center gap-3">
                  <button
                    type="button"
                    onMouseEnter={() => setShowcasePose('special')}
                    onMouseLeave={() => setShowcasePose('idle')}
                    onClick={() =>
                      setShowcasePose((prev) => (prev === 'idle' ? 'special' : 'idle'))
                    }
                    className="group cursor-pointer focus-visible:outline-amber-400"
                    title="Clique para alternar pose"
                  >
                    <GuardianSpriteStage
                      heroId={displayedHeroDef.id}
                      pose={showcasePose}
                      cycleGuardIdle
                      ariaLabel={displayedHeroDef.name}
                      className="h-32 xl:h-40 w-32 xl:w-40 drop-shadow-[0_10px_18px_rgba(0,0,0,0.9)] transition-transform duration-200 group-hover:scale-105"
                    />
                  </button>
                  <img
                    src="./art/calice-marajoara.png"
                    alt="Cálice Marajoara"
                    className="animate-float-slow mb-4 h-14 w-14 xl:h-16 xl:w-16 shrink-0 object-contain drop-shadow-[0_6px_14px_rgba(245,158,11,0.45)] [image-rendering:pixelated]"
                  />
                </div>

                {save.unlockedHeroes.length > 1 && gameMode !== 'daily' ? (
                  <button
                    type="button"
                    onClick={() => cycleUnlockedHero(1)}
                    aria-label="Próximo guardião"
                    title="Próximo guardião"
                    className="pixel-btn z-20 flex h-9 w-9 shrink-0 items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                ) : (
                  <div className="w-9 shrink-0" aria-hidden="true" />
                )}
              </div>

              {/* Hero Title & Attack Identity */}
              <div className="text-center space-y-1.5">
                <h1 className="font-display text-2xl sm:text-3xl font-black tracking-wide text-[#fef3c7]">
                  {displayedHeroDef.name}
                </h1>
                <div className="text-xs font-semibold uppercase tracking-widest text-amber-400">
                  {displayedHeroDef.title}
                </div>
                <div className="text-[11px] font-medium text-[#d7c6ae]">
                  <span className="font-bold text-amber-300">
                    {ELEMENT_META[HERO_TACTICAL_PROFILES[displayedHeroDef.id].element].symbol}{' '}
                    {ELEMENT_META[HERO_TACTICAL_PROFILES[displayedHeroDef.id].element].name}
                  </span>
                  <span className="mx-1.5 text-[#5c4328]">·</span>
                  <span>{displayedHeroDef.attackStyleName}</span>
                </div>
              </div>

              {/* Compact Mastery Bar */}
              <div className="border-2 border-[#4a3724] bg-[#120e0b]/92 px-3 py-2 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-amber-300">
                    Maestria Nv.{selectedHeroMastery.level}/5 • {selectedHeroMastery.title}
                  </span>
                  <span className="font-mono-num text-[10px] text-[#c7b396]">
                    {selectedHeroMastery.nextThreshold !== null
                      ? `${selectedHeroMastery.xp}/${selectedHeroMastery.nextThreshold}`
                      : 'MÁX'}
                  </span>
                </div>
                <div className="h-2 w-full bg-[#090706] border border-[#3d2d1d] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-600 to-amber-300 transition-all duration-300"
                    style={{ width: `${selectedMasteryPct}%` }}
                  />
                </div>
              </div>

              <div className="marajoara-divider" aria-hidden="true" />

              {/* Compact Juramento de Raiz Selector (+35% weight in Altar) */}
              {onSelectFocusedRoot && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[9.5px] font-pixel uppercase tracking-wider text-amber-400">
                    <span>Juramento de Raiz</span>
                    <span className="font-mono-num text-[#b9a487]">+35% Altar</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {HERO_EVOLUTION_ROOTS[displayedHeroDef.id].map((root, rIdx) => {
                      const activeRootId =
                        selectedRootsByHero?.[displayedHeroDef.id] ??
                        HERO_EVOLUTION_ROOTS[displayedHeroDef.id][0].id;
                      const isRootActive = activeRootId === root.id;
                      const shortName = root.name
                        .replace('Raiz da ', '')
                        .replace('Raiz das ', '')
                        .replace('Raiz de ', '')
                        .replace('Raiz do ', '')
                        .replace(' (Arma Suprema)', ' ★');
                      return (
                        <button
                          key={root.id}
                          type="button"
                          onClick={() => {
                            sound.playUiClick();
                            onSelectFocusedRoot(displayedHeroDef.id, root.id);
                          }}
                          title={`${root.name} — ${root.payoff}`}
                          className={`border px-2 py-1.5 text-left transition-all cursor-pointer ${
                            isRootActive
                              ? 'border-amber-400 bg-amber-500/20 text-[#fef3c7]'
                              : 'border-[#3d2d1d] bg-[#120e0b] text-[#c7b396] hover:border-amber-500/60'
                          }`}
                        >
                          <div className="text-[10px] font-bold leading-tight truncate">
                            {rIdx === 0 ? '★ ' : '◆ '}
                            {shortName}
                          </div>
                          <div className="text-[9px] text-[#b9a487] truncate">{root.focus}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Primary CTA Anchored Under the Altar */}
              <div className="space-y-2">
                {totalOathGoldPct > 0 && gameMode !== 'daily' && (
                  <div className="text-center">
                    <PixelBadge variant="crimson" className="font-mono-num">
                      +{totalOathGoldPct}% Ouro (Juramentos Ativos)
                    </PixelBadge>
                  </div>
                )}
                <PixelButton
                  variant="gold"
                  size="lg"
                  onClick={onStartRun}
                  className="w-full py-3.5 text-xs sm:text-sm font-black tracking-wide uppercase"
                >
                  <Play className="w-5 h-5 fill-current shrink-0" />
                  <span className="text-center leading-tight">{ctaLabel}</span>
                </PixelButton>
                {(gameMode === 'daily' || save.unlockedHeroes.length < heroList.length) && (
                  <div className="text-center text-[10px] text-[#b9a487]">
                    {gameMode === 'daily'
                      ? dailyHero.id !== selectedHeroDef.id
                        ? `Guardião fixo de hoje: ${dailyHero.name}.`
                        : 'Seed fixa de hoje com 2 mutadores.'
                      : `${save.unlockedHeroes.length}/${heroList.length} Guardiões libertados`}
                  </div>
                )}
              </div>
            </div>
          </PixelPanel>

          {/* RIGHT COLUMN: Compact Modes + 2x2 Haunted Regions + Oaths/Contracts Drawer */}
          <div className="space-y-4 min-w-0">
            {/* Compact 4-Mode Bronze Plaques + Shareable Run Seed */}
            <section className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="font-pixel text-[11px] uppercase tracking-wider text-amber-400 shrink-0">
                    Modo
                  </h2>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {GAME_MODES.map((m) => {
                  const isSelected = gameMode === m.id;
                  const ModeIcon = MODE_ICONS[m.id];
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        onSelectGameMode(m.id);
                      }}
                      className={`p-2.5 text-left transition-all cursor-pointer flex flex-col gap-1 ${
                        isSelected
                          ? 'pixel-panel-gold'
                          : 'pixel-panel hover:border-[#c2781a]/75'
                      }`}
                      title={`${m.subtitle} — ${m.rules}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <ModeIcon
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-amber-300' : 'text-[#b9a487]'
                          }`}
                        />
                        <span
                          className={`px-1.5 py-0.5 text-[9px] font-bold font-mono-num border ${
                            isSelected
                              ? 'border-amber-400/70 bg-amber-950/60 text-amber-200'
                              : 'border-[#4a3724] bg-[#120e0b] text-[#c7b396]'
                          }`}
                        >
                          {m.badge}
                        </span>
                      </div>
                      <div className="font-display text-xs font-black text-[#fef3c7] leading-tight">
                        {m.name}
                      </div>
                    </button>
                  );
                })}
              </div>
              <details className="group border border-[#3d2d1d] bg-[#0b0e14]/60">
                <summary className="cursor-pointer list-none px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#c7b396] hover:text-amber-300">
                  <span className="mr-1 inline-block transition-transform group-open:rotate-90">▸</span>
                  Seed da expedição (avançado)
                </summary>
                <div className="flex flex-wrap items-center gap-1.5 border-t border-[#3d2d1d] px-2 py-1.5 text-[10px] font-mono-num">
                  <span className="text-[#c7b396] uppercase">Seed:</span>
                  {gameMode === 'daily' ? (
                    <span className="font-bold text-amber-300">DIA-{dailyChallenge.dateKey}</span>
                  ) : (
                    <input
                      type="text"
                      value={runSeedCode}
                      onChange={(e) => onChangeRunSeedCode(e.target.value.toUpperCase().slice(0, 16))}
                      aria-label="Código da seed da expedição"
                      className="w-28 bg-transparent font-bold text-amber-300 outline-none uppercase"
                      placeholder="BRASA-12345"
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleCopySeed}
                    title="Copiar seed compartilhável"
                    className="inline-flex items-center gap-1 border border-[#5c4328] bg-[#111622] px-1.5 py-0.5 text-[9px] font-bold text-slate-200 hover:border-amber-400 hover:text-amber-200 cursor-pointer"
                  >
                    {seedCopied ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                    {seedCopied ? 'OK' : 'Copiar'}
                  </button>
                  {gameMode !== 'daily' && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        onRandomizeRunSeed();
                      }}
                      title="Gerar nova seed aleatória"
                      className="inline-flex items-center border border-[#5c4328] bg-[#111622] p-0.5 text-amber-300 hover:border-amber-400 cursor-pointer"
                    >
                      <Dices className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </details>
            </section>

            {/* Haunted Regions 2×2 Illustrated Map (Campaign) */}
            {gameMode === 'campaign' && (
              <section className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-pixel text-[11px] uppercase tracking-wider text-amber-400">
                    Regiões Assombradas (10 Ondas/Cap.)
                  </h2>
                  <span className="text-[11px] text-[#c7b396] font-mono-num">
                    Vencidos: {(save.clearedChapters ?? []).length}/5
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {chapterList.map((chapter) => {
                    const unlocked = isChapterUnlocked(save, chapter.id);
                    const selected = save.selectedChapter === chapter.id;
                    const cleared = (save.clearedChapters ?? []).includes(chapter.id);
                    const prevCap = Math.max(1, chapter.id - 1);
                    const currentMatchup = evaluateChapterHeroMatchup(
                      chapter.id,
                      displayedHeroDef.id
                    );
                    const isTacticOpen =
                      hoveredTacticChapter === chapter.id || openTacticChapter === chapter.id;

                    return (
                      <div
                        key={chapter.id}
                        role="button"
                        tabIndex={unlocked ? 0 : -1}
                        aria-disabled={!unlocked}
                        onClick={() => unlocked && onSelectChapter(chapter.id)}
                        onKeyDown={(e) => {
                          if (!unlocked) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectChapter(chapter.id);
                          }
                        }}
                        className={`group relative flex flex-col overflow-hidden text-left transition-all ${
                          chapter.id === 5 ? 'sm:col-span-2 ' : ''
                        }${
                          selected
                            ? 'pixel-panel-gold ring-2 ring-amber-400/50'
                            : unlocked
                              ? cleared
                                ? 'pixel-panel !border-emerald-500/55 hover:!border-amber-400 cursor-pointer'
                                : 'pixel-panel hover:border-[#c2781a]/80 cursor-pointer'
                              : 'pixel-panel opacity-60 cursor-not-allowed'
                        } ${isTacticOpen ? 'ring-2 ring-amber-400/80' : ''}`}
                      >
                        <div className="relative h-20 w-full overflow-hidden bg-[#0b0e14] border-b-2 border-[#4a3724]">
                          <img
                            src={chapter.bgUrl}
                            alt={chapter.name}
                            className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 [image-rendering:pixelated] ${
                              !unlocked ? 'grayscale-[70%] brightness-50' : ''
                            }`}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#111622] via-transparent to-black/55" />
                          {!unlocked && (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#0b0e14]/35">
                              <div className="flex h-9 w-9 items-center justify-center border-2 border-[#5c4328] bg-[#0b0e14]/90 text-amber-400 shadow-lg">
                                <Lock className="w-4 h-4" />
                              </div>
                            </div>
                          )}
                          <div className="absolute top-2 left-2 flex items-center gap-1.5">
                            <PixelBadge variant="gold" className="font-pixel text-[9px]">
                              Cap. {chapter.id}
                            </PixelBadge>
                            {cleared && (
                              <PixelBadge variant="emerald" className="text-[9px]">
                                <Check className="w-3 h-3" />
                                Vencido
                              </PixelBadge>
                            )}
                          </div>
                          <div
                            role="img"
                            aria-label={chapter.bossName}
                            className="pointer-events-none absolute bottom-0.5 right-2 h-16 w-16 drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]"
                            style={getSheetPortraitStyle(BOSS_SPRITE_SHEETS[chapter.id], 0, 0)}
                          />
                          {!unlocked ? (
                            <div className="absolute top-2 right-2">
                              <PixelBadge variant="obsidian" className="text-[9px]">
                                <Lock className="w-3 h-3 text-amber-400" />
                                Onda {chapter.unlockBestWave} / Cap. {prevCap}
                              </PixelBadge>
                            </div>
                          ) : selected ? (
                            <div className="absolute top-2 right-2">
                              <PixelBadge
                                variant="gold"
                                className="bg-amber-400 text-[#1a1004] border-[#fef08a] font-pixel text-[9px]"
                              >
                                Ativo
                              </PixelBadge>
                            </div>
                          ) : null}
                        </div>

                        <div className="flex-1 flex flex-col justify-between p-3 gap-2">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-display text-sm font-black text-[#fef3c7]">
                                {chapter.name}
                              </h3>
                              <button
                                type="button"
                                onMouseEnter={() => setHoveredTacticChapter(chapter.id)}
                                onMouseLeave={() =>
                                  setHoveredTacticChapter((cur) =>
                                    cur === chapter.id ? null : cur
                                  )
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  sound.playUiClick();
                                  setOpenTacticChapter((cur) =>
                                    cur === chapter.id ? null : chapter.id
                                  );
                                }}
                                className={`shrink-0 border px-1.5 py-0.5 text-[9px] font-bold transition-colors cursor-pointer ${
                                  isTacticOpen
                                    ? 'border-amber-300 bg-amber-500 text-[#1a1004]'
                                    : 'border-[#c2781a]/75 bg-[#120e0b] text-amber-300 hover:border-amber-300'
                                }`}
                                title="Ver Guardiões recomendados e em desvantagem nesta região"
                              >
                                ✦ Dica Tática
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9.5px]">
                            <span
                              className={`border px-1.5 py-0.5 font-bold ${
                                currentMatchup.tier === 'recommended'
                                  ? 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200'
                                  : currentMatchup.tier === 'disadvantage'
                                    ? 'border-rose-500/75 bg-rose-950/60 text-rose-200'
                                    : 'border-[#5c4328] bg-[#120e0b] text-[#d6c2a5]'
                              }`}
                            >
                              {currentMatchup.tier === 'recommended'
                                ? `✦ Ideal (${displayedHeroDef.name})`
                                : currentMatchup.tier === 'disadvantage'
                                  ? `⚠ Risco +25% Ouro`
                                  : `● Neutro (${displayedHeroDef.name})`}
                            </span>
                            <span className="font-mono-num font-bold text-amber-300">
                              {chapter.enemyScale}× • {chapter.goldScale}× Ouro
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Crisp Non-Clipping Tactical Matchup Drawer */}
                {(() => {
                  const tacticId = hoveredTacticChapter ?? openTacticChapter;
                  if (!tacticId) return null;
                  const tacticChapter = CHAPTERS[tacticId];
                  const tacticProfile = CHAPTER_TACTICAL_PROFILES[tacticId];
                  const recs = getChapterRecommendations(tacticId);
                  return (
                    <PixelPanel
                      variant="gold"
                      fret
                      className="p-3.5 space-y-2.5 animate-phase-in"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-pixel text-[10px] uppercase text-amber-300">
                            ✦ Dica Tática • {tacticChapter.name}
                          </span>
                          {tacticProfile.elements.map((el) => (
                            <span
                              key={el}
                              className={`border px-1.5 py-0.5 text-[9px] font-bold ${ELEMENT_META[el].bgClass}`}
                            >
                              {ELEMENT_META[el].symbol} {ELEMENT_META[el].name}
                            </span>
                          ))}
                          {tacticProfile.archetypes.map((arch) => (
                            <span
                              key={arch}
                              className="border border-[#5c4328] bg-[#120e0b] px-1.5 py-0.5 text-[9px] text-[#e8dcc8]"
                            >
                              {ARCHETYPE_LABELS[arch]}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenTacticChapter(null);
                            setHoveredTacticChapter(null);
                          }}
                          className="text-[10px] font-bold text-[#c7b396] hover:text-amber-300 cursor-pointer"
                        >
                          Fechar ✕
                        </button>
                      </div>

                      <div className="text-[11px] text-amber-200/90">
                        {tacticProfile.bossWeakSummary}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="border border-emerald-500/45 bg-emerald-950/20 p-2.5 space-y-1.5">
                          <div className="text-[10px] font-pixel uppercase text-emerald-300">
                            ✦ Recomendados
                          </div>
                          {recs.recommended.map((entry) => {
                            const h = HEROES[entry.heroId];
                            const el = ELEMENT_META[HERO_TACTICAL_PROFILES[entry.heroId].element];
                            return (
                              <div key={entry.heroId} className="flex items-center gap-2 text-[11px]">
                                <img
                                  src={h.portraitUrl}
                                  alt={h.name}
                                  className="h-8 w-8 shrink-0 border border-emerald-400/60 bg-[#120e0b] object-cover [image-rendering:pixelated]"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 font-bold text-[#fef3c7]">
                                    <span>{h.name}</span>
                                    <span className={`border px-1 text-[8.5px] ${el.bgClass}`}>
                                      {el.symbol} {el.name}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-emerald-200/90 leading-tight">
                                    {entry.reason}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="border border-rose-500/45 bg-rose-950/20 p-2.5 space-y-1.5">
                          <div className="text-[10px] font-pixel uppercase text-rose-300">
                            ⚠ Desvantagem (+25% Ouro)
                          </div>
                          {recs.disadvantage.map((entry) => {
                            const h = HEROES[entry.heroId];
                            const el = ELEMENT_META[HERO_TACTICAL_PROFILES[entry.heroId].element];
                            return (
                              <div key={entry.heroId} className="flex items-center gap-2 text-[11px]">
                                <img
                                  src={h.portraitUrl}
                                  alt={h.name}
                                  className="h-8 w-8 shrink-0 border border-rose-400/60 bg-[#120e0b] object-cover [image-rendering:pixelated]"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 font-bold text-[#fef3c7]">
                                    <span>{h.name}</span>
                                    <span className={`border px-1 text-[8.5px] ${el.bgClass}`}>
                                      {el.symbol} {el.name}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-rose-200/90 leading-tight">
                                    {entry.reason}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </PixelPanel>
                  );
                })()}
              </section>
            )}

            {gameMode === 'boss_rush' && (
              <PixelPanel variant="crimson" fret className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-[10px] uppercase text-amber-300">
                      Provação dos Soberanos • 5 Chefes
                    </div>
                    <p className="text-xs text-[#e8dcc8] mt-1">
                      Comece com <span className="text-amber-300 font-bold">+8 Esferas</span>, receba
                      um Baú após cada chefe e ganhe{' '}
                      <span className="text-emerald-300 font-bold">+60% Ouro</span>.
                    </p>
                  </div>
                  <PixelBadge variant="gold" className="font-mono-num">
                    Vitórias: {save.bossRushClears ?? 0}
                  </PixelBadge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {chapterList.map((ch) => (
                    <div
                      key={ch.id}
                      className="flex flex-col items-center border border-[#a81b3d]/55 bg-[#120e0b]/90 p-2.5 text-center"
                    >
                      <div
                        role="img"
                        aria-label={ch.bossName}
                        className="h-14 w-14"
                        style={getSheetPortraitStyle(BOSS_SPRITE_SHEETS[ch.id], 0, 0)}
                      />
                      <div className="mt-1.5 font-pixel text-[8px] text-amber-400">
                        PROVAÇÃO {ch.id}/5
                      </div>
                      <div className="text-[11px] font-bold text-[#fef3c7] mt-0.5 leading-snug">
                        {ch.bossName}
                      </div>
                    </div>
                  ))}
                </div>
              </PixelPanel>
            )}

            {gameMode === 'daily' && (
              <PixelPanel variant="gold" fret className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-[10px] uppercase text-amber-400">
                      Ritual do Dia • {dailyChallenge.dateKey}
                    </div>
                    <h3 className="font-display text-lg font-black text-[#fef3c7] mt-0.5">
                      {dailyChallenge.title}
                    </h3>
                  </div>
                  <PixelBadge variant={dailyCompletedToday ? 'emerald' : 'gold'} className="font-mono-num">
                    {dailyCompletedToday ? 'Concluído Hoje ✓' : 'Baú Diário: +150 Ouro'}
                  </PixelBadge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div className="flex items-center gap-2.5 border border-[#5c4328] bg-[#120e0b] p-2.5">
                    <img
                      src={dailyHero.portraitUrl}
                      alt={dailyHero.name}
                      className="h-12 w-12 object-cover border-2 border-[#c2781a] [image-rendering:pixelated]"
                    />
                    <div>
                      <div className="text-[9px] uppercase text-amber-300 font-bold">
                        Guardião do Dia
                      </div>
                      <div className="font-display text-sm font-black text-[#fef3c7]">
                        {dailyHero.name}
                      </div>
                      <div className="text-[10px] text-emerald-300">Liberado hoje</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 border border-[#5c4328] bg-[#120e0b] p-2.5">
                    <img
                      src={dailyChapter.bgUrl}
                      alt={dailyChapter.name}
                      className="h-12 w-12 object-cover border-2 border-[#4a3724] [image-rendering:pixelated]"
                    />
                    <div>
                      <div className="text-[9px] uppercase text-[#c7b396] font-bold">
                        Bioma do Ritual
                      </div>
                      <div className="text-xs font-black text-[#fef3c7]">{dailyChapter.name}</div>
                      <div className="text-[10px] text-[#c7b396]">{dailyChapter.bossName}</div>
                    </div>
                  </div>
                  <div className="border border-[#5c4328] bg-[#120e0b] p-2.5 space-y-1">
                    <div className="text-[9px] uppercase text-amber-300 font-bold">
                      2 Mutadores Globais
                    </div>
                    {dailyChallenge.mutators.map((mid) => {
                      const m = DAILY_MUTATORS[mid];
                      return (
                        <div key={mid} className="text-[11px]">
                          <span className="font-bold text-[#fef3c7]">{m.name}:</span>{' '}
                          <span className="text-[#c7b396]">{m.desc}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </PixelPanel>
            )}

            {gameMode === 'abyss_frenzy' && (
              <PixelPanel variant="obsidian" fret className="border-purple-500/60 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-pixel text-[10px] uppercase text-purple-300">
                    Frenesi do Abismo • Sobrevivência Infinita
                  </div>
                  <PixelBadge variant="gold" className="font-mono-num">
                    Melhor Onda no Abismo: {save.bestAbyssWave ?? 0}
                  </PixelBadge>
                </div>
                <p className="text-xs text-[#e8dcc8] leading-relaxed">
                  Ondas contínuas sem limite, com{' '}
                  <span className="text-amber-300 font-bold">Anomalias a cada 3 ondas</span>,{' '}
                  <span className="text-rose-300 font-bold">Chefes e Baús a cada 5 ondas</span> e
                  bônus crescente de Ouro (+8%/onda).
                </p>
              </PixelPanel>
            )}

            {/* Ascensão: Chama da Brasa (0–V) */}
            <details className="group border border-[#3d2d1d] bg-[#0b0e14]/60">
              <summary className="cursor-pointer list-none px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#c7b396] hover:text-amber-300">
                <span className="mr-1 inline-block transition-transform group-open:rotate-90">▸</span>
                Juramentos, Contratos & Ascensão
              </summary>
              <div className="space-y-3 border-t border-[#3d2d1d] p-3">
            {gameMode !== 'daily' && onSelectAscension && (
              <PixelPanel variant="obsidian" className="px-3.5 py-2.5 space-y-2">
                {(() => {
                  const maxAsc: AscensionLevel = save.maxUnlockedAscension ?? 0;
                  const selAsc: AscensionLevel = save.selectedAscension ?? 0;
                  const ascDef = ASCENSION_DEFS[selAsc];
                  const levels: AscensionLevel[] = [0, 1, 2, 3, 4, 5];
                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5 text-amber-400" />
                          <span className="font-pixel text-[10px] uppercase tracking-wider text-amber-300">
                            Chama da Brasa · Ascensão
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          {levels.map((lvl) => {
                            const unlocked = lvl <= maxAsc;
                            const active = selAsc === lvl;
                            const def = ASCENSION_DEFS[lvl];
                            return (
                              <button
                                key={lvl}
                                type="button"
                                disabled={!unlocked}
                                onClick={() => {
                                  sound.playUiClick();
                                  onSelectAscension(lvl);
                                }}
                                title={
                                  unlocked
                                    ? `Chama ${def.roman} — ${def.name}: ${def.summary}`
                                    : `Vença um capítulo em Chama ${ASCENSION_DEFS[(Math.max(0, lvl - 1) as AscensionLevel)].roman} para desbloquear`
                                }
                                className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono-num text-[10.5px] font-black transition-all ${
                                  active
                                    ? 'border-amber-400 bg-amber-500 text-[#1a1004] shadow-[0_0_10px_rgba(245,158,11,0.35)] cursor-pointer'
                                    : unlocked
                                      ? 'border-[#5c4328] bg-[#111622] text-[#e8dcc8] hover:border-amber-400 cursor-pointer'
                                      : 'border-[#2c2219] bg-[#0b0e14] text-[#6b5c49] cursor-not-allowed'
                                }`}
                              >
                                {!unlocked && <Lock className="w-2.5 h-2.5" />}
                                {lvl === 0 ? '0' : def.roman}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#d7c6ae]">
                          <strong className="text-[#fef3c7]">{ascDef.name}:</strong>{' '}
                          {ascDef.summary}
                        </span>
                        <span className="font-mono-num text-emerald-300 font-bold whitespace-nowrap">
                          {selAsc === 0
                            ? maxAsc === 0
                              ? 'Vença um capítulo p/ liberar Chama I'
                              : 'Bônus padrão'
                            : `+${Math.round(ascDef.goldBonus * 100)}% Ouro • +${Math.round(ascDef.masteryBonus * 100)}% Maestria`}
                        </span>
                      </div>
                    </>
                  );
                })()}
              </PixelPanel>
            )}

            {/* Compact Tabbed Drawer: Juramentos da Mata | Contratos da Vigília */}
            <PixelPanel variant="obsidian" className="p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex border-2 border-[#4a3724] bg-[#120e0b] p-0.5">
                  {gameMode !== 'daily' && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        setExpeditionSubTab('juramentos');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                        effectiveSubTab === 'juramentos'
                          ? 'bg-amber-500 text-[#1a1004]'
                          : 'text-[#c7b396] hover:text-[#fef3c7]'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      Juramentos
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setExpeditionSubTab('contratos');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      effectiveSubTab === 'contratos'
                        ? 'bg-amber-500 text-[#1a1004]'
                        : 'text-[#c7b396] hover:text-[#fef3c7]'
                    }`}
                  >
                    <ScrollText className="w-3.5 h-3.5" />
                    Contratos ({(save.activeContracts ?? []).slice(0, 3).length})
                  </button>
                </div>

                {effectiveSubTab === 'juramentos' ? (
                  <span className="text-[11px] font-mono-num text-amber-300">
                    Bônus: +{totalOathGoldPct}% Ouro
                  </span>
                ) : (
                  <span className="text-[11px] font-mono-num text-emerald-300">
                    Concluídos: {save.contractsCompleted ?? 0}
                  </span>
                )}
              </div>

              {effectiveSubTab === 'juramentos' && gameMode !== 'daily' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {OATHS.map((oath) => {
                    const active = selectedOaths.includes(oath.id);
                    const OathIcon = OATH_ICONS[oath.id];
                    return (
                      <button
                        key={oath.id}
                        type="button"
                        onClick={() => onToggleOath(oath.id)}
                        title={`${oath.name} — Penalidade: ${oath.penaltyDesc} | Recompensa: ${oath.rewardDesc}`}
                        className={`group relative p-3 text-left transition-all cursor-pointer border-2 ${
                          active
                            ? 'border-[#c0264a] bg-[#2a0a13]/90 shadow-[inset_0_1px_0_rgba(251,113,133,0.22),0_0_14px_rgba(192,38,74,0.24)]'
                            : 'border-[#4a3724] bg-[#0b0e14]/92 hover:border-[#c2781a]/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <div
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border ${
                                active
                                  ? 'border-rose-400/70 bg-rose-950/70 text-rose-300'
                                  : 'border-[#5c4328] bg-[#111622] text-amber-400'
                              }`}
                            >
                              <OathIcon className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display text-xs font-black text-[#fef3c7] leading-tight">
                                {oath.name}
                              </div>
                              <div className="text-[10px] text-amber-400/90 font-semibold leading-tight mt-0.5">
                                {oath.subtitle}
                              </div>
                            </div>
                          </div>
                          <PixelBadge
                            variant={active ? 'crimson' : 'gold'}
                            className="font-mono-num text-[9px] shrink-0"
                          >
                            {active ? 'ATIVO' : `+${Math.round(oath.goldBonus * 100)}%`}
                          </PixelBadge>
                        </div>
                        <div className="mt-2 space-y-0.5 text-[10px] leading-snug">
                          <div className="text-rose-300 font-medium">− {oath.penaltyDesc}</div>
                          <div className="text-emerald-300 font-medium">+ {oath.rewardDesc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(save.activeContracts ?? []).slice(0, 3).map((entry) => {
                    const def = CONTRACTS.find((c) => c.id === entry.id);
                    if (!def) return null;
                    const pct = Math.min(
                      100,
                      Math.round((entry.progress / Math.max(1, def.target)) * 100)
                    );
                    return (
                      <div
                        key={entry.id}
                        className="border-2 border-[#4a3724] bg-[#120e0b]/92 p-2.5 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <img
                            src={def.iconUrl}
                            alt={def.title}
                            className="h-9 w-9 shrink-0 border border-[#78552d] bg-[#1a1410] p-0.5 object-contain [image-rendering:pixelated]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-black text-[#fef3c7] truncate">
                                {def.title}
                              </span>
                              <span className="font-mono-num text-[9px] font-bold text-amber-300 shrink-0">
                                +{def.rewardGold}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#c7b396] leading-tight mt-0.5 line-clamp-2">
                              {def.description}
                            </div>
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <div className="h-1.5 w-full border border-[#3d2d1d] bg-[#090706] overflow-hidden">
                            <div
                              className="h-full bg-amber-400 transition-all duration-200"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[9px] font-mono-num text-[#b9a487]">
                            <span>Progresso</span>
                            <span className="text-amber-300 font-bold">
                              {Math.min(entry.progress, def.target)}/{def.target}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </PixelPanel>
              </div>
            </details>
          </div>
        </div>
      )}

      {/* TAB 2: GUARDIÕES */}
      {activeTab === 'guardioes' && (
        <section className="space-y-4 animate-phase-in">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#5c4328]/60 pb-2.5">
            <div>
              <h2 className="font-pixel text-xs uppercase tracking-wider text-amber-400">
                Guardiões Ancestrais &amp; Raízes de Evolução
              </h2>
              <p className="text-[11px] text-[#c7b396] mt-0.5">
                Filtre por estado para atualizar poses e destacar passiva, raízes ou o Supremo automático em 100% de carga.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtros rápidos dos Guardiões">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'idle', label: 'Vigília' },
                  { id: 'attack', label: 'Ataque' },
                  { id: 'special', label: 'Supremo (100%)' },
                ] as Array<{ id: GuardianFilter; label: string }>
              ).map((flt) => (
                <PixelButton
                  key={flt.id}
                  variant={guardianFilter === flt.id ? 'gold' : 'obsidian'}
                  size="sm"
                  onClick={() => handleSetGuardianFilter(flt.id)}
                >
                  {flt.label}
                </PixelButton>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {heroList.map((hero) => {
              const unlocked = save.unlockedHeroes.includes(hero.id);
              const selected = save.selectedHero === hero.id;
              const canUnlock = save.gold >= hero.unlockCost;
              const signatures = getHeroSignatureCards(hero.id);
              const mastery = getHeroMasteryInfo(save.heroMastery?.[hero.id] ?? 0);
              const cardTab = guardianCardTabs[hero.id] ?? 'combat';
              const heroElem = ELEMENT_META[HERO_TACTICAL_PROFILES[hero.id].element];
              const heroArch = HERO_TACTICAL_PROFILES[hero.id].styleLabel;
              const masteryPct =
                mastery.nextThreshold !== null
                  ? Math.min(
                      100,
                      Math.round(
                        ((mastery.xp - mastery.currentFloor) /
                          Math.max(1, mastery.nextThreshold - mastery.currentFloor)) *
                          100
                      )
                    )
                  : 100;

              return (
                <PixelPanel
                  key={hero.id}
                  variant={selected ? 'gold' : 'obsidian'}
                  className="flex flex-col justify-between p-4 gap-3"
                >
                  <div className="space-y-3 min-w-0">
                    {/* Fixed Non-Clipping Guardian Header */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={hero.portraitUrl}
                          alt={hero.name}
                          className="h-14 w-14 object-cover border-2 border-[#5c4328] shrink-0 bg-[#0b0e14] [image-rendering:pixelated]"
                          style={{ borderColor: selected ? '#f59e0b' : undefined }}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="font-display text-base font-black text-white truncate">
                              {hero.name}
                            </h3>
                            {selected && (
                              <PixelBadge variant="gold" className="text-[9px] px-1.5 py-0">
                                Ativo
                              </PixelBadge>
                            )}
                          </div>
                          <div className="text-[11px] font-semibold text-amber-400/90 truncate">
                            {hero.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <span className={`border px-1.5 py-0 text-[9px] font-bold ${heroElem.bgClass}`}>
                              {heroElem.symbol} {heroElem.name}
                            </span>
                            <span className="border border-[#5c4328] bg-[#0b0e14] px-1.5 py-0 text-[9px] text-[#d7c6ae]">
                              {heroArch}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-[#4a3724] bg-[#0b0e14] p-1">
                        <GuardianSpriteStage
                          heroId={hero.id}
                          pose={guardianSpritePose}
                          ariaLabel={`${hero.name} (${guardianSpritePose})`}
                          className="h-full w-full"
                        />
                      </div>
                    </div>

                    {/* Uniform 4-Stat Strip in tabular-nums */}
                    <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-[11px]">
                      <div className="border border-[#4a3724] bg-[#0b0e14] py-1 px-1">
                        <div className="flex items-center justify-center gap-1 text-[9px] text-emerald-300/80 uppercase">
                          <Shield className="w-3 h-3" /> HP
                        </div>
                        <div className="font-black text-emerald-200">{hero.baseHp}</div>
                      </div>
                      <div className="border border-[#4a3724] bg-[#0b0e14] py-1 px-1">
                        <div className="flex items-center justify-center gap-1 text-[9px] text-amber-300/80 uppercase">
                          <Sword className="w-3 h-3" /> ATK
                        </div>
                        <div className="font-black text-amber-200">{hero.baseAtk}</div>
                      </div>
                      <div className="border border-[#4a3724] bg-[#0b0e14] py-1 px-1">
                        <div className="flex items-center justify-center gap-1 text-[9px] text-rose-300/80 uppercase">
                          <Crown className="w-3 h-3" /> CRIT
                        </div>
                        <div className="font-black text-rose-200">{Math.round(hero.baseCritChance * 100)}%</div>
                      </div>
                      <div className="border border-[#4a3724] bg-[#0b0e14] py-1 px-1">
                        <div className="flex items-center justify-center gap-1 text-[9px] text-cyan-300/80 uppercase">
                          <Swords className="w-3 h-3" /> PROJ
                        </div>
                        <div className="font-black text-cyan-200">{hero.baseMultiStrike}×</div>
                      </div>
                    </div>

                    {/* Tactical Tile-Lane Profile Row */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 border border-[#4a3724]/85 bg-[#0b0e14] px-2.5 py-1.5 font-mono-num text-[9.5px]">
                      <span className="font-bold text-amber-200">{hero.combatRoleShort}</span>
                      <div className="flex items-center gap-2 text-[#d7c6ae]">
                        <span>
                          Passo: <strong className="text-amber-300">{hero.baseMoveTiles}c</strong>
                        </span>
                        <span>
                          Alcance: <strong className="text-teal-300">{hero.baseRangeTiles}c</strong>
                        </span>
                        <span>
                          Golpes: <strong className="text-cyan-300">{hero.baseHitsPerTurn}×</strong>
                        </span>
                      </div>
                    </div>

                    {/* Compact Mastery Bar */}
                    <div className="border border-amber-500/30 bg-[#0b0e14] px-2.5 py-1.5 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                        <span className="text-amber-300 truncate">
                          Maestria Nv.{mastery.level}/5 • {mastery.title}
                        </span>
                        <span className="font-mono-num text-[9.5px] text-[#c7b396] shrink-0">
                          {mastery.nextThreshold !== null ? `${mastery.xp}/${mastery.nextThreshold}` : 'MÁX'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#111622] border border-[#3d2d1d] overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all"
                          style={{ width: `${masteryPct}%` }}
                        />
                      </div>
                    </div>

                    {/* 3 Internal Sub-Tabs to eliminate vertical bloat */}
                    <div className="grid grid-cols-3 border border-[#4a3724] bg-[#0b0e14] p-0.5 text-[10px] font-bold">
                      {(
                        [
                          { id: 'combat', label: 'Combate & Supremo' },
                          { id: 'roots', label: 'Raízes' },
                          { id: 'cards', label: `Cartas (${signatures.length})` },
                        ] as Array<{ id: GuardianCardTab; label: string }>
                      ).map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            sound.playUiClick();
                            setGuardianCardTabs((prev) => ({ ...prev, [hero.id]: sub.id }));
                          }}
                          className={`py-1 px-1 text-center transition-colors cursor-pointer ${
                            cardTab === sub.id
                              ? 'bg-amber-500 text-[#160e04]'
                              : 'text-[#c7b396] hover:text-[#fef3c7]'
                          }`}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>

                    {/* Sub-Tab Panel */}
                    <div className="min-h-[186px] space-y-2">
                      {cardTab === 'combat' && (
                        <>
                          <div
                            className={`border px-2.5 py-2 transition-colors ${
                              guardianFilter === 'attack'
                                ? 'border-cyan-400 bg-cyan-950/25'
                                : 'border-[#3d2d1d] bg-[#0b0e14]'
                            }`}
                          >
                            <div className="text-[10.5px] font-bold text-cyan-300">
                              Ataque: {hero.attackStyleName}
                            </div>
                            <div className="text-[10px] text-[#c7b396] mt-0.5 leading-snug">
                              {hero.attackStyleDesc}
                            </div>
                          </div>
                          <div
                            className={`border px-2.5 py-2 transition-colors ${
                              guardianFilter === 'idle'
                                ? 'border-sky-400 bg-sky-950/25'
                                : 'border-[#3d2d1d] bg-[#0b0e14]'
                            }`}
                          >
                            <div className="text-[10.5px] font-bold text-sky-300">
                              Passiva: {hero.passiveName}
                            </div>
                            <div className="text-[10px] text-[#c7b396] mt-0.5 leading-snug">
                              {hero.passiveDesc}
                            </div>
                          </div>
                          <div
                            className={`border px-2.5 py-2 transition-colors ${
                              guardianFilter === 'special'
                                ? 'border-amber-400 bg-amber-950/30 shadow-[inset_0_0_12px_rgba(245,158,11,0.18)]'
                                : 'border-amber-500/35 bg-[#0b0e14]'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-amber-400">
                              <Flame className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                Supremo automático (100%):{' '}
                                {hero.ultimateName}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#c7b396] mt-0.5 leading-snug">
                              {hero.ultimateDesc}
                            </div>
                          </div>
                        </>
                      )}

                      {cardTab === 'roots' && (
                        <div className="space-y-2">
                          <div className="border border-amber-500/30 bg-[#111622] px-2.5 py-2 space-y-1.5">
                            {HERO_EVOLUTION_ROOTS[hero.id].map((root) => (
                              <div key={root.id} className="text-[10px] leading-snug">
                                <span className="font-bold text-slate-100">{root.name}</span>{' '}
                                <span className="text-purple-300">({root.focus})</span>
                                <div className="text-[#c7b396]">{root.payoff}</div>
                              </div>
                            ))}
                            {FUSION_RECIPES.filter(
                              (r) => r.kind === 'supreme' && r.heroId === hero.id
                            ).map((sup) => (
                              <div
                                key={sup.id}
                                className="mt-1 border-t border-amber-500/25 pt-1 text-[10px] text-amber-200"
                              >
                                <span className="font-bold">★ {sup.name}:</span>{' '}
                                {getCardNameById(sup.ingredients[0])} +{' '}
                                {getCardNameById(sup.ingredients[1])}
                              </div>
                            ))}
                          </div>
                          <div className="border border-[#3d2d1d] bg-[#0b0e14] px-2.5 py-2 space-y-1">
                            <div className="flex flex-wrap gap-1 text-[9.5px] font-bold">
                              <span className="border border-emerald-500/50 bg-emerald-950/40 px-1.5 py-0.5 text-emerald-300">
                                ✦ {HERO_AFFINITY_PROFILES[hero.id].affinityCategories.join(' / ')}
                              </span>
                              <span className="border border-rose-500/50 bg-rose-950/40 px-1.5 py-0.5 text-rose-300">
                                ⚠ {HERO_AFFINITY_PROFILES[hero.id].dissonanceCategories.join(' / ')}
                                {HERO_AFFINITY_PROFILES[hero.id].dissonanceCardIds?.length
                                  ? ' + Fogo-Fátuo'
                                  : ''}
                              </span>
                            </div>
                            <div className="text-[9.5px] text-[#c7b396]">
                              Mutação (2 dissonâncias):{' '}
                              <span className="text-rose-300 font-semibold">
                                {CORRUPTED_MUTATIONS[hero.id].name}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {cardTab === 'cards' && (
                        <div className="max-h-[210px] overflow-y-auto pr-1 space-y-1.5">
                          {signatures.map((sig) => (
                            <div
                              key={sig.id}
                              className="border border-purple-500/35 bg-[#150f24]/85 px-2.5 py-1.5 text-[10px]"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-purple-200 truncate">{sig.name}</span>
                                <span className="font-mono-num text-[9.5px] text-amber-300 shrink-0">
                                  {sig.category} • {sig.cost}●
                                </span>
                              </div>
                              <div className="text-[9.5px] text-[#c7b396] leading-snug mt-0.5">
                                {sig.description}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    {unlocked ? (
                      <PixelButton
                        variant={selected ? 'gold' : 'obsidian'}
                        className="w-full"
                        onClick={() => onSelectHero(hero.id)}
                      >
                        {selected ? 'Pronto para a Mata' : 'Convocar Guardião'}
                      </PixelButton>
                    ) : canClaimHeroByFeat(hero.id, save) ? (
                      <PixelButton
                        variant="gold"
                        className="w-full"
                        onClick={() => onUnlockHero(hero.id)}
                      >
                        ✦ Resgatar Grátis (Feito!)
                      </PixelButton>
                    ) : (
                      <div className="space-y-1.5">
                        {hero.unlockFeatDesc && (
                          <div className="text-center text-[10px] text-amber-300/90 font-semibold">
                            {hero.unlockFeatDesc}
                          </div>
                        )}
                        <PixelButton
                          variant="gold"
                          className="w-full font-mono-num"
                          disabled={!canUnlock}
                          onClick={() => onUnlockHero(hero.id)}
                        >
                          Desbloquear ({hero.unlockCost} Ouro)
                        </PixelButton>
                      </div>
                    )}
                  </div>
                </PixelPanel>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: RELÍQUIAS PERMANENTES — Vertical Shrine Cards */}
      {activeTab === 'reliquias' && (
        <section className="space-y-4 animate-phase-in">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5c4328]/60 pb-2.5">
            <h2 className="font-pixel text-xs uppercase tracking-wider text-amber-400">
              Relíquias Permanentes (Bronze → Celestial)
            </h2>
            <span className="text-xs text-[#c7b396]">
              Cada patente sobe a cada 3 níveis de aprimoramento.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {EQUIPMENT_DEFS.map((eq) => {
              const level = save.equipment[eq.slot];
              const cost = eq.baseCost + level * eq.stepCost;
              const canBuy = save.gold >= cost;
              const tierName = getEquipmentTierName(level);
              const tierIndex = Math.min(EQUIPMENT_TIERS.length - 1, Math.floor(level / 3));

              return (
                <PixelPanel
                  key={eq.slot}
                  variant={tierIndex >= 3 ? 'gold' : 'obsidian'}
                  fret
                  className="flex flex-col justify-between p-4 pt-5 gap-3"
                >
                  {/* Centered Tier Ribbon */}
                  <div className="flex justify-center -mt-2">
                    <PixelBadge
                      variant={tierIndex >= 3 ? 'gold' : 'obsidian'}
                      className="font-mono-num px-3 py-0.5 text-[11px] whitespace-nowrap"
                    >
                      {tierName} Nv.{level}
                    </PixelBadge>
                  </div>

                  {/* Large Framed HD Shrine Painting */}
                  <div className="relative aspect-square w-full overflow-hidden border-2 border-[#78552d] bg-[#0b0e14] shadow-inner">
                    <img
                      src={RELIC_CARD_ART[eq.slot]}
                      alt={eq.name}
                      onError={(e) => {
                        e.currentTarget.src = RELIC_ART[eq.slot];
                        e.currentTarget.className = 'h-full w-full object-contain p-8 [image-rendering:pixelated]';
                      }}
                      className="h-full w-full object-cover scale-[1.07] transition-transform duration-300 hover:scale-[1.11]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(11,14,20,0.65)]"
                    />
                  </div>

                  {/* Uniform Non-Overlapping Title & Stat Rows */}
                  <div className="space-y-1.5 min-w-0">
                    <h3 className="font-display text-sm xl:text-base font-black text-[#fef3c7] leading-tight min-h-[2.5rem] flex items-center">
                      {eq.name}
                    </h3>
                    <p className="text-[11px] text-[#c7b396] leading-snug min-h-[2rem]">
                      {eq.statLabel}
                    </p>
                    <div className="border-t border-[#3d2d1d] pt-1.5 text-xs font-black text-emerald-300 font-mono-num whitespace-nowrap overflow-hidden text-ellipsis">
                      {eq.bonusPerLevel(level)}
                    </div>
                  </div>

                  {/* 6-Tier Segmented Meter with Sub-Level Pip Markers */}
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-6 gap-1">
                      {EQUIPMENT_TIERS.map((tier, idx) => {
                        const reached = idx < tierIndex;
                        const current = idx === tierIndex;
                        const subFilled = reached ? 3 : current ? Math.max(1, level % 3) : 0;
                        return (
                          <div
                            key={tier}
                            title={`${tier} (Nv. ${idx * 3}–${idx * 3 + 2})`}
                            className="space-y-1"
                          >
                            <div
                              className={`h-2 border bg-[#0b0e14] overflow-hidden ${
                                current
                                  ? 'border-amber-300'
                                  : reached
                                    ? 'border-amber-500/80'
                                    : 'border-[#3d2d1d]'
                              }`}
                            >
                              <div
                                className={`h-full transition-all ${
                                  reached
                                    ? 'bg-amber-400'
                                    : current
                                      ? 'bg-gradient-to-r from-amber-600 to-amber-300'
                                      : 'bg-transparent'
                                }`}
                                style={{
                                  width: `${reached ? 100 : current ? (idx === EQUIPMENT_TIERS.length - 1 ? 100 : ((level % 3) / 3) * 100 + 22) : 0}%`,
                                }}
                              />
                            </div>
                            <div className="flex justify-center gap-0.5">
                              {[0, 1, 2].map((pip) => (
                                <span
                                  key={pip}
                                  className={`h-1 w-1 ${
                                    pip < subFilled ? 'bg-amber-300' : 'bg-[#3d2d1d]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-pixel text-[#c7b396]">
                      <span>Bronze</span>
                      <span className="text-amber-300/90 uppercase">{tierName}</span>
                      <span>Celestial</span>
                    </div>
                  </div>

                  <PixelButton
                    variant={canBuy ? 'gold' : 'obsidian'}
                    size="sm"
                    disabled={!canBuy}
                    title={canBuy ? `Aprimorar ${eq.name} para Nv.${level + 1}` : `Ouro insuficiente (precisa de ${cost})`}
                    onClick={() => onUpgradeEquipment(eq.slot, cost)}
                    className="w-full font-mono-num whitespace-nowrap"
                  >
                    Aprimorar Nv.{level + 1} ({cost} Ouro)
                  </PixelButton>
                </PixelPanel>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 4: CÓDICE */}
      {activeTab === 'codice' && (
        <div className="space-y-5 animate-phase-in">
          {/* 12 Conquistas Folclóricas Resgatáveis */}
          <PixelPanel variant="gold" fret className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-pixel text-xs uppercase text-amber-400">
                Conquistas Folclóricas (Resgate Recompensas em Ouro)
              </div>
              <div className="flex items-center gap-2 text-xs font-mono-num">
                {claimableCount > 0 && (
                  <PixelBadge variant="gold" className="sanctuary-claim-pulse">
                    {claimableCount} pronta(s)
                  </PixelBadge>
                )}
                <span className="text-emerald-300">
                  Resgatadas: {(save.claimedAchievements ?? []).length}/{ACHIEVEMENTS.length}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {sortedAchievements.map((ach) => {
                const unlocked = ach.isUnlocked(save);
                const claimed = (save.claimedAchievements ?? []).includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`flex items-center justify-between gap-2.5 border-2 p-2.5 transition-all ${
                      claimed
                        ? 'border-emerald-500/55 bg-emerald-950/28 opacity-80'
                        : unlocked
                          ? 'border-amber-400 bg-amber-500/12 sanctuary-claim-pulse'
                          : 'border-[#3d2d1d] bg-[#0b0e14] opacity-55'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={ach.iconUrl}
                        alt={ach.name}
                        className={`h-11 w-11 shrink-0 border border-[#4a3724] bg-[#111622] p-0.5 object-contain [image-rendering:pixelated] ${
                          !unlocked ? 'grayscale' : ''
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">{ach.name}</div>
                        <div className="text-[10px] text-[#c7b396] leading-snug">
                          {ach.description}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0">
                      {claimed ? (
                        <PixelBadge variant="emerald" className="text-[10px]" title="Conquista resgatada">
                          <Check className="w-3 h-3" />
                        </PixelBadge>
                      ) : unlocked ? (
                        <PixelButton
                          variant="gold"
                          size="sm"
                          onClick={() => onClaimAchievement(ach.id)}
                          className="font-mono-num text-[10px] px-2.5 py-1"
                        >
                          +{ach.rewardGold}
                        </PixelButton>
                      ) : (
                        <PixelBadge variant="obsidian" className="font-mono-num text-[10px]">
                          <Lock className="w-3 h-3 text-[#8c7b65]" />
                          +{ach.rewardGold}
                        </PixelBadge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </PixelPanel>

          {/* 5 Synergies */}
          <PixelPanel variant="gold" className="p-5 space-y-3">
            <div className="font-pixel text-xs uppercase text-amber-400">
              5 Sinergias Ancestrais (3 Cartas da Mesma Categoria)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {SYNERGIES.map((syn) => (
                <div
                  key={syn.category}
                  className="border-2 border-[#3d2d1d] bg-[#120e0b] p-3"
                >
                  <div className="text-[11px] font-bold uppercase text-amber-400">
                    {syn.category} ({syn.threshold}/{syn.threshold})
                  </div>
                  <div className="text-sm font-extrabold text-white mt-0.5">{syn.name}</div>
                  <p className="text-xs text-[#c7b396] mt-1 leading-relaxed">{syn.description}</p>
                </div>
              ))}
            </div>
          </PixelPanel>

          {/* Grimório de Raízes & Combinações */}
          <PixelPanel variant="obsidian" fret className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-pixel text-xs uppercase text-amber-400">
                Grimório de Raízes &amp; Combinações
              </div>
              <PixelBadge variant="gold" className="font-mono-num">
                {(save.discoveredFusions ?? []).length}/{FUSION_RECIPES.length} Descobertas
              </PixelBadge>
            </div>

            {/* Category & State Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#3d2d1d] py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['Todas', 'Ataque', 'Defesa', 'Crítico', 'Elemental', 'Cálice'] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        setGrimoireCategory(cat);
                      }}
                      className={`border px-2.5 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                        grimoireCategory === cat
                          ? 'border-amber-300 bg-amber-500 text-[#160e04]'
                          : 'border-[#4a3724] bg-[#0b0e14] text-[#d7c6ae] hover:border-amber-500/70'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>

              <div className="inline-flex border border-[#4a3724] bg-[#0b0e14] p-0.5 text-[10px] font-bold">
                {(
                  [
                    { id: 'all', label: 'Todas' },
                    { id: 'discovered', label: 'Descobertas' },
                    { id: 'locked', label: 'Bloqueadas' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setGrimoireState(st.id);
                    }}
                    className={`px-2 py-0.5 cursor-pointer transition-colors ${
                      grimoireState === st.id
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-[#c7b396] hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredFusions.length === 0 ? (
              <div className="border border-dashed border-[#4a3724] bg-[#0b0e14] p-6 text-center text-xs text-[#c7b396]">
                Nenhuma combinação encontrada para este filtro.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredFusions.map((recipe) => {
                  const discovered = (save.discoveredFusions ?? []).includes(recipe.id);
                  const iconUrl = ITEM_ART[recipe.icon] ?? ITEM_ART.sparkles;
                  return (
                    <div
                      key={recipe.id}
                      className={`flex items-start gap-3 border-2 p-3 ${
                        discovered
                          ? 'border-emerald-400/80 bg-emerald-950/25 shadow-[0_0_12px_rgba(16,185,129,0.12)]'
                          : recipe.kind === 'supreme'
                            ? 'border-[#78552d] bg-[#0b0e14]'
                            : 'border-[#3d2d1d] bg-[#0b0e14] opacity-85'
                      }`}
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden border border-[#4a3724] bg-[#0d1017]">
                        <img
                          src={iconUrl}
                          alt={recipe.name}
                          className={`h-full w-full object-cover [image-rendering:pixelated] ${
                            discovered ? '' : 'opacity-65 grayscale-[30%]'
                          }`}
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span
                            className={`text-xs font-extrabold leading-tight ${
                              discovered
                                ? 'text-emerald-200'
                                : recipe.kind === 'supreme'
                                  ? 'text-amber-300'
                                  : 'text-purple-200'
                            }`}
                          >
                            {recipe.kind === 'supreme' ? '★ ' : '⚡ '}
                            {recipe.name}
                          </span>
                          {discovered ? (
                            <span className="text-[9px] font-bold text-emerald-300">DESCOBERTA</span>
                          ) : (
                            <Lock className="w-3 h-3 text-[#7c6a53] shrink-0" />
                          )}
                        </div>
                        <div className="text-[10px] font-mono-num text-[#e8dcc8]">
                          {getCardNameById(recipe.ingredients[0])} +{' '}
                          {getCardNameById(recipe.ingredients[1])}
                        </div>
                        <div className="text-[10px] text-[#c7b396] leading-snug">
                          {recipe.combatEffect}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="border-2 border-rose-500/35 bg-[#120d16] p-3.5 space-y-2.5">
              <div className="font-pixel text-[10px] uppercase text-rose-300">
                Afinidade, Dissonância &amp; Mutações Corrompidas
              </div>
              <p className="text-xs text-[#e8dcc8] leading-relaxed">
                Cartas alinhadas à natureza do Guardião recebem{' '}
                <span className="font-bold text-emerald-300">+25% de eficácia</span>. Cartas
                opostas sofrem <span className="font-bold text-rose-300">-20% (Dissonância)</span>,
                mas consagrar <span className="font-bold text-amber-300">2 cartas dissonantes</span>{' '}
                na mesma expedição desperta uma Mutação Corrompida exclusiva:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-[10px]">
                {heroList.map((hero) => {
                  const mut = CORRUPTED_MUTATIONS[hero.id];
                  return (
                    <div
                      key={hero.id}
                      className="border border-rose-500/35 bg-[#0b0e14] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <img
                          src={hero.portraitUrl}
                          alt={hero.name}
                          className="h-7 w-7 shrink-0 border border-[#5c4328] object-cover [image-rendering:pixelated]"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{hero.name}</div>
                          <div className="text-amber-300 font-semibold truncate">{mut.name}</div>
                        </div>
                      </div>
                      <div className="text-rose-300 font-medium leading-snug">
                        − {mut.tradeOff}
                      </div>
                      <div className="text-emerald-300 font-medium leading-snug">
                        + {mut.bonus}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </PixelPanel>

          {/* Bestiary */}
          <PixelPanel variant="obsidian" className="p-5 space-y-4">
            <div className="font-pixel text-xs uppercase text-amber-400">
              Bestiário Sombrio (17 Assombrações + 6 Soberanos)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {BESTIARY_ENTRIES.map((entry) => {
                const elem = ELEMENT_META[ENEMY_TACTICAL_PROFILES[entry.kind].element];
                return (
                  <div
                    key={entry.kind}
                    className="flex items-center gap-2.5 border-2 border-[#3d2d1d] bg-[#0b0e14] p-2.5"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#111622] border border-[#3d2d1d] overflow-hidden">
                      <div
                        role="img"
                        aria-label={entry.name}
                        className="h-full w-full"
                        style={getSheetPortraitStyle(ENEMY_SPRITE_SHEETS[entry.kind], 0, 0)}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="text-xs font-extrabold text-white break-words leading-snug">
                          {entry.name}
                        </div>
                        <span
                          title={elem.name}
                          className={`shrink-0 border px-1 py-0.5 text-[9px] font-bold leading-none ${elem.bgClass}`}
                        >
                          {elem.symbol}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#c7b396] leading-snug mt-0.5">
                        {entry.role}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 pt-1">
              {chapterList.map((ch) => {
                const theme = CHAPTER_FRAME_CLASSES[ch.id];
                const bossElem = ELEMENT_META[CHAPTER_TACTICAL_PROFILES[ch.id].bossElement];
                return (
                  <div
                    key={ch.id}
                    className={`flex items-start gap-3 border-2 bg-gradient-to-b p-3 ${theme.border} ${theme.bg}`}
                  >
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center bg-[#0b0e14] border overflow-hidden ${theme.border}`}
                    >
                      <div
                        role="img"
                        aria-label={ch.bossName}
                        className="h-full w-full"
                        style={getSheetPortraitStyle(BOSS_SPRITE_SHEETS[ch.id], 0, 0)}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <div className={`text-[10px] font-bold uppercase tracking-wider ${theme.accent}`}>
                          Chefe Cap. {ch.id}
                        </div>
                        <span
                          title={bossElem.name}
                          className={`shrink-0 border px-1 py-0.5 text-[9px] font-bold leading-none ${bossElem.bgClass}`}
                        >
                          {bossElem.symbol}
                        </span>
                      </div>
                      <div className="font-display text-xs font-black text-white break-words leading-snug mt-0.5">
                        {ch.bossName}
                      </div>
                      <div className="text-[10px] text-[#c7b396] break-words leading-snug mt-0.5">
                        {ch.name}
                      </div>
                    </div>
                  </div>
                );
              })}

              {(() => {
                const boiunaElem = ELEMENT_META[BOIUNA_BOSS_META.element];
                return (
                  <div className="flex items-start gap-3 border-2 border-cyan-500/70 bg-gradient-to-b from-cyan-950/35 via-[#0b0e14] to-[#111622] p-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center bg-[#0b0e14] border border-cyan-500/70 overflow-hidden">
                      <div
                        role="img"
                        aria-label={BOIUNA_BOSS_META.name}
                        className="h-full w-full"
                        style={getSheetPortraitStyle(BOIUNA_SPRITE_SHEET, 0, 0)}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                          {BOIUNA_BOSS_META.shortTag}
                        </div>
                        <span
                          title={boiunaElem.name}
                          className={`shrink-0 border px-1 py-0.5 text-[9px] font-bold leading-none ${boiunaElem.bgClass}`}
                        >
                          {boiunaElem.symbol}
                        </span>
                      </div>
                      <div className="font-display text-xs font-black text-white break-words leading-snug mt-0.5">
                        {BOIUNA_BOSS_META.name}
                      </div>
                      <div className="text-[10px] text-[#c7b396] break-words leading-snug mt-0.5">
                        {BOIUNA_BOSS_META.location}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </PixelPanel>

          {/* Elemental Reactions of Brazilian Folklore */}
          <PixelPanel variant="obsidian" className="p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-pixel text-xs uppercase text-amber-400">
                Reações Elementais do Folclore
              </div>
              <PixelBadge variant="gold" className="font-mono-num">
                Desencadeadas: {save.totalReactions ?? 0}
              </PixelBadge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {Object.values(ELEMENTAL_REACTIONS).map((rx) => (
                <div
                  key={rx.id}
                  className="border-2 bg-[#0b0e14] p-3 space-y-1.5"
                  style={{ borderColor: `${rx.color}88` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-display text-sm font-black leading-tight"
                      style={{ color: rx.color }}
                    >
                      {rx.name}
                    </span>
                  </div>
                  <div className="inline-block border border-[#4a3724] bg-[#111622] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#fef3c7]">
                    {rx.comboLabel}
                  </div>
                  <p className="text-[11px] text-[#d7c6ae] leading-snug">{rx.effectDesc}</p>
                </div>
              ))}
            </div>
          </PixelPanel>

          {/* Expedition Relic Almanac (14 Relics) */}
          <PixelPanel variant="obsidian" className="p-5 space-y-3.5">
            {(() => {
              const discovered = new Set(save.discoveredRelics ?? []);
              const foundCount = RUN_RELICS.filter((r) => discovered.has(r.id)).length;
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-pixel text-xs uppercase text-amber-400">
                      Almanaque de Relíquias de Expedição
                    </div>
                    <PixelBadge variant="gold" className="font-mono-num">
                      Descobertas: {foundCount}/{RUN_RELICS.length}
                    </PixelBadge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {RUN_RELICS.map((relic) => {
                      const isFound = discovered.has(relic.id);
                      const rarityLabel =
                        relic.rarity === 'legendary'
                          ? 'Lendária'
                          : relic.rarity === 'epic'
                            ? 'Épica'
                            : 'Rara';
                      const rarityClass =
                        relic.rarity === 'legendary'
                          ? 'text-amber-300 border-amber-400/60 bg-amber-950/35'
                          : relic.rarity === 'epic'
                            ? 'text-purple-200 border-purple-400/55 bg-purple-950/35'
                            : 'text-sky-200 border-sky-400/55 bg-sky-950/35';
                      return (
                        <div
                          key={relic.id}
                          className={`flex items-start gap-2.5 border-2 p-2.5 ${
                            isFound
                              ? 'border-[#5c4328] bg-[#0b0e14]'
                              : 'border-[#2b2219] bg-[#0b0e14]/70 opacity-75'
                          }`}
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#3d2d1d] bg-[#111622] p-1">
                            <img
                              src={relic.imageUrl}
                              alt={isFound ? relic.name : 'Relíquia desconhecida'}
                              className={`h-full w-full object-contain [image-rendering:pixelated] ${
                                isFound ? '' : 'brightness-0 opacity-40'
                              }`}
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-extrabold text-white truncate">
                                {isFound ? relic.name : '???'}
                              </span>
                              {isFound && (
                                <span
                                  className={`shrink-0 border px-1 py-0 text-[8.5px] font-bold ${rarityClass}`}
                                >
                                  {rarityLabel}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-[#c7b396] leading-snug">
                              {isFound
                                ? relic.description
                                : 'Encontre em Baús dos Encantados.'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </PixelPanel>

          {/* Run History Chronicle */}
          <PixelPanel variant="obsidian" className="p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-pixel text-xs uppercase text-amber-400">
                Crônicas da Vigília (Histórico)
              </div>
              <span className="font-mono-num text-[11px] text-[#c7b396]">
                Últimas {Math.min(10, (save.runHistory ?? []).length)} expedições
              </span>
            </div>
            {(save.runHistory ?? []).length === 0 ? (
              <p className="text-xs text-[#a99375]">
                Complete ou encerre uma expedição para registrar suas crônicas, seeds e recordes aqui.
              </p>
            ) : (
              <div className="space-y-2">
                {(save.runHistory ?? []).slice(0, 10).map((entry) => {
                  const hero = HEROES[entry.heroId];
                  const chapter = CHAPTERS[entry.chapterId];
                  const asc = ASCENSION_DEFS[entry.ascensionLevel ?? 0];
                  return (
                    <div
                      key={entry.id}
                      className={`flex flex-wrap items-center justify-between gap-3 border-2 p-2.5 bg-[#0b0e14] ${
                        entry.victory ? 'border-emerald-500/45' : 'border-[#3d2d1d]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          role="img"
                          aria-label={hero.name}
                          className="h-10 w-10 shrink-0 border border-[#4a3724] bg-[#111622]"
                          style={getSheetPortraitStyle(HERO_SPRITE_SHEETS[entry.heroId], 0, 0)}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-display text-xs font-black text-white">
                              {hero.name}
                            </span>
                            <PixelBadge
                              variant={entry.victory ? 'gold' : 'crimson'}
                              className="text-[9px]"
                            >
                              {entry.victory ? 'Vitória' : 'Derrota'}
                            </PixelBadge>
                            {entry.ascensionLevel > 0 && (
                              <span className="border border-amber-500/60 bg-amber-950/40 px-1.5 py-0 font-mono-num text-[9px] font-bold text-amber-200">
                                Chama {asc.roman}
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-[#c7b396] truncate">
                            {chapter.name} · Onda {entry.waveReached}
                            {entry.oathCount > 0 ? ` · ${entry.oathCount} juramento(s)` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 font-mono-num text-[10.5px]">
                        <span className="text-amber-300 font-bold">+{entry.goldEarned} Ouro</span>
                        <span className="text-rose-300 font-bold">Crit {entry.highestCrit}</span>
                        <span className="text-emerald-300">{entry.kills} abates</span>
                        {entry.reactionsTriggered > 0 && (
                          <span className="text-cyan-300">{entry.reactionsTriggered} reações</span>
                        )}
                        {entry.seedCode && onReplaySeed && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playUiClick();
                              onReplaySeed(entry.seedCode);
                              setActiveTab('expedicao');
                            }}
                            className="pixel-btn px-2 py-1 text-[10px] font-bold text-amber-200 cursor-pointer"
                            title={`Repetir seed ${entry.seedCode}`}
                          >
                            Usar Seed
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </PixelPanel>

          {/* Accessibility & Controls Panel */}
          <PixelPanel variant="gold" className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-pixel text-xs uppercase text-amber-400">
                  Ajustes &amp; Acessibilidade
                </div>
                <p className="text-xs text-[#c7b396] mt-0.5">
                  Personalize atalhos, escala da HUD, intensidade do tremor de câmera e modo daltonismo.
                </p>
              </div>
              <PixelButton
                variant="obsidian"
                size="sm"
                onClick={() => {
                  sound.playUiClick();
                  setListeningAction(null);
                  onUpdateSettings({
                    ...settings,
                    keybinds: { ...DEFAULT_KEYBINDS },
                    uiScale: 1,
                    shakeIntensity: 1,
                    musicVolume: 0.7,
                    sfxVolume: 0.85,
                    colorblindMode: false,
                  });
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar Padrão
              </PixelButton>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Keybind Remapping */}
              <div className="border-2 border-[#3d2d1d] bg-[#120e0b] p-3.5 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#e8dcc8]">
                  Remapeamento de Controles
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      { key: 'attack', label: 'Atacar' },
                      { key: 'guard', label: 'Defender' },
                      { key: 'ultimate', label: 'Supremo' },
                      { key: 'autoTurn', label: 'Auto-Turno' },
                      { key: 'moveLeft', label: 'Alvo Anterior' },
                      { key: 'moveRight', label: 'Próximo Alvo' },
                      { key: 'pause', label: 'Pausa' },
                    ] as Array<{ key: keyof KeybindConfig; label: string }>
                  ).map((item) => {
                    const isListening = listeningAction === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setListeningAction(isListening ? null : item.key)}
                        className={`flex items-center justify-between border-2 px-3 py-2 text-xs transition-colors cursor-pointer ${
                          isListening
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200 animate-pulse'
                            : 'border-[#4a3724] bg-[#1a1410] hover:border-amber-500/70 text-slate-200'
                        }`}
                      >
                        <span className="font-semibold">{item.label}</span>
                        <kbd className="border border-slate-600 bg-[#120e0b] px-2 py-0.5 font-mono-num font-bold text-amber-300">
                          {isListening ? 'Tecla...' : formatKeyCode(settings.keybinds[item.key])}
                        </kbd>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scale, Shake & Colorblindness */}
              <div className="border-2 border-[#3d2d1d] bg-[#120e0b] p-3.5 space-y-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#e8dcc8] mb-1.5">
                    Escala da Interface (HUD)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {([0.9, 1, 1.15] as const).map((sc) => (
                      <PixelButton
                        key={sc}
                        variant={settings.uiScale === sc ? 'gold' : 'obsidian'}
                        size="sm"
                        onClick={() => {
                          sound.playUiClick();
                          onUpdateSettings({ ...settings, uiScale: sc });
                        }}
                        className="font-mono-num"
                      >
                        {Math.round(sc * 100)}%
                      </PixelButton>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#e8dcc8] mb-1.5">
                    Tremor de Câmera (Screen Shake)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {([0, 0.5, 1] as const).map((sh) => (
                      <PixelButton
                        key={sh}
                        variant={settings.shakeIntensity === sh ? 'gold' : 'obsidian'}
                        size="sm"
                        onClick={() => {
                          sound.playUiClick();
                          onUpdateSettings({ ...settings, shakeIntensity: sh });
                        }}
                        className="font-mono-num"
                      >
                        {Math.round(sh * 100)}%
                      </PixelButton>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end pt-2 border-t border-[#3d2d1d]">
                  <label className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2 font-bold text-[#e8dcc8]">
                      <span className="whitespace-nowrap">Volume da Música</span>
                      <span className="w-11 text-right font-mono-num text-amber-300 shrink-0">
                        {Math.round(settings.musicVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(settings.musicVolume * 100)}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...settings,
                          musicVolume: Number(e.target.value) / 100,
                        })
                      }
                      className="block h-2 w-full accent-amber-400 cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2 font-bold text-[#e8dcc8]">
                      <span className="whitespace-nowrap">Volume dos Efeitos (SFX)</span>
                      <span className="w-11 text-right font-mono-num text-amber-300 shrink-0">
                        {Math.round(settings.sfxVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(settings.sfxVolume * 100)}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...settings,
                          sfxVolume: Number(e.target.value) / 100,
                        })
                      }
                      onPointerUp={() => sound.playUiClick()}
                      className="block h-2 w-full accent-amber-400 cursor-pointer"
                    />
                  </label>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#3d2d1d]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-200">Modo Daltonismo</div>
                      <div className="text-[11px] text-[#c7b396]">
                        Símbolos geométricos de raridade e escudos hachurados
                      </div>
                    </div>
                    <PixelButton
                      variant={settings.colorblindMode ? 'emerald' : 'obsidian'}
                      size="sm"
                      onClick={() => {
                        sound.playUiClick();
                        onUpdateSettings({
                          ...settings,
                          colorblindMode: !settings.colorblindMode,
                        });
                      }}
                    >
                      {settings.colorblindMode ? 'Ativado' : 'Desativado'}
                    </PixelButton>
                  </div>
                  {/* Live Colorblind Symbols & Hatched Shield Preview */}
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 border px-2.5 py-1.5 text-[10px] font-mono-num ${
                      settings.colorblindMode
                        ? 'border-emerald-500/60 bg-emerald-950/20'
                        : 'border-[#3d2d1d] bg-[#0b0e14]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-slate-200">
                      <span className="border border-slate-500 px-1.5 py-0.5">○ Comum</span>
                      <span className="border border-sky-400 px-1.5 py-0.5 text-sky-300">◇ Rara</span>
                      <span className="border border-emerald-400 px-1.5 py-0.5 text-emerald-300">◈ Épica</span>
                      <span className="border border-amber-400 px-1.5 py-0.5 text-amber-300">★ Lend.</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[#c7b396]">Escudo:</span>
                      <div className="h-3 w-16 border border-amber-300 bg-[#0b0e14] overflow-hidden">
                        <div className="h-full w-3/4 shield-hatched" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#3d2d1d]">
                  <div className="flex items-center justify-between gap-2 border border-[#3d2d1d] bg-[#0b0e14] px-2.5 py-2 sm:col-span-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-200 leading-tight">
                        Auto-Turno em Batalha
                      </div>
                      <div className="text-[10px] text-[#c7b396] leading-tight">
                        Comando manual (padrão): Atacar, Defender e Supremo são decisões suas. Ligado,
                        o Guardião joga sozinho e você só escolhe o alvo.
                      </div>
                    </div>
                    <PixelButton
                      variant={settings.autoTurn ? 'emerald' : 'obsidian'}
                      size="sm"
                      onClick={() => {
                        sound.playUiClick();
                        onUpdateSettings({
                          ...settings,
                          autoTurn: !settings.autoTurn,
                        });
                      }}
                    >
                      {settings.autoTurn ? 'Ligado' : 'Manual'}
                    </PixelButton>
                  </div>
                  <div className="flex items-center justify-between gap-2 border border-[#3d2d1d] bg-[#0b0e14] px-2.5 py-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-200 leading-tight">
                        Reduzir Flashes
                      </div>
                      <div className="text-[10px] text-[#c7b396] leading-tight">
                        Suaviza brilhos no Supremo automático
                      </div>
                    </div>
                    <PixelButton
                      variant={settings.reduceFlashes ? 'emerald' : 'obsidian'}
                      size="sm"
                      onClick={() => {
                        sound.playUiClick();
                        onUpdateSettings({
                          ...settings,
                          reduceFlashes: !settings.reduceFlashes,
                        });
                      }}
                    >
                      {settings.reduceFlashes ? 'Sim' : 'Não'}
                    </PixelButton>
                  </div>
                  <div className="flex items-center justify-between gap-2 border border-[#3d2d1d] bg-[#0b0e14] px-2.5 py-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-200 leading-tight">
                        Auto-Pausa
                      </div>
                      <div className="text-[10px] text-[#c7b396] leading-tight">
                        Pausa ao trocar de janela/aba
                      </div>
                    </div>
                    <PixelButton
                      variant={settings.autoPauseOnBlur ? 'emerald' : 'obsidian'}
                      size="sm"
                      onClick={() => {
                        sound.playUiClick();
                        onUpdateSettings({
                          ...settings,
                          autoPauseOnBlur: !settings.autoPauseOnBlur,
                        });
                      }}
                    >
                      {settings.autoPauseOnBlur ? 'Sim' : 'Não'}
                    </PixelButton>
                  </div>
                </div>
              </div>
            </div>
          </PixelPanel>

          {/* Account Records + Save Backup Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <PixelPanel variant="obsidian" className="p-5 space-y-3">
              <div className="font-pixel text-xs uppercase text-amber-400">
                Registros da Conta
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono-num">
                <div className="border-2 border-[#3d2d1d] bg-[#120e0b] p-3">
                  <div className="text-[10px] uppercase text-[#c7b396]">Melhor Onda</div>
                  <div className="text-lg font-black text-white mt-0.5">{save.bestWave}</div>
                </div>
                <div className="border-2 border-[#3d2d1d] bg-[#120e0b] p-3">
                  <div className="text-[10px] uppercase text-[#c7b396]">Vitórias</div>
                  <div className="text-lg font-black text-amber-400 mt-0.5">
                    {save.runsCompleted}
                  </div>
                </div>
                <div className="border-2 border-[#3d2d1d] bg-[#120e0b] p-3">
                  <div className="text-[10px] uppercase text-[#c7b396]">Capítulos</div>
                  <div className="text-lg font-black text-emerald-300 mt-0.5">
                    {(save.clearedChapters ?? []).length}/5
                  </div>
                </div>
                <div className="border-2 border-[#3d2d1d] bg-[#120e0b] p-3">
                  <div className="text-[10px] uppercase text-[#c7b396]">Maior Crítico</div>
                  <div className="text-lg font-black text-rose-300 mt-0.5">{save.highestCrit}</div>
                </div>
                <div className="border-2 border-[#3d2d1d] bg-[#120e0b] p-3">
                  <div className="text-[10px] uppercase text-[#c7b396]">Abates Totais</div>
                  <div className="text-lg font-black text-cyan-300 mt-0.5">{save.totalKills}</div>
                </div>
                <div className="border-2 border-[#3d2d1d] bg-[#120e0b] p-3">
                  <div className="text-[10px] uppercase text-[#c7b396]">Guardiões</div>
                  <div className="text-lg font-black text-amber-300 mt-0.5">
                    {save.unlockedHeroes.length}/{heroList.length}
                  </div>
                </div>
              </div>
            </PixelPanel>

            <PixelPanel variant="obsidian" className="p-5 space-y-3">
              <div className="font-pixel text-xs uppercase text-amber-400">
                Backup & Controle de Save
              </div>
              <p className="text-xs text-[#c7b396] leading-relaxed">
                Exporte seu progresso local em JSON, restaure um arquivo salvo ou reinicie o save.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2.5 pt-1">
                <PixelButton variant="gold" size="sm" onClick={handleExportSave}>
                  <Download className="w-4 h-4" />
                  Exportar JSON
                </PixelButton>
                <PixelButton
                  variant="obsidian"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-4 h-4" />
                  Importar JSON
                </PixelButton>
                <PixelButton
                  variant="crimson"
                  size="sm"
                  onClick={() => setConfirmResetOpen(true)}
                >
                  <RotateCcw className="w-4 h-4" />
                  Reiniciar Save
                </PixelButton>
              </div>

              {backupNotice && (
                <div
                  role="status"
                  className={`flex items-center justify-between gap-2 border-2 px-3 py-2 text-xs font-semibold animate-phase-in ${
                    backupNotice.kind === 'ok'
                      ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                      : 'border-rose-500 bg-rose-950/60 text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {backupNotice.kind === 'ok' ? (
                      <Check className="w-4 h-4 shrink-0 text-emerald-300" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 text-rose-300" />
                    )}
                    <span>{backupNotice.text}</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Fechar aviso"
                    onClick={() => setBackupNotice(null)}
                    className="p-0.5 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </PixelPanel>
          </div>
        </div>
      )}

      {/* Double-Confirmation Modal for Save Reset (Portal prevents transform trapping) */}
      {confirmResetOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-save-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <PixelPanel variant="crimson" className="animate-banner-pop w-full max-w-md p-6 space-y-4">
              <div className="flex items-center gap-2 text-rose-300">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 id="reset-save-title" className="font-display text-xl font-black">
                  Reiniciar todo o progresso?
                </h3>
              </div>
              <p className="text-sm text-[#e8dcc8] leading-relaxed">
                Esta ação apaga Ouro, Guardiões desbloqueados, Relíquias e Recordes locais. Exporte
                um backup JSON antes se quiser guardar este progresso.
              </p>
              <div className="space-y-1.5">
                <label htmlFor="confirm-reset-input" className="block text-xs text-rose-200 font-semibold">
                  Digite <span className="font-mono-num font-black text-amber-300">REINICIAR</span> para confirmar:
                </label>
                <input
                  id="confirm-reset-input"
                  type="text"
                  autoComplete="off"
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder="REINICIAR"
                  className="w-full border-2 border-rose-500/60 bg-[#0b0e14] px-3 py-2 font-mono-num text-sm font-bold text-white outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <PixelButton
                  variant="obsidian"
                  size="sm"
                  onClick={() => {
                    setConfirmResetOpen(false);
                    setResetConfirmText('');
                  }}
                >
                  Cancelar
                </PixelButton>
                <PixelButton
                  variant="crimson"
                  size="sm"
                  disabled={resetConfirmText.trim().toUpperCase() !== 'REINICIAR'}
                  onClick={handleConfirmReset}
                >
                  Confirmar Reinício
                </PixelButton>
              </div>
            </PixelPanel>
          </div>,
          document.body
        )}
    </div>
  );
}
