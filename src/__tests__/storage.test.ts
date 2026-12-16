import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { storage, resetStorageMigrationForTests } from '../platform/storage';

function mockStorage(initial: Record<string, string> = {}): Storage {
  const store: Record<string, string> = { ...initial };
  return {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => { store[k] = v; },
    removeItem: (k: string) => { delete store[k]; },
    clear: () => { for (const k of Object.keys(store)) delete store[k]; },
    get length() { return Object.keys(store).length; },
    key: () => null,
  };
}

function fakeDesktop() {
  const files: Record<string, string> = {};
  return {
    files,
    bridge: {
      storage: {
        get: (k: string) => files[k] ?? null,
        set: (k: string, v: string) => { files[k] = v; },
        remove: (k: string) => { delete files[k]; },
        dir: '/saves',
      },
      quit() {}, toggleFullscreen() {}, isFullscreen: async () => false, platform: 'test', version: '0',
    },
  };
}

describe('storage', () => {
  beforeEach(() => resetStorageMigrationForTests());
  afterEach(() => vi.unstubAllGlobals());

  it('no navegador usa o localStorage', () => {
    const ls = mockStorage();
    vi.stubGlobal('localStorage', ls);
    vi.stubGlobal('window', {});
    storage.setItem('systempurge_meta', '{"bits":1}');
    expect(ls.getItem('systempurge_meta')).toBe('{"bits":1}');
    expect(storage.getItem('systempurge_meta')).toBe('{"bits":1}');
    storage.removeItem('systempurge_meta');
    expect(storage.getItem('systempurge_meta')).toBeNull();
  });

  it('no desktop grava em arquivo e migra o localStorage antigo uma única vez', () => {
    const ls = mockStorage({ systempurge_meta: '{"bits":99}', systempurge_audio: '{"musicVolume":0.5}' });
    const d = fakeDesktop();
    d.files.systempurge_audio = '{"musicVolume":0.1}'; // arquivo já existente não é sobrescrito
    vi.stubGlobal('localStorage', ls);
    vi.stubGlobal('window', { systemPurgeDesktop: d.bridge });

    expect(storage.getItem('systempurge_meta')).toBe('{"bits":99}');
    expect(d.files.systempurge_audio).toBe('{"musicVolume":0.1}');
    expect(d.files.systempurge_migrated).toBeDefined();

    storage.setItem('systempurge_run', 'x');
    expect(d.files.systempurge_run).toBe('x');
    expect(ls.getItem('systempurge_run')).toBeNull();
  });
});
