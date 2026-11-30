import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EnemyAI, type AIMap, type EnemyTurnHandlers } from '../systems/EnemyAI';
import { Enemy } from '../entities/Enemy';
import { ENEMY_TEMPLATES, type EnemyTemplate } from '../data/enemies';
import { TileType } from '../data/tiles';

const W = 12;
const H = 12;

/** Sala aberta cercada de paredes; `walls` adiciona paredes internas. */
function makeMap(walls: [number, number][] = [], allVisible = true): AIMap {
  const tiles: TileType[][] = [];
  const visible: boolean[][] = [];
  for (let y = 0; y < H; y++) {
    tiles[y] = [];
    visible[y] = [];
    for (let x = 0; x < W; x++) {
      const border = x === 0 || y === 0 || x === W - 1 || y === H - 1;
      tiles[y][x] = border ? TileType.WALL : TileType.FLOOR;
      visible[y][x] = allVisible;
    }
  }
  for (const [x, y] of walls) tiles[y][x] = TileType.WALL;
  return {
    width: W,
    height: H,
    tiles,
    visible,
    isWalkable: (x, y) => x >= 0 && y >= 0 && x < W && y < H && tiles[y][x] !== TileType.WALL,
  };
}

function player(x: number, y: number) {
  return { x, y, hp: 100, get isAlive() { return this.hp > 0; } };
}

function template(behavior: EnemyTemplate['behavior'], extra: Partial<EnemyTemplate> = {}): EnemyTemplate {
  const base = ENEMY_TEMPLATES.find(t => t.behavior === behavior)!;
  return { ...base, speed: 1, ...extra };
}

function recorder() {
  const log: string[] = [];
  const handlers: EnemyTurnHandlers = {
    melee: (e) => log.push(`melee:${e.id}`),
    ranged: (e) => log.push(`ranged:${e.id}`),
    arm: (e) => log.push(`arm:${e.id}`),
    explode: (e) => { log.push(`explode:${e.id}`); e.hp = 0; },
  };
  return { log, handlers };
}

describe('EnemyAI', () => {
  let ai: EnemyAI;
  beforeEach(() => {
    Enemy.resetId();
    ai = new EnemyAI(W, H);
  });

  it('inimigo na diagonal ataca exatamente uma vez por turno (sem ataque duplo)', () => {
    const map = makeMap();
    const p = player(5, 5);
    const e = new Enemy(template('melee'), 6, 6);
    const { log, handlers } = recorder();
    ai.runTurn(map, p, [e], new Map(), handlers);
    expect(log).toEqual([`melee:${e.id}`]);
    expect([e.x, e.y]).toEqual([6, 6]);
  });

  it('inimigo que acabou de chegar em contato não ataca no mesmo turno', () => {
    const map = makeMap();
    const p = player(5, 5);
    const e = new Enemy(template('melee'), 7, 5);
    const { log, handlers } = recorder();
    ai.runTurn(map, p, [e], new Map(), handlers);
    expect(log).toEqual([]);
    expect([e.x, e.y]).toEqual([6, 5]);
    ai.runTurn(map, p, [e], new Map(), handlers);
    expect(log).toEqual([`melee:${e.id}`]);
  });

  it('dois inimigos nunca terminam no mesmo tile', () => {
    const map = makeMap();
    const p = player(2, 5);
    // Vários inimigos convergindo pelo mesmo corredor imaginário.
    const enemies = [
      new Enemy(template('melee'), 6, 5),
      new Enemy(template('melee'), 7, 5),
      new Enemy(template('melee'), 6, 4),
      new Enemy(template('melee'), 6, 6),
      new Enemy(template('melee'), 7, 4),
    ];
    const { handlers } = recorder();
    for (let t = 0; t < 8; t++) {
      ai.runTurn(map, p, enemies, new Map(), handlers);
      const keys = enemies.map(e => `${e.x},${e.y}`);
      expect(new Set(keys).size).toBe(keys.length);
      expect(keys).not.toContain('2,5');
    }
  });

  it('contorna paredes em vez de travar (mapa de distâncias)', () => {
    // Parede vertical em x=6 com uma única passagem em y=10.
    const walls: [number, number][] = [];
    for (let y = 1; y <= 9; y++) walls.push([6, y]);
    const map = makeMap(walls);
    const p = player(3, 3);
    const e = new Enemy(template('melee'), 9, 3);
    e.alertTurns = 99;
    const { log, handlers } = recorder();
    for (let t = 0; t < 20 && log.length === 0; t++) {
      ai.runTurn(map, p, [e], new Map(), handlers);
    }
    expect(log[0]).toBe(`melee:${e.id}`);
  });

  it('inimigo à distância se aproxima quando está fora de alcance', () => {
    const map = makeMap();
    const p = player(1, 1);
    const e = new Enemy(template('ranged', { rangedRange: 3, fleeDistance: 2 }), 10, 1);
    const { log, handlers } = recorder();
    ai.runTurn(map, p, [e], new Map(), handlers);
    expect(log).toEqual([]);
    expect(e.x).toBe(9);
  });

  it('inimigo à distância não atira através de parede', () => {
    const map = makeMap([[5, 2], [5, 3], [5, 4]]);
    const p = player(3, 3);
    const e = new Enemy(template('ranged', { rangedRange: 5, fleeDistance: 2 }), 7, 3);
    expect(ai.hasLineOfSight).toBeDefined();
    const { log, handlers } = recorder();
    ai.runTurn(map, p, [e], new Map(), handlers);
    expect(log).not.toContain(`ranged:${e.id}`);
  });

  it('inimigo à distância atira quando tem linha de tiro e está no alcance', () => {
    const map = makeMap();
    const p = player(3, 3);
    const e = new Enemy(template('ranged', { rangedRange: 5, fleeDistance: 2 }), 7, 3);
    const { log, handlers } = recorder();
    ai.runTurn(map, p, [e], new Map(), handlers);
    expect(log).toEqual([`ranged:${e.id}`]);
  });

  it('ransomware avisa (arma) e só explode na ação seguinte', () => {
    const map = makeMap();
    const p = player(5, 5);
    const e = new Enemy(template('suicide'), 6, 5);
    const { log, handlers } = recorder();
    ai.runTurn(map, p, [e], new Map(), handlers);
    expect(log).toEqual([`arm:${e.id}`]);
    expect(e.armed).toBe(true);
    ai.runTurn(map, p, [e], new Map(), handlers);
    expect(log).toEqual([`arm:${e.id}`, `explode:${e.id}`]);
  });

  it('inimigo rápido (1.5) age 3 vezes a cada 2 turnos; lento (0.5) 1 vez', () => {
    const fast = new Enemy(template('melee', { speed: 1.5 }), 1, 1);
    const slow = new Enemy(template('melee', { speed: 0.5 }), 1, 1);
    expect(fast.actionsThisTurn() + fast.actionsThisTurn()).toBe(3);
    expect(slow.actionsThisTurn() + slow.actionsThisTurn()).toBe(1);
  });

  it('continua perseguindo por alguns turnos depois de perder o jogador de vista', () => {
    const map = makeMap([], false);
    const p = player(2, 2);
    const e = new Enemy(template('melee'), 8, 8);
    e.alertTurns = 3;
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    const { handlers } = recorder();
    ai.runTurn(map, p, [e], new Map(), handlers);
    vi.restoreAllMocks();
    expect([e.x, e.y]).toEqual([7, 7]);
  });

  it('baú fechado bloqueia o caminho', () => {
    const map = makeMap();
    const p = player(2, 5);
    const e = new Enemy(template('melee'), 4, 5);
    const chests = new Map([['3,5', false], ['3,4', false], ['3,6', false]]);
    const { handlers } = recorder();
    ai.runTurn(map, p, [e], chests, handlers);
    expect(chests.has(`${e.x},${e.y}`)).toBe(false);
  });
});
