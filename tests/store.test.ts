import { describe, expect, it, vi } from 'vitest';

// localStorage em memória para o ambiente node do vitest.
const mem = new Map<string, string>();
vi.stubGlobal('window', {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
  },
});

const { useMetaStore } = await import('../src/game/metaStore');

describe('store zustand (meta-save + settings)', () => {
  it('updateSave persiste no localStorage', () => {
    const before = mem.size;
    useMetaStore.getState().updateSave((s) => ({ ...s, gold: (s.gold ?? 0) + 5 }));
    expect(mem.size).toBeGreaterThan(before);
    expect(useMetaStore.getState().save.gold).toBeGreaterThanOrEqual(5);
  });

  it('toggleMute alterna e persiste o mute', () => {
    const initial = useMetaStore.getState().settings.muted;
    useMetaStore.getState().toggleMute();
    expect(useMetaStore.getState().settings.muted).toBe(!initial);
    useMetaStore.getState().toggleMute();
    expect(useMetaStore.getState().settings.muted).toBe(initial);
  });

  it('toggleSpeed alterna 1x/2x', () => {
    const initial = useMetaStore.getState().settings.speedMultiplier;
    useMetaStore.getState().toggleSpeed();
    expect(useMetaStore.getState().settings.speedMultiplier).toBe(initial === 1 ? 2 : 1);
  });
});
