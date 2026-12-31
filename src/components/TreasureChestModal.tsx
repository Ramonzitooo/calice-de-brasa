import { useEffect } from 'react';
import { Coins, Sparkles } from 'lucide-react';
import { CHEST_ART_URL } from '../game/data';
import type { RunRelicDef, RunRelicId } from '../game/types';
import { PixelBadge, PixelButton, PixelPanel } from './PixelUI';

interface TreasureChestModalProps {
  waveCleared: number;
  options: RunRelicDef[];
  ownedRelicCount?: number;
  discoveredRelics?: RunRelicId[];
  onSelect: (relicId: RunRelicId | 'fallback' | 'skip_chest') => void;
}

const RARITY_STYLES: Record<
  RunRelicDef['rarity'],
  { border: string; badge: string; label: string; glow: string }
> = {
  rare: {
    border: 'border-sky-500/80 hover:border-sky-300',
    badge: 'bg-sky-950 text-sky-300 border border-sky-500/60',
    label: 'Rara',
    glow: 'shadow-[0_4px_0_#05070b,0_0_16px_rgba(14,165,233,0.18)]',
  },
  epic: {
    border: 'border-purple-400/85 hover:border-purple-300',
    badge: 'bg-purple-950 text-purple-200 border border-purple-400/60',
    label: 'Épica',
    glow: 'shadow-[0_4px_0_#05070b,0_0_18px_rgba(168,85,247,0.22)]',
  },
  legendary: {
    border: 'border-amber-400 hover:border-amber-200',
    badge: 'bg-amber-950 text-amber-300 border border-amber-400/70',
    label: 'Lendária',
    glow: 'shadow-[0_4px_0_#05070b,0_0_22px_rgba(245,158,11,0.28)]',
  },
};

export function TreasureChestModal({
  waveCleared,
  options,
  ownedRelicCount = 0,
  discoveredRelics = [],
  onSelect,
}: TreasureChestModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (options.length === 0) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect('fallback');
        }
        return;
      }
      if (e.key === '1' && options[0]) onSelect(options[0].id);
      else if (e.key === '2' && options[1]) onSelect(options[1].id);
      else if (e.key === '3' && options[2]) onSelect(options[2].id);
      else if (e.key === '4') onSelect('skip_chest');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [options, onSelect]);

  return (
    <div className="mx-auto max-w-4xl space-y-3 animate-phase-in">
      <PixelPanel variant="gold" className="p-4 text-center space-y-2.5">
        <div className="mx-auto flex h-20 w-20 items-center justify-center border-2 border-amber-400/80 bg-[#0b0e14] p-1 shadow-[0_0_24px_rgba(245,158,11,0.3)]">
          <img
            src={CHEST_ART_URL}
            alt="Baú dos Encantados"
            className="h-full w-full object-contain [image-rendering:pixelated]"
          />
        </div>
        <div>
          <div className="font-pixel text-[10px] uppercase tracking-widest text-amber-400">
            Recompensa Ancestral • Onda {waveCleared}
          </div>
          <h2 className="font-display text-2xl font-black text-white mt-0.5">
            Baú dos Encantados
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            {options.length > 0
              ? 'Escolha 1 Relíquia de Expedição (atalhos 1–3) ou recuse por ouro e esferas (atalho 4).'
              : 'Você já consagrou todas as Relíquias! Receba o tesouro do baú.'}
          </p>
          <div className="mt-2 flex justify-center">
            <PixelBadge variant="gold" className="font-mono-num text-[11px]">
              Relíquias na Expedição: {ownedRelicCount}/14
            </PixelBadge>
          </div>
        </div>
      </PixelPanel>

      {options.length > 0 ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {options.map((relic, idx) => {
              const st = RARITY_STYLES[relic.rarity];
              const isNew = !discoveredRelics.includes(relic.id);
              return (
                <button
                  key={relic.id}
                  type="button"
                  onClick={() => onSelect(relic.id)}
                  className={`group flex flex-col justify-between border-2 bg-gradient-to-b from-[#171c2b] to-[#0b0e14] p-4 text-left transition-all duration-150 hover:-translate-y-1 active:translate-y-0.5 cursor-pointer ${st.border} ${st.glow}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 text-[11px] font-bold ${st.badge}`}>
                          {st.label}
                        </span>
                        {isNew && (
                          <span className="border border-amber-300/80 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-200">
                            ✦ NOVA
                          </span>
                        )}
                      </div>
                      <span className="font-mono-num text-xs text-slate-400">[{idx + 1}]</span>
                    </div>

                    <div className="mx-auto flex h-20 w-20 items-center justify-center border-2 border-slate-700 bg-[#0b0e14] p-1 group-hover:border-amber-400/80 transition-colors">
                      <img
                        src={relic.imageUrl}
                        alt={relic.name}
                        className="h-full w-full object-contain [image-rendering:pixelated] transition-transform duration-150 group-hover:scale-105"
                      />
                    </div>

                    <div className="text-center">
                      <h3 className="font-display text-base font-black text-white">{relic.name}</h3>
                      <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-snug">
                        {relic.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-center">
                    <PixelBadge variant="gold" className="text-xs px-3 py-1">
                      Consagrar Relíquia
                    </PixelBadge>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex justify-center">
            <PixelButton variant="obsidian" size="md" onClick={() => onSelect('skip_chest')}>
              <Coins className="w-4 h-4 text-amber-300" />
              Recusar e Receber +35 Ouro e +4 ●
              <kbd className="border border-[#5c4328] bg-[#111622] px-1.5 py-0.5 text-[10px] font-mono-num text-amber-200">
                4
              </kbd>
            </PixelButton>
          </div>
        </div>
      ) : (
        <div className="flex justify-center">
          <PixelButton variant="gold" size="lg" onClick={() => onSelect('fallback')}>
            <Coins className="w-5 h-5" />
            Receber +50 Ouro e +8 Esferas
            <Sparkles className="w-5 h-5" />
          </PixelButton>
        </div>
      )}
    </div>
  );
}
