import Phaser from 'phaser';
import { FONT, COLORS } from '../theme';
import { sound } from '../audio/SoundManager';
import { getDesktop } from '../desktop';
import { getLang, setLang, LANGS, LANG_NAMES } from '../i18n';
import { getInputMode } from '../input/inputMode';
import { bindHint, hint } from '../input/glyphs';
import { tr } from '../i18n';

export class ConfigScene extends Phaser.Scene {
  private selectedIndex = 0;
  private buttons: { text: Phaser.GameObjects.Text; color: string; cb: () => void }[] = [];
  private returnScene = 'Pause';

  constructor() {
    super('Config');
  }

  init(data: { returnScene?: string }) {
    this.returnScene = data.returnScene ?? 'Pause';
  }

  create() {
    this.selectedIndex = 0;
    this.buttons = [];

    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.8);
    overlay.fillRect(0, 0, 1024, 640);

    // Botões disponíveis: tela cheia e pasta de saves só no desktop; idioma só a partir do
    // menu principal (trocar o idioma recarrega o jogo).
    const desktop = getDesktop();
    type Entry = { label: string; color: string; cb: (btn: Phaser.GameObjects.Text) => void; init?: (btn: Phaser.GameObjects.Text) => void };
    const entries: Entry[] = [
      { label: tr`[ Controles ]`, color: COLORS.menuAccent, cb: () => this.openKeybinds() },
      { label: tr`[ Áudio ]`, color: COLORS.subtitle, cb: () => this.openAudio() },
      { label: tr`[ Movimento ]`, color: COLORS.subtitle, cb: () => this.openMotion() },
    ];
    if (desktop) {
      entries.push({
        label: tr`[ Tela cheia ]`, color: COLORS.subtitle,
        cb: btn => { desktop.toggleFullscreen(); window.setTimeout(() => this.refreshFullscreenLabel(btn), 250); },
        init: btn => this.refreshFullscreenLabel(btn),
      });
    }
    if (this.returnScene === 'MainMenu') {
      const other = LANGS.find(l => l !== getLang())!;
      entries.push({
        label: tr`[ Idioma: ${LANG_NAMES[getLang()]} ]`, color: COLORS.subtitle,
        cb: () => setLang(other),
      });
    }
    if (desktop?.openSavesFolder) {
      entries.push({ label: tr`[ Abrir pasta de saves ]`, color: COLORS.subtitle, cb: () => desktop.openSavesFolder?.() });
    }

    const step = 42;
    const panelH = 150 + entries.length * step;
    const top = Math.round(320 - panelH / 2);

    const panel = this.add.graphics();
    panel.fillStyle(0x0a1a18);
    panel.fillRoundedRect(270, top, 484, panelH, 6);
    panel.lineStyle(2, 0x2a4a3a);
    panel.strokeRoundedRect(270, top, 484, panelH, 6);

    this.add.text(512, top + 35, tr`CONFIGURAÇÕES`, {
      fontFamily: FONT,
      fontSize: '24px',
      color: '#44aaff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const div = this.add.graphics();
    div.lineStyle(1, 0x2a4a3a);
    div.lineBetween(310, top + 60, 714, top + 60);

    let y = top + 92;
    for (const e of entries) {
      const btn: Phaser.GameObjects.Text = this.addButton(512, y, e.label, e.color, () => e.cb(btn));
      e.init?.(btn);
      y += step;
    }

    bindHint(this, this.add.text(512, top + panelH - 28, '', {
      fontFamily: FONT,
      fontSize: '12px',
      color: COLORS.dimText,
    }).setOrigin(0.5), () => hint([['back', tr`para voltar`]]));

    this.highlight(0);

    this.input.keyboard?.on('keydown', this.handleKey, this);
    this.events.on('shutdown', () => {
      this.input.keyboard?.off('keydown', this.handleKey, this);
    });
  }

  private handleKey(e: KeyboardEvent) {
    if (e.key === 'Escape') { this.goBack(); return; }
    if (e.key === 'ArrowUp') {
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
      this.highlight(this.selectedIndex);
      sound.select();
    }
    if (e.key === 'ArrowDown') {
      this.selectedIndex = Math.min(this.buttons.length - 1, this.selectedIndex + 1);
      this.highlight(this.selectedIndex);
      sound.select();
    }
    if (e.key === 'Enter') {
      sound.confirm();
      this.buttons[this.selectedIndex].cb();
    }
  }

  private refreshFullscreenLabel(text: Phaser.GameObjects.Text) {
    getDesktop()?.isFullscreen().then(full => {
      if (text.active) text.setText(full ? tr`[ Tela cheia: LIGADA ]` : tr`[ Tela cheia: DESLIGADA ]`);
    });
  }

  private addButton(x: number, y: number, label: string, color: string, cb: () => void): Phaser.GameObjects.Text {
    const idx = this.buttons.length;
    const text = this.add.text(x, y, label, {
      fontFamily: FONT,
      fontSize: '22px',
      color: COLORS.muted,
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    text.on('pointerover', () => { this.selectedIndex = idx; text.setColor(color); });
    text.on('pointerout', () => { this.highlight(this.selectedIndex); });
    text.on('pointerdown', cb);

    this.buttons.push({ text, color, cb });
    return text;
  }

  private highlight(idx: number) {
    this.buttons.forEach((b, i) => {
      b.text.setColor(i === idx ? b.color : COLORS.muted);
    });
  }

  private openKeybinds() {
    this.scene.sleep();
    // Com controle mostra o layout do controle; com teclado, a tela de remapear teclas.
    this.scene.launch(getInputMode() === 'gamepad' ? 'PadLayout' : 'KeyBind', { returnScene: 'Config' });
  }

  private openAudio() {
    this.scene.sleep();
    this.scene.launch('Audio', { returnScene: 'Config' });
  }

  private openMotion() {
    this.scene.sleep();
    this.scene.launch('Motion', { returnScene: 'Config' });
  }

  private goBack() {
    sound.confirm();
    this.scene.resume(this.returnScene);
    this.scene.stop();
  }
}
