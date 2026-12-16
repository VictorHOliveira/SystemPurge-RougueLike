import { loadBindings, domKeyForName, type GameAction } from '../data/keybindings';
import { setInputMode, padStyleFromId } from './inputMode';

/**
 * Suporte a controle sem mexer em cada cena: lê os controles a cada frame e gera
 * eventos de teclado equivalentes (as teclas configuradas pelo jogador).
 *
 * Durante o jogo:
 *   analógico esquerdo / D-pad → andar      analógico direito → atirar
 *   A → aguardar   X / Y / B → habilidades 1/2/3   RB → habilidade 3
 *   LB + A/B/X/Y → itens 1–4   LB + D-pad ←/→ → itens 5/6   Menu/Start → pausa
 * Nos menus:
 *   D-pad / analógico → setas (com repetição)   A → Enter   B → Esc   Start → Esc
 */

// Índices do mapeamento "standard" da Gamepad API.
const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const DEADZONE = 0.5;
const REPEAT_DELAY = 320;
const REPEAT_RATE = 110;
const SHOOT_REPEAT = 200;

const KEYCODES: Record<string, number> = {
  UP: 38, DOWN: 40, LEFT: 37, RIGHT: 39, SPACE: 32, ESC: 27, ENTER: 13, BACKSPACE: 8, PERIOD: 190,
  ZERO: 48, ONE: 49, TWO: 50, THREE: 51, FOUR: 52, FIVE: 53, SIX: 54, SEVEN: 55, EIGHT: 56, NINE: 57,
};

function keyCodeForName(name: string): number {
  if (KEYCODES[name] !== undefined) return KEYCODES[name];
  if (name.length === 1) return name.toUpperCase().charCodeAt(0);
  return 0;
}

function dispatchKey(type: 'keydown' | 'keyup', name: string, repeat = false): void {
  const keyCode = keyCodeForName(name);
  const key = domKeyForName(name);
  const ev = new KeyboardEvent(type, {
    key,
    code: key.startsWith('Arrow') ? key : '',
    keyCode,
    which: keyCode,
    repeat,
    bubbles: true,
    cancelable: true,
  } as KeyboardEventInit);
  window.dispatchEvent(ev);
}

type Virtual = { name: string; since: number; lastRepeat: number };

export interface GamepadBridgeOptions {
  /** true quando a cena de jogo está rodando (sem menu por cima). */
  isGameplay(): boolean;
}

export class GamepadBridge {
  private held = new Map<string, Virtual>(); // id lógico → tecla segurada
  private prevButtons: boolean[] = [];
  private lastGameplay = false;
  private raf = 0;
  private lastShootAt = 0;

  constructor(private opts: GamepadBridgeOptions) {}

  start(): void {
    if (typeof window === 'undefined' || !('getGamepads' in navigator)) return;
    const loop = (t: number) => {
      this.poll(t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    window.addEventListener('blur', () => this.releaseAll());
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.releaseAll();
  }

  private pad(): Gamepad | null {
    const pads = navigator.getGamepads?.() ?? [];
    for (const p of pads) if (p && p.connected) return p;
    return null;
  }

  private press(id: string, name: string, now: number) {
    if (this.held.has(id)) return;
    this.held.set(id, { name, since: now, lastRepeat: now });
    dispatchKey('keydown', name);
  }

  private release(id: string) {
    const v = this.held.get(id);
    if (!v) return;
    this.held.delete(id);
    dispatchKey('keyup', v.name);
  }

  private releaseAll() {
    for (const id of [...this.held.keys()]) this.release(id);
  }

  /** Mantém uma tecla segurada enquanto `down` for verdadeiro (com repetição opcional). */
  private hold(id: string, name: string | null, down: boolean, now: number, repeat: boolean) {
    const cur = this.held.get(id);
    if (!down || !name) {
      if (cur) this.release(id);
      return;
    }
    if (cur && cur.name !== name) this.release(id);
    if (!this.held.has(id)) {
      this.press(id, name, now);
      return;
    }
    const v = this.held.get(id)!;
    if (repeat && now - v.since > REPEAT_DELAY && now - v.lastRepeat > REPEAT_RATE) {
      v.lastRepeat = now;
      dispatchKey('keydown', name, true);
    }
  }

  /** Toque rápido (keydown + keyup) para ações instantâneas. */
  private tap(name: string) {
    dispatchKey('keydown', name);
    dispatchKey('keyup', name);
  }

  private poll(now: number): void {
    const pad = this.pad();
    if (!pad) {
      if (this.held.size) this.releaseAll();
      return;
    }

    const buttons = pad.buttons.map(b => b.pressed || b.value > 0.5);
    const ax = (i: number) => (Math.abs(pad.axes[i] ?? 0) > DEADZONE ? Math.sign(pad.axes[i]) : 0);
    const justPressed = (i: number) => !!buttons[i] && !this.prevButtons[i];
    const anyActivity = buttons.some(Boolean) || pad.axes.some(a => Math.abs(a) > DEADZONE);
    if (anyActivity) setInputMode('gamepad', padStyleFromId(pad.id));

    const gameplay = this.opts.isGameplay();
    if (gameplay !== this.lastGameplay) {
      // Trocou de contexto (ex.: abriu a tela de melhoria): solta tudo para não "vazar" teclas.
      this.releaseAll();
      this.lastGameplay = gameplay;
      this.prevButtons = buttons;
      return;
    }

    const b = loadBindings();
    const key = (a: GameAction) => b[a];

    // Direção combinada de D-pad + analógico esquerdo.
    const dx = (buttons[BTN.LEFT] ? -1 : 0) + (buttons[BTN.RIGHT] ? 1 : 0) || ax(0);
    const dy = (buttons[BTN.UP] ? -1 : 0) + (buttons[BTN.DOWN] ? 1 : 0) || ax(1);

    if (gameplay) {
      const itemMode = !!buttons[BTN.LB];
      // Movimento: teclas seguradas (o jogo já anda continuamente enquanto estão pressionadas).
      const moveX = itemMode ? (ax(0)) : dx;
      const moveY = itemMode ? (ax(1)) : dy;
      this.hold('moveX', moveX < 0 ? key('move_left') : moveX > 0 ? key('move_right') : null, moveX !== 0, now, false);
      this.hold('moveY', moveY < 0 ? key('move_up') : moveY > 0 ? key('move_down') : null, moveY !== 0, now, false);

      // Tiro: analógico direito, na direção dominante, repetindo enquanto segurado.
      const rx = pad.axes[2] ?? 0;
      const ry = pad.axes[3] ?? 0;
      if (Math.max(Math.abs(rx), Math.abs(ry)) > 0.6 && now - this.lastShootAt > SHOOT_REPEAT) {
        this.lastShootAt = now;
        const a: GameAction = Math.abs(rx) > Math.abs(ry) ? (rx > 0 ? 'shoot_right' : 'shoot_left') : (ry > 0 ? 'shoot_down' : 'shoot_up');
        this.tap(key(a));
      }

      if (itemMode) {
        if (justPressed(BTN.A)) this.tap(key('item_0'));
        if (justPressed(BTN.B)) this.tap(key('item_1'));
        if (justPressed(BTN.X)) this.tap(key('item_2'));
        if (justPressed(BTN.Y)) this.tap(key('item_3'));
        if (justPressed(BTN.LEFT)) this.tap(key('item_4'));
        if (justPressed(BTN.RIGHT)) this.tap(key('item_5'));
      } else {
        if (justPressed(BTN.A)) this.tap(key('wait'));
        if (justPressed(BTN.X)) this.tap(key('ability_0'));
        if (justPressed(BTN.Y)) this.tap(key('ability_1'));
        if (justPressed(BTN.B) || justPressed(BTN.RB)) this.tap(key('ability_2'));
      }
      if (justPressed(BTN.START) || justPressed(BTN.BACK)) this.tap(key('pause'));
    } else {
      // Menus: setas com repetição, A = Enter, B / Start = Esc, LB/RB = ← / →.
      this.hold('navX', dx < 0 ? 'LEFT' : dx > 0 ? 'RIGHT' : null, dx !== 0, now, true);
      this.hold('navY', dy < 0 ? 'UP' : dy > 0 ? 'DOWN' : null, dy !== 0, now, true);
      if (justPressed(BTN.A)) this.tap('ENTER');
      if (justPressed(BTN.B) || justPressed(BTN.START) || justPressed(BTN.BACK)) this.tap('ESC');
      if (justPressed(BTN.LB)) this.tap('LEFT');
      if (justPressed(BTN.RB)) this.tap('RIGHT');
    }

    this.prevButtons = buttons;
  }
}
