import Phaser from 'phaser';
import { GamepadBridge } from './input/GamepadBridge';
import { initInputModeTracking } from './input/inputMode';
import { BootScene } from './scenes/BootScene';
import { MainMenuScene } from './scenes/MainMenuScene';
import { ClassSelectScene } from './scenes/ClassSelectScene';
import { GameScene } from './scenes/GameScene';
import { HUDScene } from './scenes/HUDScene';
import { UpgradeScene } from './scenes/UpgradeScene';
import { PauseScene } from './scenes/PauseScene';
import { KeyBindScene } from './scenes/KeyBindScene';
import { ConfigScene } from './scenes/ConfigScene';
import { AudioScene } from './scenes/AudioScene';
import { MotionScene } from './scenes/MotionScene';
import { PadLayoutScene } from './scenes/PadLayoutScene';
import { CompendiumScene } from './scenes/CompendiumScene';
import { GameOverScene } from './scenes/GameOverScene';
import { ClassUnlockScene } from './scenes/ClassUnlockScene';
import { ShopScene } from './scenes/ShopScene';
import { DemoEndScene } from './scenes/DemoEndScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 1024,
  height: 640,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#000000',
  render: {
    powerPreference: 'high-performance',
  },
  scene: [BootScene, MainMenuScene, ClassSelectScene, GameScene, HUDScene, UpgradeScene, PauseScene, KeyBindScene, ConfigScene, AudioScene, MotionScene, PadLayoutScene, GameOverScene, ShopScene, ClassUnlockScene, CompendiumScene, DemoEndScene],
  scale: {
    mode: Phaser.Scale.FIT,
    // O Phaser centraliza o canvas nos dois eixos (sem deslocamentos manuais no CSS).
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};

const game = new Phaser.Game(config);

// Controle: converte botões em teclas; o modo de entrada troca os ícones na tela.
initInputModeTracking();
new GamepadBridge({ isGameplay: () => game.scene.isActive('Game') }).start();

// Pausa sozinho quando a janela perde o foco (Alt+Tab, overlay da Steam, notificação...).
window.addEventListener('blur', () => {
  if (game.scene.isActive('Game')) (game.scene.getScene('Game') as GameScene).openPauseMenu();
});
