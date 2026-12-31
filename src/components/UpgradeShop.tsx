import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Ban,
  BookOpen,
  Check,
  Crown,
  Lock,
  RefreshCw,
  Unlock,
} from 'lucide-react';
import {
  CORRUPTED_MUTATIONS,
  HEROES,
  ITEM_ART,
  SYNERGIES,
  applyUpgradeCardToStats,
  getCardAffinity,
  getCardDynamicCost,
  getCardEvolutionState,
  getCardFusionHints,
  getCategoryCounts,
  getFusionRecipeById,
  willCompleteSynergy,
} from '../game/data';
import {
  ENEMY_SPRITE_SHEETS,
  getBossSpriteSheet,
  getSheetPortraitStyle,
} from '../game/sprites';
import type {
  CardCategory,
  CardRarity,
  ChapterId,
  RunHeroStats,
  TrailModifierDef,
  TrailModifierId,
  UpgradeCard,
  WavePreview,
} from '../game/types';
import { useGamepadActions } from '../game/gamepad';
import { PixelBadge, PixelButton, PixelPanel } from './PixelUI';

interface UpgradeShopProps {
  waveCleared: number;
  ballsBank: number;
  rerollCost: number;
  cards: UpgradeCard[];
  purchasedCardIds: string[];
  picksUsed: number;
  maxPicks: number;
  heroStats: RunHeroStats;
  nextWavePreview: WavePreview;
  chapterId: ChapterId;
  colorblindMode?: boolean;
  externalPaused?: boolean;
  awakeningNotice?: {
    title: string;
    subtitle: string;
    effect: string;
    kind: 'supreme' | 'universal' | 'corrupted';
  } | null;
  trailOptions?: [TrailModifierDef, TrailModifierDef];
  selectedTrail?: TrailModifierId;
  onSelectTrail?: (id: TrailModifierId) => void;
  onOpenGrimoire?: () => void;
  onBuyCard: (card: UpgradeCard) => void;
  onToggleLockCard?: (cardId: string) => void;
  onBanishCard?: (cardId: string) => void;
  onReroll: () => void;
  onNextWave: () => void;
}

const RARITY_SYMBOLS: Record<CardRarity, string> = {
  common: '○',
  rare: '◇',
  epic: '◈',
  legendary: '★',
};

const RARITY_STYLES: Record<
  CardRarity,
  { border: string; bg: string; badge: string; label: string }
> = {
  common: {
    border: 'border-[#4a3724] hover:border-slate-400',
    bg: 'from-[#1a1410] to-[#120e0b]',
    badge: 'bg-slate-800 text-[#e8dcc8] border border-slate-600',
    label: 'Comum',
  },
  rare: {
    border: 'border-sky-500/70 hover:border-sky-400',
    bg: 'from-sky-950/45 via-[#1a1410] to-[#120e0b]',
    badge: 'bg-sky-950 text-sky-300 border border-sky-500/50',
    label: 'Rara',
  },
  epic: {
    border: 'border-emerald-500/75 hover:border-emerald-400',
    bg: 'from-emerald-950/45 via-[#1a1410] to-[#120e0b]',
    badge: 'bg-emerald-950 text-emerald-300 border border-emerald-500/50',
    label: 'Épica',
  },
  legendary: {
    border: 'border-amber-400/90 hover:border-amber-300',
    bg: 'from-amber-950/50 via-[#1a1410] to-[#120e0b]',
    badge: 'bg-amber-950 text-amber-300 border border-amber-400/60',
    label: 'Lendária',
  },
};

const CATEGORY_COLORS: Record<CardCategory, string> = {
  Ataque: 'text-amber-300 bg-amber-500/10 border-amber-500/40',
  Defesa: 'text-sky-300 bg-sky-500/10 border-sky-500/40',
  Crítico: 'text-rose-300 bg-rose-500/10 border-rose-500/40',
  Elemental: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/40',
  Cálice: 'text-yellow-300 bg-yellow-500/10 border-yellow-500/40',
};

function CardIcon({ icon }: { icon: string }) {
  const url = ITEM_ART[icon] ?? ITEM_ART.sparkles;
  return (
    <img
      src={url}
      alt=""
      aria-hidden="true"
      className="h-full w-full object-cover [image-rendering:pixelated]"
    />
  );
}

export function UpgradeShop({
  waveCleared,
  ballsBank,
  rerollCost,
  cards,
  purchasedCardIds,
  picksUsed,
  maxPicks,
  heroStats,
  nextWavePreview,
  chapterId,
  colorblindMode = false,
  externalPaused = false,
  awakeningNotice = null,
  trailOptions,
  selectedTrail = 'safe_clearing',
  onSelectTrail,
  onOpenGrimoire,
  onBuyCard,
  onToggleLockCard,
  onBanishCard,
  onReroll,
  onNextWave,
}: UpgradeShopProps) {
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [headerFlash, setHeaderFlash] = useState(false);
  const picksRemaining = Math.max(0, maxPicks - picksUsed);
  const altarLimitReached = picksRemaining <= 0;

  useGamepadActions(
    {
      onMoveAxis: (dir) => {
        if (cards.length > 0) {
          setFocusedIndex((prev) => (prev + dir + cards.length) % cards.length);
        }
      },
      onConfirm: () => {
        const focusedCard = cards[focusedIndex];
        if (focusedCard) onBuyCard(focusedCard);
      },
      onSpecial: () => onReroll(),
      onCancel: () => {
        if (altarLimitReached) onNextWave();
      },
      onToggleAuto: () => onOpenGrimoire?.(),
    },
    !externalPaused
  );

  useEffect(() => {
    if (!awakeningNotice) return;
    setHeaderFlash(true);
    const id = window.setTimeout(() => setHeaderFlash(false), 650);
    return () => window.clearTimeout(id);
  }, [awakeningNotice]);

  useEffect(() => {
    setFocusedIndex(0);
  }, [cards]);

  // Auto-advance keyboard focus to the next unpurchased card after buying
  useEffect(() => {
    const current = cards[focusedIndex];
    if (current && purchasedCardIds.includes(current.id)) {
      const nextIdx = cards.findIndex((c) => !purchasedCardIds.includes(c.id));
      if (nextIdx >= 0) {
        setFocusedIndex(nextIdx);
      }
    }
  }, [cards, focusedIndex, purchasedCardIds]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (externalPaused) return;
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (cards.length > 0) {
          e.preventDefault();
          setFocusedIndex((prev) => (prev - 1 + cards.length) % cards.length);
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (cards.length > 0) {
          e.preventDefault();
          setFocusedIndex((prev) => (prev + 1) % cards.length);
        }
      } else if (e.key === '1' && cards[0]) {
        onBuyCard(cards[0]);
      } else if (e.key === '2' && cards[1]) {
        onBuyCard(cards[1]);
      } else if (e.key === '3' && cards[2]) {
        onBuyCard(cards[2]);
      } else if (e.key === 'r' || e.key === 'R') {
        onReroll();
      } else if (e.key === 'Enter') {
        const focusedCard = cards[focusedIndex];
        const isExplicitBtn =
          target instanceof HTMLButtonElement && target.dataset.cardIndex === undefined;
        if (focusedCard && !isExplicitBtn) {
          e.preventDefault();
          onBuyCard(focusedCard);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        onNextWave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cards, externalPaused, focusedIndex, onBuyCard, onReroll, onNextWave]);

  const categoryCounts = useMemo(
    () => getCategoryCounts(heroStats.acquiredSkills),
    [heroStats.acquiredSkills]
  );

  const hoveredCard = useMemo(() => {
    if (hoveredCardId) {
      const found = cards.find((c) => c.id === hoveredCardId);
      if (found && !purchasedCardIds.includes(found.id)) return found;
    }
    const focused = cards[focusedIndex];
    if (focused && !purchasedCardIds.includes(focused.id)) return focused;
    return null;
  }, [cards, focusedIndex, hoveredCardId, purchasedCardIds]);

  const hoveredResult = useMemo(() => {
    if (!hoveredCard) return null;
    return applyUpgradeCardToStats(heroStats, hoveredCard);
  }, [heroStats, hoveredCard]);

  const previewStats = hoveredResult?.nextStats ?? null;

  const secondaryDiffs = useMemo(() => {
    if (!previewStats) return [];
    const diffs: Array<{ label: string; before: string; after: string }> = [];
    if (previewStats.armor !== heroStats.armor) {
      diffs.push({
        label: 'Armadura',
        before: String(heroStats.armor),
        after: String(previewStats.armor),
      });
    }
    if (previewStats.lifesteal !== heroStats.lifesteal) {
      diffs.push({
        label: 'Roubo Vida',
        before: `${Math.round(heroStats.lifesteal * 100)}%`,
        after: `${Math.round(previewStats.lifesteal * 100)}%`,
      });
    }
    if (previewStats.poisonDps !== heroStats.poisonDps) {
      diffs.push({
        label: 'Veneno',
        before: `${heroStats.poisonDps}/s`,
        after: `${previewStats.poisonDps}/s`,
      });
    }
    if (previewStats.chainLightning !== heroStats.chainLightning) {
      diffs.push({
        label: 'Raios',
        before: String(heroStats.chainLightning),
        after: String(previewStats.chainLightning),
      });
    }
    if (previewStats.splashRadius !== heroStats.splashRadius) {
      diffs.push({
        label: 'Área',
        before: `${heroStats.splashRadius}px`,
        after: `${previewStats.splashRadius}px`,
      });
    }
    if (previewStats.bonusBallsPerKill !== heroStats.bonusBallsPerKill) {
      diffs.push({
        label: 'Esferas/Abate',
        before: `+${heroStats.bonusBallsPerKill}`,
        after: `+${previewStats.bonusBallsPerKill}`,
      });
    }
    if (previewStats.bonusUltPerKill !== heroStats.bonusUltPerKill) {
      diffs.push({
        label: 'Supremo/Abate',
        before: `+${heroStats.bonusUltPerKill}%`,
        after: `+${previewStats.bonusUltPerKill}%`,
      });
    }
    if (previewStats.gateBonusValue !== heroStats.gateBonusValue) {
      diffs.push({
        label: 'Bônus Portal',
        before: `+${heroStats.gateBonusValue}`,
        after: `+${previewStats.gateBonusValue}`,
      });
    }
    if (previewStats.goldBonusMult !== heroStats.goldBonusMult) {
      diffs.push({
        label: 'Mult. Ouro',
        before: `${heroStats.goldBonusMult}×`,
        after: `${previewStats.goldBonusMult}×`,
      });
    }
    if (previewStats.thornsRatio !== heroStats.thornsRatio) {
      diffs.push({
        label: 'Espinhos',
        before: `${Math.round(heroStats.thornsRatio * 100)}%`,
        after: `${Math.round(previewStats.thornsRatio * 100)}%`,
      });
    }
    if (previewStats.shieldToAtkRatio !== heroStats.shieldToAtkRatio) {
      diffs.push({
        label: 'Escudo→ATK',
        before: `${Math.round(heroStats.shieldToAtkRatio * 100)}%`,
        after: `${Math.round(previewStats.shieldToAtkRatio * 100)}%`,
      });
    }
    if (previewStats.fireTrailDps !== heroStats.fireTrailDps) {
      diffs.push({
        label: 'Brasas',
        before: `${heroStats.fireTrailDps}/s`,
        after: `${previewStats.fireTrailDps}/s`,
      });
    }
    if (previewStats.executeThreshold !== heroStats.executeThreshold) {
      diffs.push({
        label: 'Execução',
        before: `${Math.round(heroStats.executeThreshold * 100)}%`,
        after: `${Math.round(previewStats.executeThreshold * 100)}%`,
      });
    }
    if (previewStats.abyssMarkBonus !== heroStats.abyssMarkBonus) {
      diffs.push({
        label: 'Marca Abissal',
        before: `+${Math.round(heroStats.abyssMarkBonus * 100)}%`,
        after: `+${Math.round(previewStats.abyssMarkBonus * 100)}%`,
      });
    }
    if (previewStats.multiStrike !== heroStats.multiStrike) {
      diffs.push({
        label: 'Projéteis/Golpe',
        before: `${heroStats.multiStrike}×`,
        after: `${previewStats.multiStrike}×`,
      });
    }
    if ((previewStats.hitsPerTurn ?? 1) !== (heroStats.hitsPerTurn ?? 1)) {
      diffs.push({
        label: 'Golpes/Turno',
        before: `${heroStats.hitsPerTurn ?? 1}×`,
        after: `${previewStats.hitsPerTurn ?? 1}×`,
      });
    }
    if ((previewStats.moveTiles ?? 1) !== (heroStats.moveTiles ?? 1)) {
      diffs.push({
        label: 'Passo',
        before: `${heroStats.moveTiles ?? 1}c`,
        after: `${previewStats.moveTiles ?? 1}c`,
      });
    }
    if ((previewStats.attackRangeTiles ?? 1) !== (heroStats.attackRangeTiles ?? 1)) {
      diffs.push({
        label: 'Alcance',
        before: `${heroStats.attackRangeTiles ?? 1}c`,
        after: `${previewStats.attackRangeTiles ?? 1}c`,
      });
    }
    return diffs;
  }, [heroStats, previewStats]);

  const atkChanged = previewStats ? previewStats.atk !== heroStats.atk : false;
  const hpChanged = previewStats
    ? previewStats.hp !== heroStats.hp || previewStats.maxHp !== heroStats.maxHp
    : false;
  const shieldChanged = previewStats ? previewStats.waveShield !== heroStats.waveShield : false;
  const critChanged = previewStats
    ? previewStats.critChance !== heroStats.critChance || previewStats.critMult !== heroStats.critMult
    : false;
  const hitsChanged = previewStats
    ? (previewStats.hitsPerTurn ?? 1) !== (heroStats.hitsPerTurn ?? 1)
    : false;
  const laneChanged = previewStats
    ? (previewStats.moveTiles ?? 1) !== (heroStats.moveTiles ?? 1) ||
      (previewStats.attackRangeTiles ?? 1) !== (heroStats.attackRangeTiles ?? 1)
    : false;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Altar Header */}
      <PixelPanel
        variant="gold"
        fret
        className={`overflow-hidden flex flex-wrap items-center justify-between gap-4 p-5 transition-all duration-300 ${
          headerFlash ? 'ring-2 ring-amber-300 brightness-125' : ''
        }`}
      >
        <img
          src="./art/bg-altar.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50 [image-rendering:pixelated]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#120e0b]/92 via-[#120e0b]/78 to-[#120e0b]/86"
        />

        <div className="relative z-10">
          <span className="font-pixel text-[11px] uppercase tracking-wider text-amber-400">
            Altar dos Encantados • Onda {waveCleared} Superada
          </span>
          <h2 className="font-display text-2xl font-black text-white mt-0.5">
            Oferendas e Evolução de Poderes
          </h2>
          <p className="text-xs text-[#e8dcc8] mt-1">
            Atalhos:{' '}
            <kbd className="px-1.5 py-0.5 border border-[#4a3724] bg-[#120e0b] text-slate-200 font-mono-num">
              ←/→
            </kbd>{' '}
            inspecionar,{' '}
            <kbd className="px-1.5 py-0.5 border border-[#4a3724] bg-[#120e0b] text-slate-200 font-mono-num">
              Enter / 1-3
            </kbd>{' '}
            consagrar,{' '}
            <kbd className="px-1.5 py-0.5 border border-[#4a3724] bg-[#120e0b] text-slate-200 font-mono-num">
              R
            </kbd>{' '}
            sortear,{' '}
            <kbd className="px-1.5 py-0.5 border border-[#4a3724] bg-[#120e0b] text-slate-200 font-mono-num">
              Espaço
            </kbd>{' '}
            avançar.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <div className="border-2 border-[#c2781a] bg-[#120e0b]/95 px-3.5 py-2 text-center shadow-[inset_0_1px_0_rgba(251,191,36,0.2)]">
            <div className="text-[10px] font-pixel uppercase text-amber-300/80">
              Escolhas: {picksUsed}/{maxPicks}
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-1.5 text-sm font-black font-mono-num">
              {Array.from({ length: maxPicks }).map((_, idx) => (
                <span
                  key={idx}
                  className={idx < picksUsed ? 'text-emerald-400' : 'text-amber-300'}
                >
                  {idx < picksUsed ? '◆' : '◇'}
                </span>
              ))}
            </div>
            <div className="text-[9px] text-[#c7b396] mt-0.5">
              {altarLimitReached
                ? 'Limite atingido • Avance!'
                : maxPicks === 2
                  ? '✦ Bônus de Chefe (2)'
                  : 'Esferas extras salvas'}
            </div>
          </div>

          <div className="border-2 border-[#b45309] bg-[#120e0b]/95 px-4 py-2 text-right shadow-[inset_0_1px_0_rgba(251,191,36,0.2)]">
            <div className="text-[10px] font-pixel uppercase text-amber-300/80">
              Esferas no Altar
            </div>
            <div className="text-xl font-black text-amber-400 font-mono-num">{ballsBank} ●</div>
          </div>

          {onBanishCard && (
            <div
              title="Selos de Banimento: remova cartas indesejadas do baralho até o fim da expedição"
              className="border-2 border-rose-500/55 bg-[#120e0b]/95 px-2.5 py-2 text-center font-mono-num"
            >
              <div className="text-[9px] font-pixel uppercase text-rose-300">Selos</div>
              <div className="text-sm font-black text-rose-200 leading-tight">
                {heroStats.banishesRemaining ?? 0}
              </div>
            </div>
          )}
          <PixelButton
            variant={rerollCost === 0 && !altarLimitReached ? 'gold' : 'obsidian'}
            size="md"
            onClick={onReroll}
            disabled={altarLimitReached || ballsBank < rerollCost}
            className="font-mono-num"
          >
            <RefreshCw className="w-4 h-4" />
            {altarLimitReached
              ? 'Altar Selado'
              : rerollCost === 0
                ? 'Sortear (Grátis!)'
                : `Sortear (${rerollCost} ●)`}
          </PixelButton>
          {onOpenGrimoire && (
            <PixelButton variant="obsidian" size="md" onClick={onOpenGrimoire}>
              <BookOpen className="w-4 h-4" />
              Grimório [G]
            </PixelButton>
          )}
        </div>
      </PixelPanel>

      {/* Mapa Vivo 1→10 da Expedição */}
      <div className="border-2 border-[#4a3724] bg-[#0b0e14]/95 px-3 py-2">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="font-pixel text-[9.5px] uppercase tracking-wider text-amber-400">
            Mapa Vivo do Capítulo
          </span>
          <span className="font-mono-num text-[10px] text-[#c7b396]">
            ● Combate · ✦ Evento · ☠ Mini-Chefe · 👑 Soberano
          </span>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {Array.from({ length: 10 }, (_, idx) => {
            const blockStart = Math.floor(Math.max(0, waveCleared) / 10) * 10 + 1;
            const nodeWave = blockStart + idx;
            const done = nodeWave <= waveCleared;
            const isNext = nodeWave === waveCleared + 1;
            const isBoss = nodeWave % 10 === 0;
            const isMini = !isBoss && nodeWave % 5 === 0;
            const isEvent = !isBoss && !isMini && (nodeWave % 10 === 3 || nodeWave % 10 === 7);
            const glyph = isBoss ? '👑' : isMini ? '☠' : isEvent ? '✦' : '●';
            const titleText = isBoss
              ? `Onda ${nodeWave}: Chefe Soberano`
              : isMini
                ? `Onda ${nodeWave}: Mini-Chefe / Baú`
                : isEvent
                  ? `Onda ${nodeWave}: Evento do Folclore`
                  : `Onda ${nodeWave}: Combate`;
            return (
              <div key={nodeWave} className="flex items-center flex-1 min-w-[44px]">
                <div
                  title={titleText}
                  className={`flex flex-col items-center justify-center w-full border px-1 py-1 font-mono-num text-[10px] transition-all ${
                    isNext
                      ? 'border-amber-400 bg-amber-500/20 text-[#fef08a] shadow-[0_0_10px_rgba(245,158,11,0.35)] font-black'
                      : done
                        ? 'border-emerald-500/60 bg-emerald-950/35 text-emerald-300'
                        : isBoss
                          ? 'border-rose-500/65 bg-rose-950/30 text-rose-200'
                          : isMini
                            ? 'border-amber-500/55 bg-amber-950/25 text-amber-200'
                            : isEvent
                              ? 'border-purple-500/55 bg-purple-950/25 text-purple-200'
                              : 'border-[#3d2d1d] bg-[#111622] text-[#b9a487]'
                  }`}
                >
                  <span className="leading-none text-[11px]">{done ? '✓' : glyph}</span>
                  <span className="leading-none mt-0.5">{nodeWave}</span>
                </div>
                {idx < 9 && (
                  <div
                    className={`h-0.5 w-1.5 shrink-0 ${
                      done ? 'bg-emerald-500/70' : 'bg-[#3d2d1d]'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Awakening Banner (Supreme Weapon / Fusion / Corrupted Mutation) */}
      {awakeningNotice && (
        <div
          className={`border-2 px-4 py-3 animate-phase-in flex flex-wrap items-center justify-between gap-2 ${
            awakeningNotice.kind === 'supreme'
              ? 'border-amber-400 bg-gradient-to-r from-amber-950/85 via-purple-950/60 to-[#120e0b] shadow-[0_0_24px_rgba(251,191,36,0.28)]'
              : awakeningNotice.kind === 'corrupted'
                ? 'border-rose-500 bg-gradient-to-r from-rose-950/85 via-[#1b0f22] to-[#120e0b] shadow-[0_0_20px_rgba(244,63,94,0.25)]'
                : 'border-purple-400 bg-gradient-to-r from-purple-950/80 via-sky-950/45 to-[#120e0b] shadow-[0_0_20px_rgba(168,85,247,0.25)]'
          }`}
        >
          <div className="min-w-0">
            <div
              className={`font-pixel text-[10px] uppercase tracking-widest ${
                awakeningNotice.kind === 'supreme'
                  ? 'text-amber-300'
                  : awakeningNotice.kind === 'corrupted'
                    ? 'text-rose-300'
                    : 'text-purple-300'
              }`}
            >
              {awakeningNotice.subtitle}
            </div>
            <div className="font-display text-lg font-black text-white mt-0.5">
              {awakeningNotice.title}
            </div>
            <div className="text-xs text-slate-200 mt-0.5">{awakeningNotice.effect}</div>
          </div>
          <PixelBadge variant={awakeningNotice.kind === 'corrupted' ? 'crimson' : 'gold'}>
            {awakeningNotice.kind === 'supreme'
              ? '★ Suprema'
              : awakeningNotice.kind === 'corrupted'
                ? '☠ Mutação'
                : '⚡ Fusão'}
          </PixelBadge>
        </div>
      )}

      {/* Active Supreme Weapons / Fusions / Corrupted Mutation Strip */}
      {((heroStats.activeFusions?.length ?? 0) > 0 ||
        (heroStats.dissonantCount ?? 0) > 0 ||
        heroStats.corruptedMutationActive) && (
        <div className="flex flex-wrap items-center gap-2 border-2 border-[#3d2d1d] bg-[#120e0b] px-3 py-2 text-xs">
          <span className="font-pixel text-[10px] uppercase text-amber-400">Raízes Ativas:</span>
          {(heroStats.activeFusions ?? []).map((fusionId) => {
            const recipe = getFusionRecipeById(fusionId);
            if (!recipe) return null;
            return (
              <span
                key={fusionId}
                title={recipe.combatEffect}
                className={`inline-flex items-center gap-1 border px-2 py-0.5 font-bold ${
                  recipe.kind === 'supreme'
                    ? 'border-amber-400 bg-amber-950/55 text-amber-200'
                    : 'border-purple-400/75 bg-purple-950/45 text-purple-200'
                }`}
              >
                {recipe.kind === 'supreme' ? '★' : '⚡'} {recipe.name}
              </span>
            );
          })}
          {heroStats.corruptedMutationActive ? (
            <span
              title={`${CORRUPTED_MUTATIONS[heroStats.heroId].tradeOff} | ${CORRUPTED_MUTATIONS[heroStats.heroId].bonus}`}
              className="inline-flex items-center gap-1 border border-rose-500/80 bg-rose-950/55 px-2 py-0.5 font-bold text-rose-200"
            >
              ☠ {CORRUPTED_MUTATIONS[heroStats.heroId].name} (Mutação Ativa)
            </span>
          ) : (
            (heroStats.dissonantCount ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 border border-rose-500/45 bg-rose-950/25 px-2 py-0.5 text-rose-300 font-mono-num">
                ⚠ Dissonância: {heroStats.dissonantCount}/2 para Mutação
              </span>
            )
          )}
        </div>
      )}

      {/* Synergy Progress Strip with Live Preview Highlight */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {SYNERGIES.map((syn) => {
          const count = categoryCounts[syn.category];
          const active = count >= syn.threshold;
          const isMatchHover = hoveredCard?.category === syn.category;
          const previewCount = count + (isMatchHover ? 1 : 0);
          const willActivate = !active && previewCount >= syn.threshold;

          return (
            <div
              key={syn.category}
              title={syn.description}
              className={`border-2 px-3 py-2 transition-all ${
                willActivate
                  ? 'border-emerald-400 bg-emerald-950/55 shadow-[0_0_14px_rgba(52,211,153,0.28)]'
                  : active
                    ? 'border-[#f59e0b] bg-amber-500/15'
                    : isMatchHover
                      ? 'border-amber-400/70 bg-[#171d2c]'
                      : 'border-[#4a3724] bg-[#1a1410]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span
                  className={
                    willActivate
                      ? 'text-emerald-300'
                      : active
                        ? 'text-amber-300'
                        : 'text-[#e8dcc8]'
                  }
                >
                  {syn.category}
                </span>
                <span
                  className={`font-mono-num ${
                    willActivate
                      ? 'text-emerald-300'
                      : active
                        ? 'text-amber-300'
                        : isMatchHover
                          ? 'text-amber-300'
                          : 'text-[#c7b396]'
                  }`}
                >
                  {Math.min(count, syn.threshold)}/{syn.threshold}
                  {isMatchHover && !active ? ` → ${Math.min(previewCount, syn.threshold)}` : ''}
                </span>
              </div>
              <div className="text-[11px] mt-0.5 truncate text-[#c7b396]">
                {willActivate ? (
                  <span className="font-bold text-emerald-300">ATIVA! {syn.name}</span>
                ) : active ? (
                  <span className="text-amber-300">ATIVA: {syn.name}</span>
                ) : (
                  syn.name
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Hero Stats Summary with Live Hover Diff */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 font-mono-num">
          <div
            className={`border-2 px-3 py-2 transition-colors ${
              atkChanged ? 'border-emerald-400 bg-emerald-950/35' : 'border-[#4a3724] bg-[#1a1410]'
            }`}
          >
            <div className="text-[11px] text-[#c7b396]">Ataque</div>
            <div className="text-sm font-bold text-amber-400">
              {heroStats.atk}
              {atkChanged && previewStats && (
                <span className="text-emerald-300"> → {previewStats.atk}</span>
              )}
            </div>
          </div>

          <div
            className={`border-2 px-3 py-2 transition-colors ${
              hpChanged ? 'border-emerald-400 bg-emerald-950/35' : 'border-[#4a3724] bg-[#1a1410]'
            }`}
          >
            <div className="text-[11px] text-[#c7b396]">Vida</div>
            <div className="text-sm font-bold text-emerald-300">
              {heroStats.hp}/{heroStats.maxHp}
              {hpChanged && previewStats && (
                <span className="text-amber-300">
                  {' '}
                  → {previewStats.hp}/{previewStats.maxHp}
                </span>
              )}
            </div>
          </div>

          <div
            className={`border-2 px-3 py-2 transition-colors ${
              shieldChanged
                ? 'border-emerald-400 bg-emerald-950/35'
                : 'border-[#4a3724] bg-[#1a1410]'
            }`}
          >
            <div className="text-[11px] text-[#c7b396]">Escudo / Onda</div>
            <div className="text-sm font-bold text-sky-300">
              {heroStats.waveShield}
              {shieldChanged && previewStats && (
                <span className="text-emerald-300"> → {previewStats.waveShield}</span>
              )}
            </div>
          </div>

          <div
            className={`border-2 px-3 py-2 transition-colors ${
              critChanged ? 'border-emerald-400 bg-emerald-950/35' : 'border-[#4a3724] bg-[#1a1410]'
            }`}
          >
            <div className="text-[11px] text-[#c7b396]">Crítico</div>
            <div className="text-sm font-bold text-rose-300">
              {Math.round(heroStats.critChance * 100)}% (×{heroStats.critMult})
              {critChanged && previewStats && (
                <span className="block text-xs text-emerald-300">
                  → {Math.round(previewStats.critChance * 100)}% (×{previewStats.critMult})
                </span>
              )}
            </div>
          </div>

          <div
            className={`border-2 px-3 py-2 transition-colors ${
              hitsChanged
                ? 'border-emerald-400 bg-emerald-950/35'
                : 'border-[#4a3724] bg-[#1a1410]'
            }`}
          >
            <div className="text-[11px] text-[#c7b396]">Golpes / Turno</div>
            <div className="text-sm font-bold text-cyan-300">
              {heroStats.hitsPerTurn ?? 1}×
              {hitsChanged && previewStats && (
                <span className="text-emerald-300"> → {previewStats.hitsPerTurn ?? 1}×</span>
              )}
            </div>
          </div>

          <div
            className={`border-2 px-3 py-2 transition-colors ${
              laneChanged
                ? 'border-emerald-400 bg-emerald-950/35'
                : 'border-[#4a3724] bg-[#1a1410]'
            }`}
          >
            <div className="text-[11px] text-[#c7b396]">Passo / Alcance</div>
            <div className="text-sm font-bold text-slate-200">
              {heroStats.moveTiles ?? 1} / {heroStats.attackRangeTiles ?? 1}c
              {laneChanged && previewStats && (
                <span className="block text-xs text-emerald-300">
                  → {previewStats.moveTiles ?? 1} / {previewStats.attackRangeTiles ?? 1}c
                </span>
              )}
            </div>
          </div>
        </div>

        {secondaryDiffs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-2 border-emerald-500/40 bg-emerald-950/25 px-3 py-1.5 text-xs font-mono-num">
            <span className="font-pixel text-[10px] uppercase text-emerald-300">
              Prévia da Oferenda:
            </span>
            {secondaryDiffs.map((d) => (
              <span
                key={d.label}
                className="border border-emerald-500/40 bg-[#120e0b] px-2 py-0.5 text-emerald-200"
              >
                {d.label}: <span className="text-[#c7b396]">{d.before}</span> →{' '}
                <span className="font-bold text-amber-300">{d.after}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Next Wave Preview (Presságio) */}
      <PixelPanel
        variant={nextWavePreview.isBossWave || nextWavePreview.isMiniBossWave ? 'crimson' : 'obsidian'}
        className="p-3.5 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-pixel text-[10px] uppercase tracking-wider text-amber-400">
              Presságio da Onda {nextWavePreview.wave}
            </span>
            <PixelBadge
              variant={
                nextWavePreview.isBossWave
                  ? 'crimson'
                  : nextWavePreview.isMiniBossWave
                    ? 'gold'
                    : 'obsidian'
              }
              className="font-mono-num"
            >
              {nextWavePreview.isBossWave
                ? 'Chefe Final'
                : nextWavePreview.isMiniBossWave
                  ? 'Mini-Chefe'
                  : `${nextWavePreview.totalEnemies} criaturas${
                    nextWavePreview.reinforcementsCount
                      ? ` (+${nextWavePreview.reinforcementsCount} reforço${
                          nextWavePreview.reinforcementsCount > 1 ? 's' : ''
                        })`
                      : ''
                  }`}
            </PixelBadge>
          </div>
          <span className="text-xs text-[#e8dcc8] leading-snug">{nextWavePreview.tacticalTip}</span>
        </div>

        {nextWavePreview.anomaly && (
          <div
            className="flex flex-wrap items-center gap-2 border px-2.5 py-1.5 text-xs bg-[#120e0b]"
            style={{ borderColor: nextWavePreview.anomaly.badgeColor }}
          >
            <span
              className="font-pixel text-[10px] uppercase tracking-wider"
              style={{ color: nextWavePreview.anomaly.badgeColor }}
            >
              ✦ Anomalia: {nextWavePreview.anomaly.name}
            </span>
            <span className="text-[#e8dcc8]">{nextWavePreview.anomaly.description}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {nextWavePreview.entries.map((entry) => (
              <div
                key={`${entry.kind}-${entry.isBoss ? 'boss' : 'mob'}`}
                title={`${entry.name} · ${entry.roleTag}`}
                className={`flex items-center gap-1.5 border px-2 py-1 text-xs ${
                  entry.isBoss
                    ? 'border-rose-500/70 bg-rose-950/35'
                    : 'border-[#4a3724]/70 bg-[#120e0b]'
                }`}
              >
                <div
                  role="img"
                  aria-label={entry.name}
                  className="h-8 w-8 shrink-0"
                  style={getSheetPortraitStyle(
                    entry.isBoss || entry.kind === 'boss'
                      ? getBossSpriteSheet(chapterId, entry.bossVariant)
                      : ENEMY_SPRITE_SHEETS[entry.kind],
                    0,
                    0
                  )}
                />
                <span className="font-mono-num text-xs font-bold text-amber-300 whitespace-nowrap">
                  ×{entry.count}
                </span>
                <span className="hidden sm:inline text-[11px] font-semibold text-slate-200 whitespace-nowrap">
                  {entry.name}
                </span>
              </div>
          ))}
        </div>
      </PixelPanel>

      {/* Cards Grid with Pixel Bevel & Signature Crests */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((card, index) => {
          const isBought = purchasedCardIds.includes(card.id);
          const currentStack = heroStats.acquiredSkills[card.id] ?? 0;
          const cardCost = getCardDynamicCost(card, currentStack);
          const canAfford = ballsBank >= cardCost && !isBought && !altarLimitReached;
          const style = RARITY_STYLES[card.rarity];
          const evo = getCardEvolutionState(currentStack);
          const signatureHeroName =
            card.isSignature && card.heroId ? HEROES[card.heroId].name : null;
          const affinity = getCardAffinity(heroStats.heroId, card);
          const fusionHints = getCardFusionHints(
            heroStats.heroId,
            card.id,
            heroStats.acquiredSkills,
            heroStats.activeFusions ?? []
          );
          const completesSynergyCat = willCompleteSynergy(heroStats.acquiredSkills, card);
          const triggersCorruptedMutation =
            affinity.relation === 'dissonance' &&
            !heroStats.corruptedMutationActive &&
            (heroStats.dissonantCount ?? 0) + 1 >= 2;
          const scaledEvo = {
            ...evo,
            scaleMultiplier: Number((evo.scaleMultiplier * affinity.multiplier).toFixed(2)),
          };
          const desc = card.getDescription
            ? card.getDescription(evo.nextLevel, scaledEvo)
            : card.description;

          const frameClass = completesSynergyCat && !isBought
            ? 'border-amber-400 ring-2 ring-amber-300/70 sanctuary-claim-pulse from-[#2b1f09] via-[#17120c] to-[#0b0e14] shadow-[0_5px_0_#05070b,0_0_24px_rgba(245,158,11,0.34)]'
            : card.isSignature
              ? 'border-purple-400/85 ring-2 ring-amber-400/40 from-[#231036] via-[#121024] to-[#0b0e14] shadow-[0_5px_0_#05070b,0_0_22px_rgba(168,85,247,0.22)]'
              : evo.tier >= 3
                ? 'border-amber-400 ring-2 ring-amber-500/60 from-[#231806] via-[#120e0b] to-[#140e04] shadow-[0_5px_0_#05070b]'
                : evo.tier === 2
                  ? 'border-amber-500/85 ring-1 ring-amber-500/40 from-[#1a1409] via-[#1a1410] to-[#0b0e14] shadow-[0_5px_0_#05070b]'
                  : `${style.border} ${style.bg} shadow-[0_5px_0_#05070b]`;

          const isKeyboardFocused = focusedIndex === index;
          const isLocked = heroStats.lockedCardId === card.id;
          const canBanish = (heroStats.banishesRemaining ?? 0) > 0 && !isBought && !altarLimitReached;

          return (
            <div key={card.id} className="relative flex flex-col">
              {!isBought && (onToggleLockCard || onBanishCard) && (
                <div className="absolute top-2 right-2 z-20 flex items-center gap-1">
                  {onToggleLockCard && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLockCard(card.id);
                      }}
                      title={
                        isLocked
                          ? 'Destravar carta (não será mantida no próximo sorteio)'
                          : 'Travar carta para resistir a reroll e próxima onda'
                      }
                      aria-label={isLocked ? `Destravar ${card.name}` : `Travar ${card.name}`}
                      className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[9.5px] font-bold cursor-pointer transition-colors ${
                        isLocked
                          ? 'border-cyan-300 bg-cyan-950/95 text-cyan-200'
                          : 'border-[#4a3724] bg-[#0b0e14]/90 text-[#c7b396] hover:border-cyan-400 hover:text-cyan-200'
                      }`}
                    >
                      {isLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      {isLocked && <span>Travada</span>}
                    </button>
                  )}
                  {onBanishCard && (
                    <button
                      type="button"
                      disabled={!canBanish}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (canBanish) onBanishCard(card.id);
                      }}
                      title={
                        canBanish
                          ? `Banir ${card.name} desta run e sortear substituta (${heroStats.banishesRemaining ?? 0} selo(s))`
                          : 'Sem Selos de Banimento disponíveis'
                      }
                      aria-label={`Banir ${card.name}`}
                      className="inline-flex items-center border border-[#4a3724] bg-[#0b0e14]/90 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-300 hover:border-rose-400 hover:bg-rose-950/80 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <Ban className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
              <button
                type="button"
                data-card-index={index}
                onClick={() => {
                  setFocusedIndex(index);
                  if (canAfford) onBuyCard(card);
                }}
                onMouseEnter={() => {
                  setFocusedIndex(index);
                  setHoveredCardId(card.id);
                }}
                onMouseLeave={() => setHoveredCardId((cur) => (cur === card.id ? null : cur))}
                onFocus={() => {
                  setFocusedIndex(index);
                  setHoveredCardId(card.id);
                }}
                onBlur={() => setHoveredCardId((cur) => (cur === card.id ? null : cur))}
                disabled={!canAfford}
                className={`group relative flex flex-1 flex-col justify-between border-2 bg-gradient-to-b p-5 pt-7 text-left transition-all duration-150 ${frameClass} ${
                  isLocked && !isBought ? '!border-cyan-400 ring-2 ring-cyan-400/50' : ''
                } ${
                  isKeyboardFocused && !isBought ? 'ring-2 ring-amber-400' : ''
                } ${
                  isBought
                    ? 'opacity-60 cursor-default'
                    : canAfford
                      ? 'hover:-translate-y-1 cursor-pointer active:translate-y-0.5'
                      : 'opacity-65 cursor-not-allowed'
                }`}
              >
              <div>
                {(signatureHeroName || isBought) && (
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                    {signatureHeroName ? (
                      <PixelBadge
                        variant="gold"
                        className="!border-purple-400 !bg-purple-950/90 !text-amber-300 font-pixel text-[9px]"
                      >
                        <Crown className="w-3 h-3 text-amber-400" />
                        EXCLUSIVA • {signatureHeroName}
                      </PixelBadge>
                    ) : (
                      <span />
                    )}
                    {isBought && (
                      <span className="inline-flex shrink-0 items-center gap-1 border-2 border-emerald-400/60 bg-emerald-950/90 px-2 py-0.5 text-[11px] font-black text-emerald-300">
                        <Check className="w-3.5 h-3.5" />
                        Consagrada
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 text-[11px] font-bold ${style.badge}`}>
                      {colorblindMode ? `${RARITY_SYMBOLS[card.rarity]} ` : ''}
                      {style.label}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold border ${CATEGORY_COLORS[card.category]}`}
                    >
                      {card.category}
                    </span>
                  </div>
                  {!isBought && (
                    <span className="text-xs font-mono-num text-[#c7b396]">[{index + 1}]</span>
                  )}
                </div>

                <div className="flex items-center justify-between my-3">
                  <div
                    className={`inline-flex h-14 w-14 items-center justify-center overflow-hidden border-2 bg-[#0d1017] shadow-inner ${
                      card.isSignature
                        ? 'border-amber-400/80'
                        : evo.isEvolved
                          ? 'border-amber-500/70'
                          : 'border-[#4a3724]'
                    }`}
                  >
                    <CardIcon icon={card.icon} />
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block border-2 px-2.5 py-1 text-xs font-black font-mono-num ${
                        evo.isEvolved
                          ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                          : 'bg-[#120e0b] border-[#3d2d1d] text-[#c7b396]'
                      }`}
                    >
                      Nv.{evo.nextLevel} • {evo.tierLabel}
                    </span>
                  </div>
                </div>

                <h3 className="font-display text-lg font-black text-white">{card.name}</h3>
                <p className="mt-1.5 text-sm text-[#e8dcc8] leading-relaxed">{desc}</p>

                {/* Affinity / Dissonance + Synergy 3/3 / Mutation Preview */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {completesSynergyCat && !isBought && (
                    <span className="inline-flex items-center border border-amber-300 bg-amber-500/20 px-2 py-0.5 text-[10px] font-black text-amber-200 animate-pulse">
                      ✦ COMPLETA SINERGIA 3/3 ({completesSynergyCat})!
                    </span>
                  )}
                  {triggersCorruptedMutation && !isBought && (
                    <span className="inline-flex items-center border border-rose-400 bg-rose-500/20 px-2 py-0.5 text-[10px] font-black text-rose-200 animate-pulse">
                      ☠ DESPERTA MUTAÇÃO!
                    </span>
                  )}
                  {affinity.relation === 'affinity' && (
                    <span
                      title={affinity.reason}
                      className="inline-flex items-center border border-emerald-400/70 bg-emerald-950/55 px-2 py-0.5 text-[10px] font-bold text-emerald-300"
                    >
                      {affinity.label}
                    </span>
                  )}
                  {affinity.relation === 'dissonance' && (
                    <span
                      title={affinity.reason}
                      className="inline-flex items-center border border-rose-500/75 bg-rose-950/55 px-2 py-0.5 text-[10px] font-bold text-rose-300"
                    >
                      {affinity.label}
                      {!heroStats.corruptedMutationActive
                        ? ` • Mutação ${Math.min(2, (heroStats.dissonantCount ?? 0) + 1)}/2`
                        : ''}
                    </span>
                  )}
                </div>

                {fusionHints.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {fusionHints.map((hint) => (
                      <div
                        key={hint.recipe.id}
                        className={`border px-2 py-1 text-[10px] leading-snug ${
                          hint.completesNow
                            ? 'border-amber-400 bg-amber-950/60 font-bold text-amber-200 animate-pulse'
                            : 'border-purple-500/40 bg-[#140f22] text-purple-200/90'
                        }`}
                      >
                        {hint.completesNow
                          ? `⚡ DESPERTA: ${hint.recipe.name}!`
                          : `◈ + ${hint.partnerCardName} → ${hint.recipe.name}`}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-[#3d2d1d]/90 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#c7b396]">
                  {isBought
                    ? 'Consagrada'
                    : altarLimitReached
                      ? 'Limite do Altar atingido'
                      : canAfford
                        ? evo.isEvolved
                          ? `Evoluir (${Math.round(evo.scaleMultiplier * 100)}%)`
                          : 'Consagrar carta'
                        : `Faltam ${cardCost - ballsBank} ●`}
                </span>
                <span
                  className={`border-2 px-3 py-1 text-sm font-black font-mono-num ${
                    isBought
                      ? 'border-emerald-500 bg-emerald-950 text-emerald-300'
                      : canAfford
                        ? 'border-amber-200 bg-amber-500 text-slate-950'
                        : 'border-[#4a3724] bg-slate-800 text-[#c7b396]'
                  }`}
                >
                  {isBought ? 'OK' : altarLimitReached ? 'SELADA' : `${cardCost} ●`}
                </span>
              </div>
              </button>
            </div>
          );
        })}
      </div>

      {trailOptions && onSelectTrail && (
        <div className="border-2 border-[#5c4328] bg-[#0b0e14]/95 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-[10px] uppercase tracking-wider text-amber-400">
              Escolha a Trilha da Onda {waveCleared + 1}
            </span>
            <span className="text-[10.5px] text-[#c7b396]">
              Rota segura ou risco por recompensa extra
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {trailOptions.map((trail) => {
              const active = selectedTrail === trail.id;
              return (
                <button
                  key={trail.id}
                  type="button"
                  onClick={() => onSelectTrail(trail.id)}
                  className={`flex flex-col gap-1 border-2 px-3 py-2 text-left transition-all cursor-pointer ${
                    active
                      ? trail.isRisk
                        ? 'border-amber-400 bg-amber-950/35 shadow-[0_0_16px_rgba(245,158,11,0.28)]'
                        : 'border-emerald-400 bg-emerald-950/35 shadow-[0_0_16px_rgba(52,211,153,0.22)]'
                      : 'border-[#3d2d1d] bg-[#111622]/85 hover:border-[#8c6b43]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-black text-white">
                      {trail.name}
                    </span>
                    <span
                      className="border px-1.5 py-0.5 text-[9px] font-mono-num font-bold uppercase"
                      style={{ borderColor: trail.badgeColor, color: trail.badgeColor }}
                    >
                      {active ? '✓ Selecionada' : trail.isRisk ? '⚠ Risco' : 'Segura'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
                    <span className={trail.isRisk ? 'text-rose-300 font-semibold' : 'text-[#c7b396]'}>
                      {trail.riskDesc}
                    </span>
                    <span className="text-emerald-300 font-bold">✦ {trail.rewardDesc}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <PixelButton
          variant="gold"
          size="lg"
          onClick={onNextWave}
          className={altarLimitReached ? 'ring-2 ring-amber-300 animate-pulse' : ''}
        >
          Iniciar Onda {waveCleared + 1}
          <kbd className="border border-slate-950/30 bg-slate-950/15 px-1.5 py-0.5 text-[11px] font-mono-num font-bold text-slate-950">
            Espaço
          </kbd>
          <ArrowRight className="w-5 h-5" />
        </PixelButton>
      </div>
    </div>
  );
}
