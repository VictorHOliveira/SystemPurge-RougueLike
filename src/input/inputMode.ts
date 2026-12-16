/**
 * Qual entrada o jogador está usando agora (teclado ou controle) e qual o estilo do
 * controle. Os textos de ajuda e o HUD usam isso para mostrar os botões certos:
 * a Steam exige que, com controle, não apareçam teclas do teclado na tela.
 */
export type InputMode = 'keyboard' | 'gamepad';
export type PadStyle = 'xbox' | 'ps' | 'steam';

let mode: InputMode = 'keyboard';
let style: PadStyle = 'xbox';
const listeners = new Set<() => void>();

export function getInputMode(): InputMode {
  return mode;
}

export function getPadStyle(): PadStyle {
  return style;
}

export function setInputMode(next: InputMode, nextStyle?: PadStyle): void {
  const changed = next !== mode || (nextStyle !== undefined && nextStyle !== style);
  mode = next;
  if (nextStyle) style = nextStyle;
  if (changed) listeners.forEach(fn => fn());
}

export function onInputModeChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Estilo a partir do `Gamepad.id` (vendor 054c = Sony, 28de = Valve). */
export function padStyleFromId(id: string): PadStyle {
  if (/054c|dualshock|dualsense|playstation|wireless controller/i.test(id)) return 'ps';
  if (/28de|valve|steam/i.test(id)) return 'steam';
  return 'xbox';
}

let tracking = false;

/** Teclado ou mouse de verdade (não os eventos sintéticos do controle) voltam ao modo teclado. */
export function initInputModeTracking(): void {
  if (tracking || typeof window === 'undefined') return;
  tracking = true;
  const toKeyboard = (e: Event) => {
    if (e.isTrusted) setInputMode('keyboard');
  };
  window.addEventListener('keydown', toKeyboard, true);
  window.addEventListener('mousedown', toKeyboard, true);
}
