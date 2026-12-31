import { useEffect } from 'react';
import { FOLKLORE_EVENTS } from '../game/data';
import type { FolkloreEventDef } from '../game/types';
import { PixelBadge, PixelPanel } from './PixelUI';

interface EventModalProps {
  waveCleared: number;
  eventDef?: FolkloreEventDef;
  runGold?: number;
  hasUpgradableCard?: boolean;
  onChoose: (choiceId: string) => void;
}

function getChoiceDisabledReason(
  choiceId: string,
  runGold: number,
  hasUpgradableCard: boolean
): string | null {
  if (choiceId === 'forge_relic' && runGold < 40) return `Requer 40 Ouro (${runGold})`;
  if (choiceId === 'peddler_spheres' && runGold < 30) return `Requer 30 Ouro (${runGold})`;
  if (choiceId === 'peddler_talisman' && runGold < 50) return `Requer 50 Ouro (${runGold})`;
  if (choiceId === 'lily_evolve_card' && !hasUpgradableCard) return 'Bônus alternativo (+12% ATK)';
  return null;
}

export function EventModal({
  waveCleared,
  eventDef = FOLKLORE_EVENTS.encruzilhada,
  runGold = 0,
  hasUpgradableCard = true,
  onChoose,
}: EventModalProps) {
  const choices = eventDef.choices;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = e.key === '1' ? 0 : e.key === '2' ? 1 : e.key === '3' ? 2 : -1;
      if (idx < 0 || !choices[idx]) return;
      const reason = getChoiceDisabledReason(choices[idx].id, runGold, hasUpgradableCard);
      const isHardLock =
        (choices[idx].id === 'forge_relic' ||
          choices[idx].id === 'peddler_spheres' ||
          choices[idx].id === 'peddler_talisman') &&
        reason !== null;
      if (!isHardLock) onChoose(choices[idx].id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choices, onChoose, runGold, hasUpgradableCard]);

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-phase-in">
      <PixelPanel variant="obsidian" className="border-amber-500/70 p-6 text-center space-y-4">
        <div className="mx-auto flex h-24 w-24 items-center justify-center border-2 border-amber-500/70 bg-[#0b0e14] p-1 shadow-[0_0_26px_rgba(245,158,11,0.22)]">
          <img
            src={eventDef.artUrl}
            alt={eventDef.title}
            className="h-full w-full object-contain [image-rendering:pixelated]"
          />
        </div>
        <div>
          <div className="font-pixel text-[11px] uppercase tracking-widest text-amber-400">
            {eventDef.subtitle} • Onda {waveCleared}
          </div>
          <h2 className="font-display text-3xl font-black text-white mt-1">{eventDef.title}</h2>
          <p className="mt-1.5 text-sm text-slate-300">
            {eventDef.lore} (Atalhos 1–3 · Ouro na run:{' '}
            <span className="font-mono-num font-bold text-amber-300">{runGold}</span>)
          </p>
        </div>
      </PixelPanel>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {choices.map((choice, idx) => {
          const note = getChoiceDisabledReason(choice.id, runGold, hasUpgradableCard);
          const isHardLock =
            (choice.id === 'forge_relic' ||
              choice.id === 'peddler_spheres' ||
              choice.id === 'peddler_talisman') &&
            note !== null;
          return (
            <button
              key={choice.id}
              type="button"
              disabled={isHardLock}
              onClick={() => onChoose(choice.id)}
              className={`group flex flex-col justify-between border-2 bg-gradient-to-b from-[#141926] to-[#0b0e14] p-5 text-left transition-all duration-150 shadow-[0_5px_0_#05070b] ${
                isHardLock
                  ? 'border-slate-800 opacity-55 cursor-not-allowed'
                  : 'border-slate-700 hover:border-amber-400 hover:-translate-y-1 active:translate-y-0.5 cursor-pointer'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <PixelBadge variant={choice.costDesc ? 'crimson' : 'gold'}>
                    {choice.subtitle}
                  </PixelBadge>
                  <span className="font-mono-num text-xs text-slate-400">[{idx + 1}]</span>
                </div>

                <div className="mx-auto flex h-24 w-24 items-center justify-center border-2 border-slate-800 bg-[#0b0e14] p-1 group-hover:border-amber-400/80 transition-colors">
                  <img
                    src={choice.imageUrl}
                    alt={choice.title}
                    className="h-full w-full object-contain [image-rendering:pixelated] transition-transform duration-150 group-hover:scale-105"
                  />
                </div>

                <div className="text-center space-y-1.5">
                  <h3 className="font-display text-lg font-black text-white">{choice.title}</h3>
                  {choice.costDesc && (
                    <div className="text-xs font-bold text-rose-300">Custo: {choice.costDesc}</div>
                  )}
                  <div className="text-sm font-semibold text-emerald-300 leading-snug">
                    {choice.effectDesc}
                  </div>
                  {note && (
                    <div
                      className={`text-[11px] font-mono-num font-bold ${
                        isHardLock ? 'text-rose-400' : 'text-amber-300'
                      }`}
                    >
                      {note}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-center">
                <span className="text-xs font-black uppercase tracking-wider text-amber-300 group-hover:text-amber-200">
                  {isHardLock ? 'Ouro Insuficiente' : 'Aceitar Destino'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
