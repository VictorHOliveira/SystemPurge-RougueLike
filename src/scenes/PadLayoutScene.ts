import Phaser from 'phaser';
import { FONT, COLORS } from '../theme';
import { sound } from '../audio/SoundManager';
import { actionLabel, type GameAction } from '../data/keybindings';
import { bindHint, hint, padLabel, padName } from '../input/glyphs';
import { tr } from '../i18n';

/** Layout do controle (fixo), mostrado em Configurações → Controles quando o jogador usa controle. */
export class PadLayoutScene extends Phaser.Scene {
  private returnScene = 'Config';

  constructor() {
    super('PadLayout');
  }

  init(data: { returnScene?: string }) {
    this.returnScene = data.returnScene ?? 'Config';
  }

  create() {
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.85);
    overlay.fillRect(0, 0, 1024, 640);

    const panel = this.add.graphics();
    panel.fillStyle(0x0a1a18);
    panel.fillRoundedRect(232, 70, 560, 500, 6);
    panel.lineStyle(2, 0x2a4a3a);
    panel.strokeRoundedRect(232, 70, 560, 500, 6);

    this.add.text(512, 105, tr`CONTROLE`, {
      fontFamily: FONT, fontSize: '24px', color: '#44aaff', fontStyle: 'bold',
    }).setOrigin(0.5);

    const rows: [string, string][] = [
      [tr`Mover`, `${padName('lstick')} / ${padName('dpad')}`],
      [tr`Atirar`, padName('rstick')],
      [actionLabel('wait'), padLabel('wait')],
      ...(['ability_0', 'ability_1', 'ability_2'] as GameAction[]).map(a => [actionLabel(a), padLabel(a)] as [string, string]),
      ...(['item_0', 'item_1', 'item_2', 'item_3', 'item_4', 'item_5'] as GameAction[]).map(a => [actionLabel(a), padLabel(a)] as [string, string]),
      [actionLabel('pause'), padLabel('pause')],
    ];
    rows[5][1] = `${padLabel('ability_2')} / ${padName('rb')}`;

    rows.forEach(([label, btn], i) => {
      const y = 150 + i * 26;
      this.add.text(290, y, label, { fontFamily: FONT, fontSize: '15px', color: COLORS.lightText });
      this.add.text(734, y, btn, { fontFamily: FONT, fontSize: '15px', color: COLORS.accent, fontStyle: 'bold' }).setOrigin(1, 0);
    });

    this.add.text(512, 518, tr`Para remapear o teclado, abra esta tela usando o teclado.`, {
      fontFamily: FONT, fontSize: '12px', color: COLORS.dimText,
    }).setOrigin(0.5);

    bindHint(this, this.add.text(512, 548, '', {
      fontFamily: FONT, fontSize: '12px', color: COLORS.dimText,
    }).setOrigin(0.5), () => hint([['back', tr`voltar`]]));

    this.input.keyboard?.on('keydown', this.handleKey, this);
    this.events.once('shutdown', () => this.input.keyboard?.off('keydown', this.handleKey, this));
  }

  private handleKey(e: KeyboardEvent) {
    if (e.key !== 'Escape' && e.key !== 'Enter') return;
    sound.confirm();
    this.scene.stop();
    if (this.returnScene === 'Config') this.scene.wake('Config');
    else this.scene.resume(this.returnScene);
  }
}
