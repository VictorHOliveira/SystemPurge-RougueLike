import Phaser from 'phaser';
import { CLASSES } from '../data/classes';
import { FONT, COLORS } from '../theme';
import { loadMeta, saveMeta, calcBitsEarned } from '../utils/metaSave';
import { deleteRunSave, deleteCheckpoint, restoreCheckpoint } from '../utils/runSave';
import { bgm } from '../audio/BGMPlayer';
import { bindHint, hint } from '../input/glyphs';
import { tr } from '../i18n';

const CLASS_NAMES: Record<string, string> = {};
for (const c of CLASSES) {
  CLASS_NAMES[c.id] = c.name;
}

export class GameOverScene extends Phaser.Scene {
  private selectedIndex = 0;
  private buttons: { text: Phaser.GameObjects.Text; color: string; cb: () => void }[] = [];
  private stats!: { floor: number; level: number; kills: number; bossKilled: boolean };
  private playerName: string = '';
  private className: string = '';
  private bitsEarned: number = 0;
  private checkpointFloor: number = 0;

  constructor() {
    super('GameOver');
  }

  init(data: { floor: number; level: number; kills: number; eliteKills?: number; name: string; classId: string; bossKilled: boolean; checkpointFloor?: number }) {
    this.stats = data;
    this.playerName = data.name;
    this.className = CLASS_NAMES[data.classId] ?? data.classId;
    this.bitsEarned = calcBitsEarned(data.floor, data.kills, data.bossKilled, data.eliteKills ?? 0);
    this.checkpointFloor = data.checkpointFloor ?? 0;
  }

  create() {
    this.selectedIndex = 0;
    this.buttons = [];

    deleteRunSave();
    bgm.stop();

    const meta = loadMeta();
    meta.bits += this.bitsEarned;
    saveMeta(meta);

    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.75);
    overlay.fillRect(0, 0, 1024, 640);

    const panel = this.add.graphics();
    panel.fillStyle(0x0a1a18);
    panel.fillRoundedRect(262, 80, 500, 480, 6);
    panel.lineStyle(2, 0xff4444);
    panel.strokeRoundedRect(262, 80, 500, 480, 6);

    this.add.text(512, 120, tr`SISTEMA FALHOU`, {
      fontFamily: FONT,
      fontSize: '42px',
      color: COLORS.error,
      fontStyle: 'bold',
    }).setOrigin(0.5).setShadow(0, 0, COLORS.error, 15, false, true);

    const div = this.add.graphics();
    div.lineStyle(1, 0x2a4a3a);
    div.lineBetween(320, 160, 704, 160);

    const statsLines = [
      tr`Processo: ${this.playerName}`,
      tr`Classe: ${this.className}`,
      tr`Profundidade: /system/${this.stats.floor}`,
      tr`Nível: ${this.stats.level}`,
      tr`Abates: ${this.stats.kills}`,
    ];
    statsLines.forEach((line, i) => {
      this.add.text(512, 195 + i * 26, line, {
        fontFamily: FONT,
        fontSize: '14px',
        color: COLORS.subtitle,
      }).setOrigin(0.5);
    });

    const bitsY = 340;
    const div2 = this.add.graphics();
    div2.lineStyle(1, 0x2a4a3a);
    div2.lineBetween(320, bitsY - 10, 704, bitsY - 10);

    this.add.text(512, bitsY + 6, tr`Bits ganhos: +${this.bitsEarned}`, {
      fontFamily: FONT,
      fontSize: '18px',
      color: COLORS.gold,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(512, bitsY + 30, tr`Total: ${meta.bits} Bits`, {
      fontFamily: FONT,
      fontSize: '14px',
      color: COLORS.accent,
    }).setOrigin(0.5);

    const btnY = bitsY + 60;
    const div3 = this.add.graphics();
    div3.lineStyle(1, 0x2a4a3a);
    div3.lineBetween(320, btnY - 6, 704, btnY - 6);

    let buttonOffset = 10;
    if (this.checkpointFloor > 0) {
      this.addButton(512, btnY + buttonOffset, tr`[ Voltar ao Checkpoint ${this.checkpointFloor} ]`, COLORS.subtitle, () => this.retryCheckpoint());
      buttonOffset += 55;
    }
    this.addButton(512, btnY + buttonOffset, tr`[ Reiniciar ]`, COLORS.accent, () => this.restartGame());
    buttonOffset += 55;
    this.addButton(512, btnY + buttonOffset, tr`[ Menu Inicial ]`, COLORS.gold, () => this.goToMainMenu());

    bindHint(this, this.add.text(512, btnY + buttonOffset + 50, '', {
      fontFamily: FONT,
      fontSize: '11px',
      color: COLORS.dimText,
    }).setOrigin(0.5), () => hint([['nav', tr`para navegar`], ['confirm', tr`para selecionar`]]));

    this.highlight(0);

    this.input.keyboard?.on('keydown', this.handleKey, this);
    this.events.on('shutdown', () => {
      this.input.keyboard?.off('keydown', this.handleKey, this);
    });
  }

  private handleKey(e: KeyboardEvent) {
    if (e.key === 'ArrowUp') {
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
      this.highlight(this.selectedIndex);
    }
    if (e.key === 'ArrowDown') {
      this.selectedIndex = Math.min(this.buttons.length - 1, this.selectedIndex + 1);
      this.highlight(this.selectedIndex);
    }
    if (e.key === 'Enter') {
      this.buttons[this.selectedIndex].cb();
    }
  }

  private addButton(x: number, y: number, label: string, color: string, cb: () => void) {
    const idx = this.buttons.length;
    const text = this.add.text(x, y, label, {
      fontFamily: FONT,
      fontSize: '24px',
      color: COLORS.muted,
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    text.on('pointerover', () => { this.selectedIndex = idx; text.setColor(color); });
    text.on('pointerout', () => { this.highlight(this.selectedIndex); });
    text.on('pointerdown', cb);

    this.buttons.push({ text, color, cb });
  }

  private highlight(idx: number) {
    this.buttons.forEach((b, i) => {
      b.text.setColor(i === idx ? b.color : COLORS.muted);
    });
  }

  private retryCheckpoint() {
    if (!restoreCheckpoint()) return;
    const meta = loadMeta();
    meta.bits = Math.max(0, meta.bits - this.bitsEarned);
    saveMeta(meta);
    this.registry.set('restartPending', false);
    this.scene.stop('HUD');
    this.scene.stop('Game');
    this.scene.stop();
    this.scene.start('Game', { loadFromSave: true });
  }

  private restartGame() {
    deleteCheckpoint();
    this.registry.set('restartPending', true);
    this.scene.resume('Game');
    this.scene.resume('HUD');
    this.scene.stop();
  }

  private goToMainMenu() {
    deleteCheckpoint();
    this.registry.set('restartPending', false);
    this.scene.stop('HUD');
    this.scene.stop('Game');
    this.scene.stop();
    this.scene.start('MainMenu');
  }
}
