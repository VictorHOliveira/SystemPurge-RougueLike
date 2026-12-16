import { storage } from '../platform/storage';

const STORAGE_KEY = 'systempurge_motion';

export interface MotionSettings {
  /** Suavidade da câmera: 0 = segue o personagem sem atraso, 10 = máxima. */
  cameraSmoothing: number;
  /** Pequeno "pulo" de 2 px do personagem a cada passo. */
  stepBob: boolean;
}

export const MOTION_DEFAULTS: MotionSettings = { cameraSmoothing: 7, stepBob: true };
export const CAMERA_SMOOTHING_MAX = 10;

let cached: MotionSettings | null = null;

function clampLevel(v: number): number {
  return Math.max(0, Math.min(CAMERA_SMOOTHING_MAX, Math.round(v)));
}

export function loadMotionSettings(): MotionSettings {
  if (cached) return { ...cached };
  let result = { ...MOTION_DEFAULTS };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      result = {
        cameraSmoothing: typeof parsed.cameraSmoothing === 'number' ? clampLevel(parsed.cameraSmoothing) : MOTION_DEFAULTS.cameraSmoothing,
        stepBob: typeof parsed.stepBob === 'boolean' ? parsed.stepBob : MOTION_DEFAULTS.stepBob,
      };
    }
  } catch { }
  cached = result;
  return { ...result };
}

export function saveMotionSettings(s: MotionSettings): void {
  cached = { cameraSmoothing: clampLevel(s.cameraSmoothing), stepBob: s.stepBob };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch { }
}

/** Limpa o cache (usado nos testes). */
export function resetMotionCache(): void {
  cached = null;
}

/**
 * Converte o nível de suavidade (0–10) no "lerp" da câmera do Phaser, a fração da
 * distância até o personagem que a câmera percorre por frame.
 * 0 → 1 (sem atraso); 7 → ~0,17 (padrão); 10 → 0,06 (bem suave).
 */
export function cameraLerp(level: number): number {
  const l = clampLevel(level);
  if (l === 0) return 1;
  return Math.round((0.42 - l * 0.036) * 1000) / 1000;
}
