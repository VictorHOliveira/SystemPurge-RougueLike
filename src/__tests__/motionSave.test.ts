import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadMotionSettings, saveMotionSettings, cameraLerp, resetMotionCache, MOTION_DEFAULTS } from '../utils/motionSave';

function mockStorage(): Storage {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((k: string) => store[k] ?? null),
    setItem: vi.fn((k: string, v: string) => { store[k] = v; }),
    removeItem: vi.fn((k: string) => { delete store[k]; }),
    clear: vi.fn(() => { store = {}; }),
    get length() { return Object.keys(store).length; },
    key: vi.fn(() => null),
  };
}

describe('motionSave', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', mockStorage());
    resetMotionCache();
  });

  it('usa os padrões quando não há nada salvo', () => {
    expect(loadMotionSettings()).toEqual(MOTION_DEFAULTS);
  });

  it('salva, limita o nível a 0–10 e relê', () => {
    saveMotionSettings({ cameraSmoothing: 42, stepBob: false });
    resetMotionCache();
    expect(loadMotionSettings()).toEqual({ cameraSmoothing: 10, stepBob: false });
  });

  it('nível 0 desliga o atraso; níveis maiores deixam a câmera mais lenta', () => {
    expect(cameraLerp(0)).toBe(1);
    expect(cameraLerp(1)).toBeGreaterThan(cameraLerp(7));
    expect(cameraLerp(7)).toBeGreaterThan(cameraLerp(10));
    expect(cameraLerp(10)).toBeGreaterThan(0);
  });
});
