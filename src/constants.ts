export const MAP_W = 60;
export const MAP_H = 40;
export const TILE = 32;
export const MOVE_COOLDOWN_BASE = 120;
export const TWEEN_DURATION_BASE = 60;
/** Duração (ms) do deslize de um inimigo de um tile para o outro. */
export const ENEMY_SLIDE_MS = 110;

export type Facing = 'down' | 'up' | 'left' | 'right';

/**
 * Sprite e ângulo de um projétil que viaja em (dx, dy).
 * Cardeais usam um sprite próprio (`<base>_up`, `_down`, `_left`; direita é o base).
 * Diagonais e ângulos livres giram o sprite horizontal mais próximo.
 */
export function projectileFrame(base: string, dx: number, dy: number): { key: string; angle: number } {
  if (dx === 0 && dy < 0) return { key: `${base}_up`, angle: 0 };
  if (dx === 0 && dy > 0) return { key: `${base}_down`, angle: 0 };
  if (dy === 0 && dx < 0) return { key: `${base}_left`, angle: 0 };
  if (dy === 0) return { key: base, angle: 0 };
  // Ângulo do movimento em graus (y para baixo, horário positivo).
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (dx > 0) return { key: base, angle: deg };
  // Indo para a esquerda: parte do sprite que aponta para a esquerda (180°).
  return { key: `${base}_left`, angle: deg > 0 ? deg - 180 : deg + 180 };
}

/** Para onde o personagem olha ao andar/atacar/atirar em (dx, dy). Na diagonal vale o lado. */
export function facingFromDelta(dx: number, dy: number): Facing | null {
  if (dx < 0) return 'left';
  if (dx > 0) return 'right';
  if (dy < 0) return 'up';
  if (dy > 0) return 'down';
  return null;
}
export const SHOOT_COOLDOWN_BASE = 180;
export const PROJECTILE_RANGE_BASE = 8;

export const TRAP_DMG_MIN = 2;
export const TRAP_DMG_MAX = 5;
export const TRAP_DAMAGE_CAP_PERCENT = 0.2;
export const TRAP_RESISTANCE_PER_LEVEL = 0.15;
export const BLEED_DAMAGE = 1;
export const BLEED_TICKS = 3;
export const LAMINA_BLEED_DMG = 1;
export const LAMINA_BLEED_TICKS = 3;
export const DOT_RANGE = 3;
export const AOE_DAMAGE = 8;
export const OVERCLOCK_ATK_BONUS = 5;
export const OVERCLOCK_DURATION = 5;
export const DEFRAG_DEF_BONUS = 5;
export const DEFRAG_DURATION = 5;
export const NETWORK_PULSE_DMG = 6;
export const HEALTH_PATCH_HEAL_PERCENT = 0.25;
export const BOSS_HEAL_PERCENT = 0.25;
export const REFLECT_DAMAGE = 2;
export const ENCRYPTION_REDUCTION = 3;

export function isAdjacent(ax: number, ay: number, bx: number, by: number): boolean {
  return Math.abs(ax - bx) + Math.abs(ay - by) === 1;
}

/** Distância de Chebyshev (movimento em 8 direções). */
export function chebyshev(ax: number, ay: number, bx: number, by: number): number {
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

/**
 * Adjacência em 8 direções. É a regra de contato do jogo: o jogador anda e ataca
 * na diagonal, então inimigos, habilidades e pressão de classe usam a mesma regra.
 */
export function isAdjacent8(ax: number, ay: number, bx: number, by: number): boolean {
  return chebyshev(ax, ay, bx, by) === 1;
}

/** Quantos turnos um inimigo continua perseguindo depois de perder o jogador de vista. */
export const ENEMY_ALERT_MEMORY = 6;
/** Raio (Chebyshev) em que o jogador detecta armadilhas ocultas. */
export const TRAP_DETECT_RADIUS = 1;

export function parseChestKey(key: string): [number, number] {
  const [x, y] = key.split(',').map(Number);
  return [x, y];
}
