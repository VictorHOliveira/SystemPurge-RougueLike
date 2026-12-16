import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  ACHIEVEMENTS, unlockAchievement, isUnlocked, addStat, onAchievementUnlocked,
  syncAchievementsToSteam, resetAchievementsForTests,
} from '../systems/Achievements';
import { resetStorageMigrationForTests } from '../platform/storage';

function mockStorage(): Storage {
  const store: Record<string, string> = {};
  return {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => { store[k] = v; },
    removeItem: (k: string) => { delete store[k]; },
    clear: () => {}, get length() { return 0; }, key: () => null,
  };
}

describe('conquistas', () => {
  beforeEach(() => {
    resetStorageMigrationForTests();
    vi.stubGlobal('localStorage', mockStorage());
    vi.stubGlobal('window', {});
    resetAchievementsForTests();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('IDs são únicos e no formato de API Name da Steam', () => {
    const ids = ACHIEVEMENTS.map(a => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^ACH_[A-Z0-9_]+$/);
  });

  it('desbloqueia uma vez só e avisa os ouvintes', () => {
    const seen: string[] = [];
    const off = onAchievementUnlocked(d => seen.push(d.id));
    expect(unlockAchievement('ACH_FIRST_KILL')).toBe(true);
    expect(unlockAchievement('ACH_FIRST_KILL')).toBe(false);
    expect(isUnlocked('ACH_FIRST_KILL')).toBe(true);
    expect(seen).toEqual(['ACH_FIRST_KILL']);
    off();
  });

  it('ignora IDs desconhecidos', () => {
    expect(unlockAchievement('ACH_NAO_EXISTE')).toBe(false);
  });

  it('contadores persistem e somam', () => {
    expect(addStat('kills')).toBe(1);
    expect(addStat('kills', 4)).toBe(5);
  });

  it('envia à Steam ao desbloquear e reenvia tudo na sincronização', () => {
    const sent: string[] = [];
    vi.stubGlobal('window', {
      systemPurgeDesktop: {
        steam: { available: true, unlockAchievement: (id: string) => sent.push(id), setRichPresence() {} },
        quit() {}, toggleFullscreen() {}, isFullscreen: async () => false, platform: 't', version: '0',
      },
    });
    unlockAchievement('ACH_FLOOR_10');
    syncAchievementsToSteam();
    expect(sent).toEqual(['ACH_FLOOR_10', 'ACH_FLOOR_10']);
  });
});
