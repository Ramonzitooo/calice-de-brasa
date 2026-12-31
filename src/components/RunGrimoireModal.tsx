import { useEffect, useMemo } from 'react';
import { BookOpen, Flame, Shield, Sparkles, Sword, X, Zap } from 'lucide-react';
import {
  ASCENSION_DEFS,
  CORRUPTED_MUTATIONS,
  FUSION_RECIPES,
  HEROES,
  HERO_EVOLUTION_ROOTS,
  ITEM_ART,
  RUN_RELICS,
  SYNERGIES,
  UPGRADE_CARDS,
  getCardAffinity,
  getCategoryCounts,
  getFusionRecipeById,
} from '../game/data';
import { HERO_SPRITE_SHEETS, getSheetPortraitStyle } from '../game/sprites';
import type { AscensionLevel, RunHeroStats } from '../game/types';
import { PixelBadge, PixelButton, PixelPanel } from './PixelUI';

interface RunGrimoireModalProps {
  heroStats: RunHeroStats;
  wave: number;
  chapterName: string;
  ballsBank: number;
  runGoldEarned: number;
  onClose: () => void;
}

export function RunGrimoireModal({
  heroStats,
  wave,
  chapterName,
  ballsBank,
  runGoldEarned,
  onClose,
}: RunGrimoireModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'KeyG') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const heroDef = HEROES[heroStats.heroId];
  const categoryCounts = useMemo(
    () => getCategoryCounts(heroStats.acquiredSkills),
    [heroStats.acquiredSkills]
  );

  const ascLevel: AscensionLevel = heroStats.ascensionLevel ?? 0;
  const ascDef = ASCENSION_DEFS[ascLevel];

  const ownedRelics = useMemo(
    () =>
      heroStats.runRelics
        .map((id) => RUN_RELICS.find((r) => r.id === id))
        .filter((r): r is NonNullable<typeof r> => Boolean(r)),
    [heroStats.runRelics]
  );

  const acquiredCards = useMemo(() => {
    return Object.entries(heroStats.acquiredSkills)
      .filter(([, count]) => count > 0)
      .map(([id, count]) => {
        const card = UPGRADE_CARDS.find((c) => c.id === id);
        if (!card) return null;
        return {
          card,
          count,
          affinity: getCardAffinity(heroStats.heroId, card),
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .sort((a, b) => b.count - a.count || a.card.name.localeCompare(b.card.name));
  }, [heroStats.acquiredSkills, heroStats.heroId]);

  const fusionProgress = useMemo(() => {
    const activeSet = new Set(heroStats.activeFusions ?? []);
    const active: typeof FUSION_RECIPES = [];
    const near: Array<{ recipe: (typeof FUSION_RECIPES)[number]; missingName: string }> = [];

    for (const recipe of FUSION_RECIPES) {
      if (recipe.heroId && recipe.heroId !== heroStats.heroId) continue;
      if (activeSet.has(recipe.id)) {
        active.push(recipe);
        continue;
      }
      const [a, b] = recipe.ingredients;
      const hasA = (heroStats.acquiredSkills[a] ?? 0) > 0;
      const hasB = (heroStats.acquiredSkills[b] ?? 0) > 0;
      if (hasA !== hasB) {
        const missingId = hasA ? b : a;
        const missingCard = UPGRADE_CARDS.find((c) => c.id === missingId);
        near.push({ recipe, missingName: missingCard?.name ?? missingId });
      }
    }
    return { active, near };
  }, [heroStats.activeFusions, heroStats.acquiredSkills, heroStats.heroId]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="run-grimoire-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <PixelPanel variant="gold" fret className="p-4 sm:p-5 space-y-4">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#4a3724] pb-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                role="img"
                aria-label={heroDef.name}
                className="h-14 w-14 shrink-0 border-2 border-[#f59e0b]/75 bg-[#0b0e14]"
                style={getSheetPortraitStyle(HERO_SPRITE_SHEETS[heroStats.heroId], 0, 0)}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                  <h2
                    id="run-grimoire-title"
                    className="font-display text-xl sm:text-2xl font-black text-[#fef3c7] tracking-wide"
                  >
                    Grimório da Expedição
                  </h2>
                  {ascLevel > 0 && (
                    <PixelBadge variant="crimson" className="font-mono-num">
                      Chama {ascDef.roman}
                    </PixelBadge>
                  )}
                </div>
                <p className="text-xs text-[#d7c6ae] mt-0.5 truncate">
                  {heroDef.name} · {chapterName} · Onda {wave} ·{' '}
                  <span className="font-mono-num text-amber-300">{runGoldEarned} Ouro</span> ·{' '}
                  <span className="font-mono-num text-yellow-300">{ballsBank} ●</span>
                </p>
              </div>
            </div>
            <PixelButton variant="obsidian" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
              Fechar [G]
            </PixelButton>
          </div>

          {/* Core Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 font-mono-num">
            <div className="border border-[#4a3724] bg-[#0b0e14] px-2.5 py-1.5">
              <div className="text-[10px] text-[#b9a487] flex items-center gap-1">
                <Shield className="w-3 h-3 text-emerald-400" /> HP / Escudo
              </div>
              <div className="text-sm font-black text-emerald-300">
                {heroStats.hp}/{heroStats.maxHp}
                <span className="text-sky-300"> +{heroStats.shield}</span>
              </div>
            </div>
            <div className="border border-[#4a3724] bg-[#0b0e14] px-2.5 py-1.5">
              <div className="text-[10px] text-[#b9a487] flex items-center gap-1">
                <Sword className="w-3 h-3 text-amber-400" /> ATK Base
              </div>
              <div className="text-sm font-black text-amber-300">{heroStats.atk}</div>
            </div>
            <div className="border border-[#4a3724] bg-[#0b0e14] px-2.5 py-1.5">
              <div className="text-[10px] text-[#b9a487] flex items-center gap-1">
                <Flame className="w-3 h-3 text-rose-400" /> Crítico
              </div>
              <div className="text-sm font-black text-rose-300">
                {Math.round(heroStats.critChance * 100)}% (×{heroStats.critMult.toFixed(2)})
              </div>
            </div>
            <div className="border border-[#4a3724] bg-[#0b0e14] px-2.5 py-1.5">
              <div className="text-[10px] text-[#b9a487]">ARM / Roubo</div>
              <div className="text-sm font-black text-slate-200">
                {heroStats.armor} · {Math.round(heroStats.lifesteal * 100)}%
              </div>
            </div>
            <div className="border border-[#4a3724] bg-[#0b0e14] px-2.5 py-1.5">
              <div className="text-[10px] text-[#b9a487]">Passo / Alcance</div>
              <div className="text-sm font-black text-cyan-300">
                {heroStats.moveTiles} / {heroStats.attackRangeTiles}c
              </div>
            </div>
            <div className="border border-[#4a3724] bg-[#0b0e14] px-2.5 py-1.5">
              <div className="text-[10px] text-[#b9a487] flex items-center gap-1">
                <Zap className="w-3 h-3 text-yellow-300" /> Golpes / Turno
              </div>
              <div className="text-sm font-black text-yellow-300">
                {heroStats.hitsPerTurn}× · {heroStats.multiStrike}p
              </div>
            </div>
          </div>

          {/* Juramento de Raiz & Cartas Banidas */}
          {(heroStats.focusedRootId || (heroStats.bannedCardIds?.length ?? 0) > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#4a3724] bg-[#0b0e14] px-3 py-2 text-xs">
              {(() => {
                const root = (HERO_EVOLUTION_ROOTS[heroStats.heroId] ?? []).find(
                  (r) => r.id === heroStats.focusedRootId
                );
                if (!root) return <span />;
                const ownedKeys = root.keyCards.filter(
                  (id) => (heroStats.acquiredSkills[id] ?? 0) > 0
                ).length;
                return (
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-pixel text-[9px] uppercase text-amber-400">
                      Juramento de Raiz:
                    </span>
                    <span className="font-bold text-[#fef3c7] truncate">{root.name}</span>
                    <span
                      className={`font-mono-num px-1.5 py-0.5 text-[10px] font-black border ${
                        ownedKeys >= root.keyCards.length
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-emerald-500/60 bg-emerald-950/40 text-emerald-300'
                      }`}
                    >
                      {ownedKeys}/{root.keyCards.length}
                      {ownedKeys >= root.keyCards.length ? ' ★' : ''}
                    </span>
                  </div>
                );
              })()}
              {(heroStats.bannedCardIds?.length ?? 0) > 0 && (
                <div className="font-mono-num text-[11px] text-rose-300">
                  Banidas: {heroStats.bannedCardIds?.length ?? 0} · Selos:{' '}
                  {heroStats.banishesRemaining ?? 0}
                </div>
              )}
            </div>
          )}

          {/* 5 Synergies Progress */}
          <div className="space-y-2">
            <h3 className="font-pixel text-[10px] uppercase tracking-wider text-amber-400">
              Sinergias Ancestrais (3/3)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {SYNERGIES.map((syn) => {
                const count = categoryCounts[syn.category];
                const active = count >= syn.threshold;
                const pct = Math.min(100, Math.round((count / syn.threshold) * 100));
                return (
                  <div
                    key={syn.category}
                    title={syn.description}
                    className={`border-2 p-2.5 space-y-1.5 ${
                      active
                        ? 'border-[#f59e0b] bg-amber-500/15'
                        : 'border-[#3d2d1d] bg-[#0b0e14]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span className={active ? 'text-amber-300' : 'text-[#e8dcc8]'}>
                        {syn.category}
                      </span>
                      <span className="font-mono-num text-[11px] text-amber-200">
                        {count}/{syn.threshold}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#1a1410] border border-[#4a3724] overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          active ? 'bg-amber-400' : 'bg-amber-700'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-[10px] leading-snug text-[#c7b396]">
                      {active ? `✦ ${syn.name}` : syn.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Fusions & Corrupted Mutation */}
          {(fusionProgress.active.length > 0 ||
            fusionProgress.near.length > 0 ||
            heroStats.corruptedMutationActive) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border-2 border-[#4a3724] bg-[#0b0e14] p-3 space-y-2">
                <div className="flex items-center gap-1.5 font-pixel text-[10px] uppercase tracking-wider text-amber-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  Fusões Ativas ({fusionProgress.active.length})
                </div>
                {fusionProgress.active.length === 0 && !heroStats.corruptedMutationActive ? (
                  <p className="text-xs text-[#a99375]">Nenhuma fusão despertada ainda.</p>
                ) : (
                  <div className="space-y-1.5">
                    {fusionProgress.active.map((r) => (
                      <div
                        key={r.id}
                        className="border px-2.5 py-1.5 text-xs bg-[#111622]"
                        style={{ borderColor: r.accentColor }}
                      >
                        <div className="font-bold text-[#fef3c7]">
                          {r.kind === 'supreme' ? '★ ' : '⚡ '}
                          {r.name}
                        </div>
                        <div className="text-[11px] text-[#c7b396]">{r.combatEffect}</div>
                      </div>
                    ))}
                    {heroStats.corruptedMutationActive && (
                      <div className="border border-rose-500/80 bg-rose-950/35 px-2.5 py-1.5 text-xs">
                        <div className="font-bold text-rose-200">
                          ☠ {CORRUPTED_MUTATIONS[heroStats.heroId].name} (Corrompida)
                        </div>
                        <div className="text-[11px] text-rose-300">
                          {CORRUPTED_MUTATIONS[heroStats.heroId].bonus}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="border-2 border-[#4a3724] bg-[#0b0e14] p-3 space-y-2">
                <div className="font-pixel text-[10px] uppercase tracking-wider text-emerald-300">
                  Próximas Combinações ({fusionProgress.near.length})
                </div>
                {fusionProgress.near.length === 0 ? (
                  <p className="text-xs text-[#a99375]">
                    Adquira cartas complementares no Altar para abrir receitas supremas.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {fusionProgress.near.map(({ recipe, missingName }) => {
                      const def = getFusionRecipeById(recipe.id) ?? recipe;
                      return (
                        <div
                          key={def.id}
                          className="border border-emerald-500/40 bg-emerald-950/20 px-2.5 py-1.5 text-xs"
                        >
                          <div className="font-bold text-emerald-200">
                            {def.kind === 'supreme' ? '★ ' : '⚡ '}
                            {def.name}
                          </div>
                          <div className="text-[11px] text-[#d7c6ae]">
                            Falta: <span className="font-bold text-amber-300">{missingName}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Relics & Acquired Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="border-2 border-[#4a3724] bg-[#0b0e14] p-3 space-y-2">
              <div className="font-pixel text-[10px] uppercase tracking-wider text-amber-400">
                Relíquias Consagradas ({ownedRelics.length}/{RUN_RELICS.length})
              </div>
              {ownedRelics.length === 0 ? (
                <p className="text-xs text-[#a99375]">
                  Vença ondas de Baú (Onda 5, Trilha do Santuário ou Chefes) para consagrar relíquias.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {ownedRelics.map((relic) => (
                    <div
                      key={relic.id}
                      className="flex items-start gap-2.5 border border-[#3d2d1d] bg-[#111622] p-2"
                    >
                      <img
                        src={relic.imageUrl}
                        alt={relic.name}
                        className="h-8 w-8 shrink-0 object-contain [image-rendering:pixelated]"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#fef3c7]">{relic.name}</div>
                        <div className="text-[11px] text-[#c7b396] leading-snug">
                          {relic.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-2 border-[#4a3724] bg-[#0b0e14] p-3 space-y-2">
              <div className="font-pixel text-[10px] uppercase tracking-wider text-amber-400">
                Cartas Adquiridas ({acquiredCards.reduce((sum, e) => sum + e.count, 0)})
              </div>
              {acquiredCards.length === 0 ? (
                <p className="text-xs text-[#a99375]">
                  Nenhuma carta comprada no Altar nesta expedição ainda.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {acquiredCards.map(({ card, count, affinity }) => {
                    const tierLabel = count >= 3 ? 'Ancestral' : count === 2 ? 'Desperta' : 'Base';
                    return (
                      <div
                        key={card.id}
                        className={`flex items-center gap-2.5 border px-2 py-1.5 ${
                          count >= 3
                            ? 'border-amber-400/80 bg-amber-950/25'
                            : count === 2
                              ? 'border-emerald-500/60 bg-emerald-950/15'
                              : 'border-[#3d2d1d] bg-[#111622]'
                        }`}
                      >
                        <img
                          src={ITEM_ART[card.icon] ?? ITEM_ART.sparkles}
                          alt=""
                          aria-hidden="true"
                          className="h-8 w-8 shrink-0 border border-[#4a3724] bg-[#0d1017] object-cover [image-rendering:pixelated]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#fef3c7] truncate">
                              {card.name}
                            </span>
                            <span className="font-mono-num text-[10px] font-black text-amber-300 shrink-0">
                              ×{count} · {tierLabel}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="text-[#b9a487]">{card.category}</span>
                            {affinity.relation !== 'neutral' && (
                              <span
                                className={
                                  affinity.relation === 'affinity'
                                    ? 'text-emerald-300 font-semibold'
                                    : 'text-rose-300 font-semibold'
                                }
                              >
                                {affinity.label}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </PixelPanel>
      </div>
    </div>
  );
}
