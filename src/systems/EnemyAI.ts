import { Enemy, type EnemyAIContext } from '../entities/Enemy';
import { TileType, tileIsTransparent } from '../data/tiles';
import { chebyshev } from '../constants';

/** O mínimo do mapa de que a IA precisa (o GameMap real satisfaz esta interface). */
export interface AIMap {
  width: number;
  height: number;
  tiles: TileType[][];
  visible: boolean[][];
  isWalkable(x: number, y: number): boolean;
}

export interface AIPlayer {
  x: number;
  y: number;
  readonly isAlive: boolean;
}

/** Efeitos das ações inimigas, implementados pelo GameScene (dano, FX, log). */
export interface EnemyTurnHandlers {
  melee(enemy: Enemy): void;
  ranged(enemy: Enemy): void;
  /** Ransomware em contato pela primeira vez: avisa que vai explodir. */
  arm(enemy: Enemy): void;
  /** Ransomware armado em contato: explode. */
  explode(enemy: Enemy): void;
}

/**
 * Turno dos inimigos, sem dependência do Phaser (testável).
 *
 * Regras:
 *  - contato é em 8 direções (mesma regra do jogador);
 *  - cada inimigo, em cada ação, OU ataca OU se move (nunca os dois);
 *  - a ocupação é atualizada a cada movimento, então dois inimigos nunca dividem um tile;
 *  - a perseguição usa um mapa de distâncias (BFS) calculado uma vez por turno.
 */
export class EnemyAI {
  private readonly w: number;
  private readonly h: number;
  private occ: Uint8Array;
  private dist: Int16Array;
  private queue: Int32Array;
  private map!: AIMap;
  private player!: AIPlayer;

  constructor(width: number, height: number) {
    this.w = width;
    this.h = height;
    this.occ = new Uint8Array(width * height);
    this.dist = new Int16Array(width * height);
    this.queue = new Int32Array(width * height);
  }

  private readonly ctx: EnemyAIContext = {
    stepToward: (x, y) => this.bestStep(x, y, true),
    stepAway: (x, y) => this.bestStep(x, y, false),
  };

  readonly isWalkable = (x: number, y: number): boolean => this.map.isWalkable(x, y);

  readonly isOccupied = (x: number, y: number): boolean => {
    if (this.player.isAlive && this.player.x === x && this.player.y === y) return true;
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return false;
    return this.occ[y * this.w + x] === 1;
  };

  runTurn(map: AIMap, player: AIPlayer, enemies: Enemy[], chests: Map<string, boolean>, handlers: EnemyTurnHandlers): void {
    this.map = map;
    this.player = player;
    if (!player.isAlive) return;

    this.occ.fill(0);
    const closedChests: number[] = [];
    for (const [key, opened] of chests) {
      if (opened) continue;
      const i = key.indexOf(',');
      const idx = parseInt(key.substring(i + 1), 10) * this.w + parseInt(key.substring(0, i), 10);
      this.occ[idx] = 1;
      closedChests.push(idx);
    }
    for (const e of enemies) {
      if (e.isAlive) this.occ[e.y * this.w + e.x] = 1;
    }
    this.buildDistanceMap(closedChests);

    // Inimigos criados durante o turno (fragmentos) só agem no próximo.
    const count = enemies.length;
    for (let i = 0; i < count; i++) {
      const enemy = enemies[i];
      if (!enemy.isAlive) continue;
      const actions = enemy.actionsThisTurn();
      for (let a = 0; a < actions; a++) {
        if (!enemy.isAlive) break;
        const before = enemies.length;
        this.act(enemy, handlers);
        if (!player.isAlive) return;
        // Um inimigo que morreu durante a ação (reflexo) pode ter gerado fragmentos.
        for (let j = before; j < enemies.length; j++) {
          if (enemies[j].isAlive) this.occ[enemies[j].y * this.w + enemies[j].x] = 1;
        }
      }
      if (!enemy.isAlive) this.occ[enemy.y * this.w + enemy.x] = 0;
    }
  }

  private act(enemy: Enemy, h: EnemyTurnHandlers): void {
    const { player, map } = this;

    if (enemy.skipNextTurn) {
      enemy.skipNextTurn = false;
      return;
    }

    const dist = chebyshev(player.x, player.y, enemy.x, enemy.y);
    // Vê o jogador se estiver no campo de visão dele; a até 2 tiles "ouve" mesmo sem visão.
    const canSeePlayer = !!map.visible[enemy.y]?.[enemy.x] || dist <= 2;

    if (dist === 1) {
      enemy.alertTurns = Math.max(enemy.alertTurns, 1);
      if (enemy.behavior === 'suicide') {
        if (enemy.armed) h.explode(enemy);
        else {
          enemy.armed = true;
          h.arm(enemy);
        }
        return;
      }
      h.melee(enemy);
      return;
    }

    const isRanged = enemy.behavior === 'ranged';
    const los = isRanged ? this.hasLineOfSight(enemy.x, enemy.y, player.x, player.y) : true;
    const canShoot = isRanged && canSeePlayer && los && dist >= 2 && dist <= enemy.rangedRange;

    if (canShoot && dist >= enemy.fleeDistance) {
      h.ranged(enemy);
      return;
    }

    const prevX = enemy.x;
    const prevY = enemy.y;
    this.occ[prevY * this.w + prevX] = 0;
    this.ctx.hasLineOfSight = los;
    enemy.takeTurn(player.x, player.y, canSeePlayer, this.isWalkable, this.isOccupied, this.ctx);
    this.occ[enemy.y * this.w + enemy.x] = 1;
    const moved = enemy.x !== prevX || enemy.y !== prevY;

    if (!moved && canShoot) {
      // Encurralado e sem conseguir fugir: atira mesmo de perto.
      h.ranged(enemy);
      return;
    }

    if (moved && enemy.behavior === 'suicide' && !enemy.armed
      && chebyshev(player.x, player.y, enemy.x, enemy.y) === 1) {
      enemy.armed = true;
      h.arm(enemy);
    }
  }

  /** Distância (passos em 8 direções) de cada tile até o jogador; -1 = inalcançável. */
  distanceAt(x: number, y: number): number {
    return this.dist[y * this.w + x];
  }

  private buildDistanceMap(blocked: number[]): void {
    const { w, h, dist, queue, map, player } = this;
    dist.fill(-1);
    for (const b of blocked) dist[b] = -2; // baús fechados funcionam como parede
    let head = 0;
    let tail = 0;
    const start = player.y * w + player.x;
    dist[start] = 0;
    queue[tail++] = start;
    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const nd = dist[cur] + 1;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const ni = ny * w + nx;
          if (dist[ni] !== -1 || !map.isWalkable(nx, ny)) continue;
          dist[ni] = nd;
          queue[tail++] = ni;
        }
      }
    }
    for (const b of blocked) dist[b] = -1;
  }

  private bestStep(x: number, y: number, towardPlayer: boolean): [number, number] | null {
    const here = this.dist[y * this.w + x];
    if (here < 0) return null;
    let best: [number, number] | null = null;
    let bestD = here;
    let bestOrtho = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= this.w || ny < 0 || ny >= this.h) continue;
        const d = this.dist[ny * this.w + nx];
        if (d < 0 || this.isOccupied(nx, ny)) continue;
        if (towardPlayer ? d >= here : d <= here) continue;
        const ortho = dx === 0 || dy === 0;
        const improves = best === null || (towardPlayer ? d < bestD : d > bestD);
        // Em empate, prefere passos ortogonais (movimento mais natural).
        if (improves || (d === bestD && ortho && !bestOrtho)) {
          best = [nx, ny];
          bestD = d;
          bestOrtho = ortho;
        }
      }
    }
    return best;
  }

  /** Linha de tiro (Bresenham): todos os tiles entre os dois pontos precisam ser transparentes. */
  hasLineOfSight(x0: number, y0: number, x1: number, y1: number): boolean {
    const tiles = this.map.tiles;
    let x = x0;
    let y = y0;
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (x === x1 && y === y1) return true;
      if (!(x === x0 && y === y0) && !tileIsTransparent(tiles[y][x])) return false;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }
}
