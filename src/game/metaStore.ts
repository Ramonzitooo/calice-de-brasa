import { create } from 'zustand';
import {
  loadMetaSave,
  loadSettings,
  saveMetaSave,
  saveSettings,
  type GameSettings,
} from './storage';
import type { MetaSave } from './types';

/**
 * Estado persistente do meta-jogo (progressão + configurações) fora do React.
 * Centraliza a persistência em localStorage: cada ação grava no storage, então
 * os componentes não precisam chamar saveMetaSave/saveSettings manualmente.
 */
interface MetaState {
  save: MetaSave;
  settings: GameSettings;
  updateSave: (updater: (prev: MetaSave) => MetaSave) => void;
  replaceSave: (next: MetaSave) => void;
  updateSettings: (next: GameSettings) => void;
  toggleAutoTurn: () => void;
  toggleMute: () => void;
  toggleSpeed: () => void;
}

function persistSettings(next: GameSettings): GameSettings {
  saveSettings(next);
  return next;
}

export const useMetaStore = create<MetaState>((set, get) => ({
  save: loadMetaSave(),
  settings: loadSettings(),
  updateSave: (updater) => {
    const next = updater(get().save);
    saveMetaSave(next);
    set({ save: next });
  },
  replaceSave: (next) => {
    saveMetaSave(next);
    set({ save: next });
  },
  updateSettings: (next) => set({ settings: persistSettings(next) }),
  toggleAutoTurn: () =>
    set((s) => ({ settings: persistSettings({ ...s.settings, autoTurn: !s.settings.autoTurn }) })),
  toggleMute: () =>
    set((s) => ({ settings: persistSettings({ ...s.settings, muted: !s.settings.muted }) })),
  toggleSpeed: () =>
    set((s) => ({
      settings: persistSettings({
        ...s.settings,
        speedMultiplier: s.settings.speedMultiplier === 1 ? 2 : 1,
      }),
    })),
}));
