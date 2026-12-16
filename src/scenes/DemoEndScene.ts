import Phaser from 'phaser';
import { FONT, COLORS } from '../theme';
import { sound } from '../audio/SoundManager';
import { tr } from '../i18n';
import { bindHint, hint } from '../input/glyphs';
import { deleteRunSave } from '../utils/runSave';

/** Tela de fim da demo: aparece ao descer a escada depois do chefe do último andar da demo. */
export class DemoEndScene extends Phaser.Scene {
  constructor() {
    super('DemoEnd');
  }

  create() {
    deleteRunSave();
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.85);
    overlay.fillRect(0, 0, 1024, 640);

    const panel = this.add.graphics();
    panel.fillStyle(0x0a1a18);
    panel.fillRoundedRect(212, 120, 600, 400, 6);
    panel.lineStyle(2, 0x44aaff);
    panel.strokeRoundedRect(212, 120, 600, 400, 6);

    this.add.text(512, 170, tr`FIM DA DEMO`, {
      fontFamily: FONT, fontSize: '36px', color: COLORS.accent, fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(512, 270, tr`Obrigado por jogar!\n\nNa versão completa você enfrenta andares sem fim,\ndesbloqueia mais 3 classes e novos inimigos.\n\nAdicione System Knights à sua lista de desejos na Steam.`, {
      fontFamily: FONT, fontSize: '16px', color: COLORS.lightText, align: 'center', lineSpacing: 4,
    }).setOrigin(0.5, 0.5);

    this.add.text(512, 420, tr`[ Menu Inicial ]`, {
      fontFamily: FONT, fontSize: '22px', color: COLORS.gold, fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.toMenu());

    bindHint(this, this.add.text(512, 480, '', {
      fontFamily: FONT, fontSize: '12px', color: COLORS.dimText,
    }).setOrigin(0.5), () => hint([['confirm', tr`para continuar`]]));

    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') this.toMenu();
    });
  }

  private toMenu() {
    sound.confirm();
    this.scene.stop('HUD');
    this.scene.stop('Game');
    this.scene.stop();
    this.scene.start('MainMenu');
  }
}
