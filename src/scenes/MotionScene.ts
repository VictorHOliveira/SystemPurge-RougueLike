import Phaser from 'phaser';
import { FONT, COLORS } from '../theme';
import { sound } from '../audio/SoundManager';
import { loadMotionSettings, saveMotionSettings, CAMERA_SMOOTHING_MAX, type MotionSettings } from '../utils/motionSave';
import { bindHint, hint } from '../input/glyphs';
import { tr } from '../i18n';

/** Configurações de movimento: suavidade da câmera e "pulo" do passo. */
export class MotionScene extends Phaser.Scene {
  private selectedIndex = 0;
  private settings!: MotionSettings;
  private cameraBar!: Phaser.GameObjects.Graphics;
  private cameraLabel!: Phaser.GameObjects.Text;
  private bobLabel!: Phaser.GameObjects.Text;
  private returnScene = 'Config';

  constructor() {
    super('Motion');
  }

  init(data: { returnScene?: string }) {
    this.returnScene = data.returnScene ?? 'Config';
  }

  create() {
    this.selectedIndex = 0;
    this.settings = loadMotionSettings();

    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.8);
    overlay.fillRect(0, 0, 1024, 640);

    const panel = this.add.graphics();
    panel.fillStyle(0x0a1a18);
    panel.fillRoundedRect(270, 130, 484, 300, 6);
    panel.lineStyle(2, 0x2a4a3a);
    panel.strokeRoundedRect(270, 130, 484, 300, 6);

    this.add.text(512, 165, tr`CONFIG MOVIMENTO`, {
      fontFamily: FONT,
      fontSize: '24px',
      color: '#44aaff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const div = this.add.graphics();
    div.lineStyle(1, 0x2a4a3a);
    div.lineBetween(310, 190, 714, 190);

    this.cameraLabel = this.add.text(320, 225, '', {
      fontFamily: FONT,
      fontSize: '16px',
      color: COLORS.lightText,
    });
    this.cameraBar = this.add.graphics();

    this.bobLabel = this.add.text(320, 300, '', {
      fontFamily: FONT,
      fontSize: '16px',
      color: COLORS.lightText,
    });

    this.add.text(512, 345, tr`0 = câmera sem atraso  ·  10 = bem suave`, {
      fontFamily: FONT,
      fontSize: '12px',
      color: COLORS.dimText,
    }).setOrigin(0.5);

    bindHint(this, this.add.text(512, 385, '', {
      fontFamily: FONT,
      fontSize: '12px',
      color: COLORS.dimText,
    }).setOrigin(0.5), () => hint([['navV', tr`selecionar`], ['adjust', tr`ajustar`], ['confirm', tr`alternar`], ['back', tr`voltar`]]));

    this.refresh();

    this.input.keyboard?.on('keydown', this.handleKey, this);
    this.events.once('shutdown', () => {
      this.input.keyboard?.off('keydown', this.handleKey, this);
    });
  }

  private refresh() {
    const lvl = this.settings.cameraSmoothing;
    this.cameraLabel.setText(tr`Suavidade da câmera   ${lvl === 0 ? tr`DESLIGADA` : lvl}`);
    this.bobLabel.setText(tr`Pulo do passo        ${this.settings.stepBob ? tr`LIGADO` : tr`DESLIGADO`}`);
    this.drawBar(this.cameraBar, 320, 250, lvl / CAMERA_SMOOTHING_MAX, 0x44aaff);
    this.cameraLabel.setColor(this.selectedIndex === 0 ? COLORS.accent : COLORS.lightText);
    this.bobLabel.setColor(this.selectedIndex === 1 ? COLORS.accent : COLORS.lightText);
  }

  private handleKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      sound.confirm();
      this.scene.stop();
      if (this.returnScene === 'Config') this.scene.wake('Config');
      else this.scene.resume(this.returnScene);
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      this.selectedIndex = e.key === 'ArrowUp' ? 0 : 1;
      sound.select();
      this.refresh();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Enter') {
      if (this.selectedIndex === 0) {
        if (e.key === 'Enter') return;
        const delta = e.key === 'ArrowLeft' ? -1 : 1;
        this.settings.cameraSmoothing = Math.max(0, Math.min(CAMERA_SMOOTHING_MAX, this.settings.cameraSmoothing + delta));
      } else {
        this.settings.stepBob = !this.settings.stepBob;
      }
      sound.select();
      saveMotionSettings(this.settings);
      this.refresh();
    }
  }

  private drawBar(g: Phaser.GameObjects.Graphics, x: number, y: number, pct: number, color: number) {
    g.clear();
    const w = 200;
    const h = 8;
    const segments = CAMERA_SMOOTHING_MAX;
    const segW = (w - (segments - 1)) / segments;
    const filled = Math.round(pct * segments);
    for (let i = 0; i < segments; i++) {
      g.fillStyle(i < filled ? color : 0x334455, i < filled ? 1 : 0.6);
      g.fillRect(x + i * (segW + 1), y, segW, h);
    }
  }
}
