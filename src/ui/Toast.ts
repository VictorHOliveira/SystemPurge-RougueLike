import Phaser from 'phaser';
import { FONT, FONT_SIZES, COLORS } from '../theme';

export interface ToastData {
  title: string;
  detail?: string;
  color?: string;
  duration?: number;
}

interface QueueItem {
  scene: Phaser.Scene;
  data: ToastData;
}

/** Posição do aviso: canto inferior esquerdo, acima do minimapa (que começa em y=555). */
const TOAST_LEFT = 8;
const TOAST_Y = 525;

const pending: QueueItem[] = [];
let showing = false;
let activeToast: { scene: Phaser.Scene; container: Phaser.GameObjects.Container } | null = null;

export function showToast(scene: Phaser.Scene, data: ToastData): void {
  pending.push({ scene, data });
  // Se a cena for encerrada com um aviso na tela (ex.: Game Over → menu), a fila
  // não pode ficar travada esperando um tween que nunca termina.
  scene.events.off('shutdown', onSceneShutdown);
  scene.events.once('shutdown', onSceneShutdown);
  if (!showing) showNext();
}

function onSceneShutdown(this: void): void {
  pending.length = 0;
  activeToast = null;
  showing = false;
}

function showNext(): void {
  const item = pending.shift();
  if (!item) {
    showing = false;
    return;
  }
  showing = true;
  const { scene, data } = item;
  if (!scene.sys.isActive() && !scene.scene.isPaused()) {
    showNext();
    return;
  }

  const color = data.color ?? COLORS.accent;
  const tint = Phaser.Display.Color.HexStringToColor(color).color;
  const textW = Math.max(data.title.length, (data.detail ?? '').length);
  const w = Phaser.Math.Clamp(textW * 7 + 32, 220, 560);
  // Canto inferior esquerdo da área de jogo, logo acima do minimapa: não cobre o
  // topo/centro do mapa, onde ficam o personagem e os inimigos.
  const x = TOAST_LEFT + w / 2;
  const container = scene.add.container(x, TOAST_Y + 12).setScrollFactor(0).setDepth(1000).setAlpha(0);
  activeToast = { scene, container };
  const bg = scene.add.graphics();
  bg.fillStyle(0x0a1a18, 0.96);
  bg.fillRoundedRect(-w / 2, -20, w, 40, 4);
  bg.lineStyle(1, tint, 0.9);
  bg.strokeRoundedRect(-w / 2, -20, w, 40, 4);

  const title = scene.add.text(-w / 2 + 12, -16, data.title, {
    fontFamily: FONT,
    fontSize: FONT_SIZES.ability,
    color,
    fontStyle: 'bold',
  });
  container.add([bg, title]);

  if (data.detail) {
    container.add(scene.add.text(-w / 2 + 12, 2, data.detail, {
      fontFamily: FONT,
      fontSize: FONT_SIZES.stats,
      color: COLORS.muted,
    }));
  }

  scene.tweens.add({
    targets: container,
    alpha: 1,
    y: TOAST_Y,
    duration: 180,
    ease: 'Quad.easeOut',
    onComplete: () => {
      scene.tweens.add({
        targets: container,
        alpha: 0,
        y: TOAST_Y + 12,
        delay: data.duration ?? 1500,
        duration: 300,
        ease: 'Quad.easeIn',
        onComplete: () => {
          container.destroy();
          activeToast = null;
          showNext();
        },
      });
    },
  });
}
