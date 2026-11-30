import { describe, it, expect, vi } from 'vitest';
import { ENEMY_TEMPLATES, randomEnemyTemplate } from '../data/enemies';

describe('ENEMY_TEMPLATES', () => {
  it('has no duplicate names', () => {
    const names = ENEMY_TEMPLATES.map(t => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('every template has required fields', () => {
    for (const t of ENEMY_TEMPLATES) {
      expect(t.name).toBeTruthy();
      expect(t.hp).toBeGreaterThan(0);
      expect(t.attack).toBeGreaterThanOrEqual(0);
      expect(t.minFloor).toBeGreaterThan(0);
      expect(['melee', 'ranged', 'suicide', 'splitter']).toContain(t.behavior);
    }
  });

  it('has an evolved ranged enemy from floor 15', () => {
    const t = ENEMY_TEMPLATES.find(e => e.name === 'backdoor.bin');
    expect(t).toBeDefined();
    expect(t!.behavior).toBe('ranged');
    expect(t!.minFloor).toBe(15);
    expect(t!.rangedRange).toBe(7);
  });
});

describe('randomEnemyTemplate', () => {
  it('returns only templates with minFloor <= floor', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const t = randomEnemyTemplate(1);
    expect(t.minFloor).toBeLessThanOrEqual(1);
    vi.restoreAllMocks();
  });

  it('can return higher floor enemies at higher floors', () => {
    const floor5 = randomEnemyTemplate(5);
    expect(floor5.minFloor).toBeLessThanOrEqual(5);

    const floor1 = randomEnemyTemplate(1);
    expect(floor1.minFloor).toBeLessThanOrEqual(1);
  });
});

describe('elites e conteúdo dos andares altos', async () => {
  const { Enemy, makeElite } = await import('../entities/Enemy');
  it('elite fica mais forte, marcado no nome e dá XP em dobro', () => {
    const e = new Enemy(ENEMY_TEMPLATES[0], 1, 1);
    const xp = e.xpValue;
    const hp = e.maxHp;
    makeElite(e);
    expect(e.isElite).toBe(true);
    expect(e.name).toContain('[ELITE]');
    expect(e.maxHp).toBeGreaterThan(hp);
    expect(e.hp).toBe(e.maxHp);
    expect(e.xpValue).toBe(xp * 2);
  });

  it('há inimigos novos depois do andar 15', () => {
    expect(ENEMY_TEMPLATES.filter(t => t.minFloor > 15).length).toBeGreaterThanOrEqual(2);
  });
});
