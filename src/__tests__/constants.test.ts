import { describe, it, expect } from 'vitest';
import { isAdjacent, MAP_W, MAP_H, TILE, TRAP_DMG_MIN, TRAP_DMG_MAX } from '../constants';

describe('isAdjacent', () => {
  it('returns true for orthogonal neighbors', () => {
    expect(isAdjacent(0, 0, 0, 1)).toBe(true);
    expect(isAdjacent(0, 0, 1, 0)).toBe(true);
    expect(isAdjacent(5, 3, 5, 4)).toBe(true);
    expect(isAdjacent(5, 3, 4, 3)).toBe(true);
  });

  it('returns false for diagonal', () => {
    expect(isAdjacent(0, 0, 1, 1)).toBe(false);
  });

  it('returns false for same tile', () => {
    expect(isAdjacent(0, 0, 0, 0)).toBe(false);
  });

  it('returns false for distance > 1', () => {
    expect(isAdjacent(0, 0, 0, 2)).toBe(false);
  });
});

describe('map dimensions', () => {
  it('has positive size', () => {
    expect(MAP_W).toBeGreaterThan(0);
    expect(MAP_H).toBeGreaterThan(0);
  });

  it('has reasonable tile size', () => {
    expect(TILE).toBe(32);
  });
});

describe('trap damage', () => {
  it('has min <= max', () => {
    expect(TRAP_DMG_MIN).toBeLessThanOrEqual(TRAP_DMG_MAX);
  });
});

describe('adjacência em 8 direções', async () => {
  const { isAdjacent8, chebyshev } = await import('../constants');
  it('diagonal conta como adjacente', () => {
    expect(isAdjacent8(0, 0, 1, 1)).toBe(true);
    expect(isAdjacent8(0, 0, 0, 1)).toBe(true);
    expect(isAdjacent8(0, 0, 0, 0)).toBe(false);
    expect(isAdjacent8(0, 0, 2, 1)).toBe(false);
    expect(chebyshev(0, 0, 3, -2)).toBe(3);
  });
});

describe('facingFromDelta', async () => {
  const { facingFromDelta } = await import('../constants');
  it('mapeia a direção do movimento para o lado que o personagem olha', () => {
    expect(facingFromDelta(1, 0)).toBe('right');
    expect(facingFromDelta(-1, 0)).toBe('left');
    expect(facingFromDelta(0, -1)).toBe('up');
    expect(facingFromDelta(0, 1)).toBe('down');
    expect(facingFromDelta(1, -1)).toBe('right');
    expect(facingFromDelta(0, 0)).toBeNull();
  });
});

describe('projectileFrame', async () => {
  const { projectileFrame } = await import('../constants');
  it('usa um sprite por direção cardeal, sem girar', () => {
    expect(projectileFrame('p', 1, 0)).toEqual({ key: 'p', angle: 0 });
    expect(projectileFrame('p', -1, 0)).toEqual({ key: 'p_left', angle: 0 });
    expect(projectileFrame('p', 0, -1)).toEqual({ key: 'p_up', angle: 0 });
    expect(projectileFrame('p', 0, 1)).toEqual({ key: 'p_down', angle: 0 });
  });
  it('nas diagonais gira o sprite horizontal mais próximo', () => {
    expect(projectileFrame('p', 1, 1)).toEqual({ key: 'p', angle: 45 });
    expect(projectileFrame('p', 1, -1)).toEqual({ key: 'p', angle: -45 });
    expect(projectileFrame('p', -1, 1)).toEqual({ key: 'p_left', angle: -45 });
    expect(projectileFrame('p', -1, -1)).toEqual({ key: 'p_left', angle: 45 });
  });
});
