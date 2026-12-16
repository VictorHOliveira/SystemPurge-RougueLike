import type Phaser from 'phaser';
import { displayKey, type Bindings, type GameAction } from '../data/keybindings';
import { getInputMode, getPadStyle, onInputModeChange, type PadStyle } from './inputMode';
import { tr } from '../i18n';

/** Botões físicos do controle usados pelo jogo. */
export type PadButton = 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'start' | 'dpad' | 'lstick' | 'rstick';

const PAD_NAMES: Record<PadButton, Record<PadStyle, string>> = {
  a: { xbox: 'A', ps: '✕', steam: 'A' },
  b: { xbox: 'B', ps: '○', steam: 'B' },
  x: { xbox: 'X', ps: '□', steam: 'X' },
  y: { xbox: 'Y', ps: '△', steam: 'Y' },
  lb: { xbox: 'LB', ps: 'L1', steam: 'L1' },
  rb: { xbox: 'RB', ps: 'R1', steam: 'R1' },
  start: { xbox: 'Menu', ps: 'Options', steam: 'Menu' },
  dpad: { xbox: 'D-pad', ps: 'D-pad', steam: 'D-pad' },
  lstick: { xbox: 'LS', ps: 'L3', steam: 'L3' },
  rstick: { xbox: 'RS', ps: 'R3', steam: 'R3' },
};

export function padName(button: PadButton, style: PadStyle = getPadStyle()): string {
  return PAD_NAMES[button][style];
}

/**
 * Layout fixo do controle. Itens usam LB/L1 segurado + um botão.
 * (Mantido igual ao GamepadBridge.)
 */
export const PAD_LAYOUT: Record<GameAction, PadButton[]> = {
  move_up: ['lstick'], move_down: ['lstick'], move_left: ['lstick'], move_right: ['lstick'],
  shoot_up: ['rstick'], shoot_down: ['rstick'], shoot_left: ['rstick'], shoot_right: ['rstick'],
  wait: ['a'],
  ability_0: ['x'],
  ability_1: ['y'],
  ability_2: ['b'],
  item_0: ['lb', 'a'],
  item_1: ['lb', 'b'],
  item_2: ['lb', 'x'],
  item_3: ['lb', 'y'],
  item_4: ['lb', 'dpad'],
  item_5: ['lb', 'dpad'],
  pause: ['start'],
  restart: [],
};

/** Itens 5 e 6: LB + ← / → no D-pad. */
const DPAD_ARROW: Partial<Record<GameAction, string>> = { item_4: '←', item_5: '→' };

export function padLabel(action: GameAction): string {
  const buttons = PAD_LAYOUT[action];
  if (!buttons.length) return '';
  return buttons
    .map(b => (b === 'dpad' && DPAD_ARROW[action] ? DPAD_ARROW[action]! : padName(b)))
    .join('+');
}

/** Rótulo da tecla/botão de uma ação conforme a entrada atual. */
export function inputLabel(action: GameAction, bindings: Bindings): string {
  return getInputMode() === 'gamepad' ? padLabel(action) : displayKey(bindings[action]);
}

/** Partes de uma linha de ajuda: navegar, confirmar, voltar... */
export type HintToken = 'nav' | 'navH' | 'navV' | 'adjust' | 'confirm' | 'back' | 'scroll' | 'tabs';

const KEYBOARD_TOKENS: Record<HintToken, string> = {
  nav: tr`SETAS`,
  navH: '← →',
  navV: '↑ ↓',
  adjust: '← →',
  confirm: tr`ENTER`,
  back: 'ESC',
  scroll: '↑ ↓',
  tabs: '← →',
};

function padToken(t: HintToken): string {
  switch (t) {
    case 'nav':
      return padName('dpad');
    case 'navH':
    case 'adjust':
      return `${padName('dpad')} ← →`;
    case 'navV':
    case 'scroll':
      return `${padName('dpad')} ↑ ↓`;
    case 'tabs':
      return `${padName('lb')}/${padName('rb')}`;
    case 'confirm':
      return padName('a');
    case 'back':
      return padName('b');
  }
}

export function tokenLabel(t: HintToken): string {
  return getInputMode() === 'gamepad' ? padToken(t) : KEYBOARD_TOKENS[t];
}

/** Monta "SETAS navegar | ENTER selecionar" (ou com os botões do controle). */
export function hint(parts: [HintToken, string][], sep = '  |  '): string {
  return parts.map(([t, label]) => `${tokenLabel(t)} ${label}`).join(sep);
}

/**
 * Mantém um texto atualizado quando o jogador troca entre teclado e controle.
 * O listener é removido quando a cena fecha ou o texto é destruído.
 */
export function bindHint(scene: Phaser.Scene, text: Phaser.GameObjects.Text, build: () => string): Phaser.GameObjects.Text {
  text.setText(build());
  const off = onInputModeChange(() => {
    if (text.active) text.setText(build());
  });
  scene.events.once('shutdown', off);
  text.once('destroy', off);
  return text;
}
