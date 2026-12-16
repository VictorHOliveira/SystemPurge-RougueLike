import { Entity } from './Entity';
import { EnemyTemplate, type EnemyBehavior } from '../data/enemies';
import { ENEMY_ALERT_MEMORY } from '../constants';
import { tr } from '../i18n';

let nextId = 1;

type Walkable = (x: number, y: number) => boolean;
type Occupied = (x: number, y: number) => boolean;

/**
 * Informações opcionais que o GameScene calcula uma vez por turno e repassa à IA.
 * Sem contexto (ex.: testes unitários) a IA usa o movimento guloso antigo.
 */
export interface EnemyAIContext {
  /** Próximo passo rumo ao jogador pelo mapa de distâncias (null = sem caminho livre). */
  stepToward?: (x: number, y: number) => [number, number] | null;
  /** Próximo passo para longe do jogador pelo mapa de distâncias. */
  stepAway?: (x: number, y: number) => [number, number] | null;
  /** Linha de tiro livre até o jogador (usado por inimigos à distância). */
  hasLineOfSight?: boolean;
}

export class Enemy extends Entity {
  readonly isEnemy = true as const;
  static resetId() { nextId = 1; }

  xpValue: number;
  behavior: EnemyBehavior;
  isElite: boolean = false;
  splitOnDeath?: string;
  skipNextTurn: boolean = false;
  rangedRange: number;
  fleeDistance: number;
  /** Ações por turno (1 = normal, 1.5 = age 3 vezes a cada 2 turnos, 0.5 = turno sim, turno não). */
  speed: number;
  energy: number = 0;
  /** Turnos restantes de perseguição depois de perder o jogador de vista. */
  alertTurns: number = 0;
  /** Ransomware: carregou a explosão no turno anterior e explode no próximo contato. */
  armed: boolean = false;
  /** Tint opcional do template (variações que reaproveitam sprites). */
  tint?: number;

  constructor(template: EnemyTemplate, x: number, y: number) {
    super(
      `enemy_${nextId++}`,
      template.name,
      x,
      y,
      template.hp,
      template.attack,
      template.defense,
      template.textureKey,
    );
    this.xpValue = Math.max(1, template.hp + template.attack);
    this.behavior = template.behavior;
    this.splitOnDeath = template.splitOnDeath;
    this.rangedRange = template.rangedRange ?? 5;
    this.fleeDistance = template.fleeDistance ?? 3;
    this.speed = template.speed ?? 1;
    this.tint = template.tint;
  }

  /** Quantas ações o inimigo faz neste turno, segundo a velocidade dele. */
  actionsThisTurn(): number {
    this.energy += this.speed;
    let n = 0;
    while (this.energy >= 1) {
      this.energy -= 1;
      n++;
    }
    return n;
  }

  takeTurn(
    playerX: number,
    playerY: number,
    canSeePlayer: boolean,
    isWalkable: Walkable,
    isOccupied: Occupied,
    ctx: EnemyAIContext = {},
  ): void {
    if (this.skipNextTurn) {
      this.skipNextTurn = false;
      return;
    }
    this.targetX = playerX;
    this.targetY = playerY;

    const tracking = canSeePlayer || this.alertTurns > 0;
    if (canSeePlayer) this.alertTurns = ENEMY_ALERT_MEMORY;
    else if (this.alertTurns > 0) this.alertTurns--;

    if (!tracking) {
      this.wander(isWalkable, isOccupied);
      return;
    }

    if (this.behavior === 'ranged') {
      this.rangedTurn(playerX, playerY, canSeePlayer, isWalkable, isOccupied, ctx);
      return;
    }
    this.approach(isWalkable, isOccupied, ctx);
  }

  private rangedTurn(
    playerX: number,
    playerY: number,
    canSeePlayer: boolean,
    isWalkable: Walkable,
    isOccupied: Occupied,
    ctx: EnemyAIContext,
  ): void {
    const dx = playerX - this.x;
    const dy = playerY - this.y;
    const dist = Math.max(Math.abs(dx), Math.abs(dy));

    if (dist < this.fleeDistance) {
      this.flee(dx, dy, isWalkable, isOccupied, ctx);
      return;
    }

    // Fora de alcance, sem visão ou sem linha de tiro: aproxima-se até poder atirar.
    if (dist > this.rangedRange || !canSeePlayer || ctx.hasLineOfSight === false) {
      this.approach(isWalkable, isOccupied, ctx);
    }
    // Caso contrário fica parado: o GameScene resolve o disparo.
  }

  private flee(dx: number, dy: number, isWalkable: Walkable, isOccupied: Occupied, ctx: EnemyAIContext): void {
    const moveDx = Math.sign(dx) * -1;
    const moveDy = Math.sign(dy) * -1;
    const candidates: [number, number][] = [[moveDx, moveDy]];
    if (moveDx !== 0) candidates.push([moveDx, 0]);
    if (moveDy !== 0) candidates.push([0, moveDy]);
    for (const [mx, my] of candidates) {
      const nx = this.x + mx;
      const ny = this.y + my;
      if (isWalkable(nx, ny) && !isOccupied(nx, ny)) {
        this.x = nx;
        this.y = ny;
        return;
      }
    }
    // Encurralado na direção oposta: tenta qualquer passo que aumente a distância real.
    const step = ctx.stepAway?.(this.x, this.y);
    if (step && isWalkable(step[0], step[1]) && !isOccupied(step[0], step[1])) {
      this.x = step[0];
      this.y = step[1];
    }
  }

  private approach(isWalkable: Walkable, isOccupied: Occupied, ctx: EnemyAIContext): void {
    if (ctx.stepToward) {
      const step = ctx.stepToward(this.x, this.y);
      if (step && isWalkable(step[0], step[1]) && !isOccupied(step[0], step[1])) {
        this.x = step[0];
        this.y = step[1];
        return;
      }
    }
    this.moveToward(isWalkable, isOccupied);
  }

  private moveToward(isWalkable: Walkable, isOccupied: Occupied): void {
    const tx = this.targetX;
    const ty = this.targetY;
    const dx = Math.sign(tx - this.x);
    const dy = Math.sign(ty - this.y);

    const moves: [number, number][] = [];
    if (dx !== 0 && dy !== 0) moves.push([dx, dy]);
    if (dx !== 0) moves.push([dx, 0]);
    if (dy !== 0) moves.push([0, dy]);

    for (const [mx, my] of moves) {
      const nx = this.x + mx;
      const ny = this.y + my;
      if (isWalkable(nx, ny) && !isOccupied(nx, ny)) {
        this.x = nx;
        this.y = ny;
        return;
      }
    }
  }

  private targetX = 0;
  private targetY = 0;

  setTarget(x: number, y: number) {
    this.targetX = x;
    this.targetY = y;
  }

  private wander(isWalkable: Walkable, isOccupied: Occupied): void {
    const dirs: [number, number][] = [
      [0, -1], [0, 1], [-1, 0], [1, 0],
    ];
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }
    for (const [dx, dy] of dirs) {
      const nx = this.x + dx;
      const ny = this.y + dy;
      if (isWalkable(nx, ny) && !isOccupied(nx, ny)) {
        this.x = nx;
        this.y = ny;
        return;
      }
    }
  }
}

/** Promove um inimigo comum a elite: mais forte, destacado na tela e com XP em dobro. */
export function makeElite(e: Enemy): void {
  e.isElite = true;
  e.name = tr`${e.name} [ELITE]`;
  e.maxHp = Math.ceil(e.maxHp * 1.5);
  e.hp = e.maxHp;
  e.attack = Math.ceil(e.attack * 1.3);
  e.defense = Math.ceil(e.defense * 1.2);
  e.xpValue = Math.ceil(e.xpValue * 2);
}
