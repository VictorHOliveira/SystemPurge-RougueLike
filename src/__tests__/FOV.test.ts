import { describe, it, expect } from 'vitest';
import { FOVSystem } from '../systems/FOV';
import { GameMap } from '../world/GameMap';
import { TileType } from '../data/tiles';
import { MAP_W, MAP_H } from '../constants';

function openMap(): GameMap {
  const m = new GameMap(MAP_W, MAP_H);
  for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 1; x++) m.setTile(x, y, TileType.FLOOR);
  return m;
}

describe('FOVSystem', () => {
  it('avisa o listener quando a visão muda num compute sem callback (ex.: altar/melhoria de visão)', () => {
    const map = openMap();
    const fov = new FOVSystem(3);
    const changed: string[] = [];
    fov.setListener((x, y) => changed.push(`${x},${y}`));
    fov.compute(map, 20, 20);
    const first = changed.length;
    expect(first).toBeGreaterThan(0);

    fov.setRadius(6);
    fov.compute(map, 20, 20);
    expect(changed.length).toBeGreaterThan(first);
    // Todo tile visível agora foi notificado em algum momento (nenhum ficou sem redesenhar).
    const notified = new Set(changed);
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
      if (map.visible[y][x]) expect(notified.has(`${x},${y}`)).toBe(true);
    }
  });

  it('o callback explícito tem prioridade sobre o listener', () => {
    const map = openMap();
    const fov = new FOVSystem(3);
    let viaListener = 0;
    let viaCallback = 0;
    fov.setListener(() => viaListener++);
    fov.compute(map, 10, 10, () => viaCallback++);
    expect(viaCallback).toBeGreaterThan(0);
    expect(viaListener).toBe(0);
  });
});
