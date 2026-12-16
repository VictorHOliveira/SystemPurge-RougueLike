import Phaser from 'phaser';
import { version } from '../../package.json';
import { trackEvent } from '../analytics';
import { sound } from '../audio/SoundManager';
import { ATLAS_KEY, registerAtlas } from '../assets';
import { onAchievementUnlocked, syncAchievementsToSteam } from '../systems/Achievements';
import { getDesktop } from '../desktop';
import { showToast } from '../ui/Toast';
import { COLORS } from '../theme';
import { ATLAS_VERSION } from '../generated/atlasVersion';
import { tr } from '../i18n';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    // Sprites pequenos vêm de um único atlas (gerado por `npm run atlas`);
    // só as imagens grandes de interface ficam separadas, em WebP.
    // `?v=` muda sempre que o atlas é regenerado: evita o navegador usar sprites antigos do cache.
    this.load.atlas(ATLAS_KEY, `atlas/atlas.png?v=${ATLAS_VERSION}`, `atlas/atlas.json?v=${ATLAS_VERSION}`);
    this.load.image('ui_menu_bg', 'ui/menu_bg.webp');
    this.load.image('ui_panel_frame', 'ui/panel_frame.webp');
    this.load.image('ui_class_card_frame', 'ui/class_card_frame.webp');
  }

  create() {
    registerAtlas(this);
    this.setupAchievements();
    this.generateParticleTexture();
    this.generateGlowTexture();
    sound.init();
    trackEvent('game_start', { version });
    this.scene.start('MainMenu');
  }

  /**
   * Conquistas: reenvia à Steam as já obtidas e, sem Steam (navegador/itch.io), mostra
   * um aviso no jogo quando uma nova é desbloqueada (com Steam, o próprio overlay avisa).
   */
  private setupAchievements() {
    syncAchievementsToSteam();
    onAchievementUnlocked(def => {
      if (getDesktop()?.steam?.available) return;
      const game = this.game;
      const target = game.scene.isActive('Game')
        ? game.scene.getScene('Game')
        : game.scene.getScenes(true).slice(-1)[0];
      if (!target) return;
      showToast(target, { title: tr`CONQUISTA: ${def.name}`, detail: def.description, color: COLORS.gold, duration: 2500 });
    });
  }

  /** Brilho radial branco (centro opaco → borda transparente), tingido em jogo para as auras. */
  private generateGlowTexture() {
    if (this.textures.exists('fx_glow')) return;
    const size = 64;
    const tex = this.textures.createCanvas('fx_glow', size, size);
    if (!tex) return;
    const ctx = tex.context;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }

  private generateParticleTexture() {
    const g = this.add.graphics();
    g.fillStyle(0xffffff);
    g.fillCircle(2, 2, 2);
    g.generateTexture('particle', 4, 4);
    g.destroy();
  }

}
