import type { ReactNode } from 'react';
import { useState } from 'react';
import { X } from 'lucide-react';
import { useMetaStore } from '../game/metaStore';
import { exportSaveJson, importSaveJson, type GameSettings } from '../game/storage';
import { PixelButton, PixelPanel } from './PixelUI';

interface Props {
  open: boolean;
  onClose: () => void;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#3d2d1d]/60 py-2">
      <span className="text-[11px] font-bold uppercase tracking-wider text-[#c7b396]">{label}</span>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-2 px-2.5 py-0.5 text-[10px] font-black uppercase transition-colors cursor-pointer ${
        on
          ? 'border-amber-400 bg-amber-500 text-[#1a1004]'
          : 'border-[#5c4328] bg-[#111622] text-[#c7b396]'
      }`}
    >
      {on ? 'On' : 'Off'}
    </button>
  );
}

export function SettingsModal({ open, onClose }: Props) {
  const settings = useMetaStore((s) => s.settings);
  const updateSettings = useMetaStore((s) => s.updateSettings);
  const save = useMetaStore((s) => s.save);
  const replaceSave = useMetaStore((s) => s.replaceSave);
  const [importText, setImportText] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  if (!open) return null;
  const set = (patch: Partial<GameSettings>) => updateSettings({ ...settings, ...patch });

  const copySave = async () => {
    try {
      await navigator.clipboard.writeText(exportSaveJson(save));
      setSaveMsg('Save copiado!');
    } catch {
      setSaveMsg('Falha ao copiar.');
    }
  };
  const downloadSave = () => {
    const blob = new Blob([exportSaveJson(save)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'calice-de-brasa-save.json';
    a.click();
    URL.revokeObjectURL(url);
    setSaveMsg('Save baixado.');
  };
  const doImport = () => {
    const parsed = importSaveJson(importText);
    if (!parsed) {
      setSaveMsg('JSON inválido.');
      return;
    }
    replaceSave(parsed);
    setImportText('');
    setSaveMsg('Save importado!');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
        <PixelPanel variant="gold" className="max-h-[85vh] overflow-y-auto p-4">
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#5c4328] pb-2">
            <h2 className="font-pixel text-xs uppercase tracking-wider text-amber-400">
              Configurações
            </h2>
            <PixelButton variant="obsidian" size="sm" onClick={onClose} title="Fechar">
              <X className="w-3.5 h-3.5" />
            </PixelButton>
          </div>

          <Row label="Áudio mudo">
            <Toggle on={settings.muted} onClick={() => set({ muted: !settings.muted })} />
          </Row>
          <Row label="Música">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => set({ musicVolume: Number(e.target.value) })}
              className="w-28 accent-amber-500"
            />
          </Row>
          <Row label="Efeitos">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => set({ sfxVolume: Number(e.target.value) })}
              className="w-28 accent-amber-500"
            />
          </Row>
          <Row label="Velocidade 2x">
            <Toggle
              on={settings.speedMultiplier === 2}
              onClick={() => set({ speedMultiplier: settings.speedMultiplier === 1 ? 2 : 1 })}
            />
          </Row>
          <Row label="Auto-Turno">
            <Toggle on={settings.autoTurn} onClick={() => set({ autoTurn: !settings.autoTurn })} />
          </Row>
          <Row label="Supremo automático">
            <Toggle
              on={settings.autoUltimate}
              onClick={() => set({ autoUltimate: !settings.autoUltimate })}
            />
          </Row>
          <Row label="Tamanho da UI">
            {([0.9, 1, 1.15] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => set({ uiScale: s })}
                className={`border px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                  settings.uiScale === s
                    ? 'border-amber-400 bg-amber-500 text-[#1a1004]'
                    : 'border-[#5c4328] bg-[#111622] text-[#c7b396]'
                }`}
              >
                {Math.round(s * 100)}%
              </button>
            ))}
          </Row>
          <Row label="Tremor de tela">
            {([0, 0.5, 1] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => set({ shakeIntensity: s })}
                className={`border px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                  settings.shakeIntensity === s
                    ? 'border-amber-400 bg-amber-500 text-[#1a1004]'
                    : 'border-[#5c4328] bg-[#111622] text-[#c7b396]'
                }`}
              >
                {s === 0 ? 'Off' : s === 0.5 ? 'Médio' : 'Full'}
              </button>
            ))}
          </Row>
          <Row label="Modo daltônico">
            <Toggle
              on={settings.colorblindMode}
              onClick={() => set({ colorblindMode: !settings.colorblindMode })}
            />
          </Row>
          <Row label="Reduzir flashes">
            <Toggle
              on={settings.reduceFlashes}
              onClick={() => set({ reduceFlashes: !settings.reduceFlashes })}
            />
          </Row>
          <Row label="Pausar ao sair da aba">
            <Toggle
              on={settings.autoPauseOnBlur}
              onClick={() => set({ autoPauseOnBlur: !settings.autoPauseOnBlur })}
            />
          </Row>
          <Row label="Modo performance">
            <Toggle
              on={settings.performanceMode}
              onClick={() => set({ performanceMode: !settings.performanceMode })}
            />
          </Row>

          <div className="pt-3 space-y-2">
            <div className="font-pixel text-[10px] uppercase tracking-wider text-amber-400">
              Save (backup / transferência)
            </div>
            <div className="flex flex-wrap gap-2">
              <PixelButton variant="obsidian" size="sm" onClick={copySave}>
                Copiar save
              </PixelButton>
              <PixelButton variant="obsidian" size="sm" onClick={downloadSave}>
                Baixar save
              </PixelButton>
            </div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Cole aqui um save exportado para importar…"
              className="w-full h-16 border border-[#5c4328] bg-[#0b0e14] p-2 text-[10px] font-mono-num text-[#e8dcc8] outline-none focus:border-amber-400"
            />
            <div className="flex items-center gap-2">
              <PixelButton variant="gold" size="sm" onClick={doImport} disabled={!importText.trim()}>
                Importar save
              </PixelButton>
              {saveMsg && <span className="text-[10px] text-emerald-300">{saveMsg}</span>}
            </div>
          </div>
        </PixelPanel>
      </div>
    </div>
  );
}
