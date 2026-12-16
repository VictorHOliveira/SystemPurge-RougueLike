import Phaser from 'phaser';
import { TILE, MOVE_COOLDOWN_BASE, SHOOT_COOLDOWN_BASE, TRAP_DMG_MIN, TRAP_DMG_MAX, facingFromDelta } from '../constants';
import { loadMotionSettings } from '../utils/motionSave';
import { IS_DEMO, DEMO_LAST_FLOOR } from '../edition';
import { TileType, isArmedTrap } from '../data/tiles';
import { rollUpgrades } from '../data/upgrades';
import { sound } from '../audio/SoundManager';
import { GameAction, MOVEMENT_ACTIONS, GAME_ACTIONS, loadBindings, keyNameFromEvent } from '../data/keybindings';
import { GameScene } from './GameScene';
import { tr } from '../i18n';

const MOVE_DIRS: Partial<Record<GameAction, [number, number]>> = {
  move_up: [0, -1],
  move_down: [0, 1],
  move_left: [-1, 0],
  move_right: [1, 0],
};

/** Altura (px) do "pulo" do personagem no meio de cada passo. */
const STEP_BOB_PX = 2;

export class InputHandler {
  private game: GameScene;
  keyObjects = new Map<string, Phaser.Input.Keyboard.Key>();
  private keyToAction = new Map<string, GameAction>();
  private keyUp?: Phaser.Input.Keyboard.Key;
  private keyDown?: Phaser.Input.Keyboard.Key;
  private keyLeft?: Phaser.Input.Keyboard.Key;
  private keyRight?: Phaser.Input.Keyboard.Key;
  /** Direção apertada durante a animação: vira o próximo passo assim que ela termina. */
  private queuedDir: [number, number] | null = null;

  constructor(game: GameScene) {
    this.game = game;
  }

  init() {
    if (!this.game.input.keyboard) return;
    this.initBindings();
    this.game.input.keyboard.on('keydown', this.handleInput, this);
  }

  destroy() {
    this.game.input?.keyboard?.off('keydown', this.handleInput, this);
    this.keyObjects.forEach(k => k.destroy());
    this.keyObjects.clear();
  }

  initBindings() {
    this.keyToAction.clear();
    this.keyObjects.forEach(k => k.destroy());
    this.keyObjects.clear();

    const kb = this.game.input.keyboard;
    if (!kb) return;

    const b = loadBindings();

    for (const action of MOVEMENT_ACTIONS) {
      const keyName = b[action];
      const keyCode = (Phaser.Input.Keyboard.KeyCodes as Record<string, number>)[keyName];
      if (keyCode !== undefined) {
        this.keyObjects.set(action, kb.addKey(keyCode));
      }
    }

    this.keyUp = this.keyObjects.get('move_up');
    this.keyDown = this.keyObjects.get('move_down');
    this.keyLeft = this.keyObjects.get('move_left');
    this.keyRight = this.keyObjects.get('move_right');

    for (const action of GAME_ACTIONS) {
      this.keyToAction.set(b[action], action);
    }
  }

  handleMovement(delta: number): boolean {
    if (!this.game.state.turnSystem?.isPlayerTurn) return true;
    if (!this.game.state.player.isAlive) return true;

    let dx = 0;
    let dy = 0;
    if (this.keyUp?.isDown) dy -= 1;
    if (this.keyDown?.isDown) dy += 1;
    if (this.keyLeft?.isDown) dx -= 1;
    if (this.keyRight?.isDown) dx += 1;

    if (dx === 0 && dy === 0) {
      if (!this.queuedDir) {
        this.game.tempMoveCooldown = 0;
        return false;
      }
      // Toque rápido feito durante a animação anterior (buffer de input).
      [dx, dy] = this.queuedDir;
      this.queuedDir = null;
    } else {
      this.queuedDir = null;
      if (this.game.tempMoveCooldown > 0) return true;
    }

    this.processMove(Math.sign(dx), Math.sign(dy));
    this.game.tempMoveCooldown = this.moveInterval();
    return true;
  }

  /** Intervalo entre passos (ms). A animação do passo dura exatamente isso: movimento contínuo. */
  private moveInterval(): number {
    return Math.max(40, Math.round(MOVE_COOLDOWN_BASE / this.game.state.player.moveSpeed));
  }

  clearQueuedMove() {
    this.queuedDir = null;
  }

  private face(dx: number, dy: number) {
    const f = facingFromDelta(dx, dy);
    if (f) this.game.renderSystem.setPlayerFacing(f);
  }

  private processMove(dx: number, dy: number) {
    const s = this.game.state;
    if (!s.player.isAlive) return;
    // Vira para a direção mesmo se o passo for bloqueado (parede) ou virar ataque.
    this.face(dx, dy);
    const nx = s.player.x + dx;
    const ny = s.player.y + dy;

    if (this.tryEnemyCollision(nx, ny)) return;
    if (!s.map.isWalkable(nx, ny)) return;
    if (this.handleStairs(nx, ny, dx, dy)) return;

    s.player.x = nx;
    s.player.y = ny;
    sound.play('player_move');

    this.handleTrap(nx, ny);
    this.handleAltar(nx, ny);
    this.game.actionSystem.openChest(nx, ny);
    this.game.renderSystem.markDirty(nx, ny);

    this.startMoveAnimation(nx, ny);
  }

  private tryEnemyCollision(nx: number, ny: number): boolean {
    const enemy = this.game.projectileSystem.enemyAt(nx, ny);
    if (enemy) {
      this.game.combatSystem.meleeAttack(this.game.state.player, enemy);
      this.game.endTurn();
      return true;
    }
    return false;
  }

  private handleStairs(nx: number, ny: number, dx: number, dy: number): boolean {
    const s = this.game.state;
    if (s.map.tiles[ny][nx] !== TileType.STAIRS_DOWN) return false;
    if (s.enemies.some(e => e.isAlive && e.textureKey === 'enemy_boss')) {
      s.messageLog.add(tr`*** ROOTKIT ativo — elimine-o primeiro ***`);
      s.player.x = nx - dx;
      s.player.y = ny - dy;
      this.game.endTurn();
      return true;
    }
    s.player.x = nx;
    s.player.y = ny;
    if (IS_DEMO && s.player.floor >= DEMO_LAST_FLOOR) {
      this.game.showDemoEnd();
      return true;
    }
    s.messageLog.add(tr`Acessando próximo diretório...`);
    this.game.generateFloor();
    return true;
  }

  private handleTrap(nx: number, ny: number) {
    const s = this.game.state;
    if (!isArmedTrap(s.map.tiles[ny][nx])) return;
    const floor = s.player.floor;
    const dmg = Phaser.Math.Between(TRAP_DMG_MIN + Math.floor(floor / 5), TRAP_DMG_MAX + Math.floor(floor / 4));
    this.game.combatSystem.applyTrapDamage(dmg, nx, ny);
    s.map.setTile(nx, ny, TileType.BURNED);
    this.game.renderSystem.markDirty(nx, ny);
  }

  private handleAltar(nx: number, ny: number) {
    const s = this.game.state;
    if (s.map.tiles[ny][nx] !== TileType.ALTAR || s.altarUsed) return;
    s.altarUsed = true;
    this.game.renderSystem.spawnParticles(nx, ny, 0xcc66ff, 8);
    const upgs = rollUpgrades(s.player.acquiredUpgrades, 1, this.game.classId);
    if (upgs.length > 0) {
      const upg = upgs[0];
      s.player.applyUpgrade(upg.id);
      s.messageLog.add(tr`Altar do Sistema concedeu ${upg.name}!`);
      s.fov.setRadius(s.player.effectiveFov);
      s.fov.compute(s.map, s.player.x, s.player.y);
    }
    s.map.setTile(nx, ny, TileType.FLOOR);
    this.game.renderSystem.markDirty(nx, ny);
  }

  private startMoveAnimation(nx: number, ny: number) {
    const spr = this.game.renderSystem.entitySprites.get('player');
    if (spr) {
      this.game.isAnimating = true;
      this.game.tweens.killTweensOf(spr);
      const fromX = spr.x;
      const fromY = spr.y;
      const toX = nx * TILE + TILE / 2;
      const toY = ny * TILE + TILE / 2;
      const bob = loadMotionSettings().stepBob ? STEP_BOB_PX : 0;
      const step = { k: 0 };
      // Linear e com a mesma duração do intervalo entre passos: segurando a seta o
      // personagem desliza sem parar; o "pulo" opcional é um arco de 2 px no meio do passo.
      this.game.tweens.add({
        targets: step,
        k: 1,
        duration: this.moveInterval(),
        ease: 'Linear',
        onUpdate: () => {
          spr.setPosition(
            fromX + (toX - fromX) * step.k,
            fromY + (toY - fromY) * step.k - Math.sin(step.k * Math.PI) * bob,
          );
        },
        onComplete: () => {
          spr.setPosition(toX, toY);
          this.game.isAnimating = false;
          this.game.endTurn();
        },
      });
    } else {
      this.game.endTurn();
    }
  }

  private tryShoot(e: KeyboardEvent, dx: number, dy: number): void {
    if (!this.game.state.player.classDef.canShoot) return;
    if (this.game.isAnimating || this.game.shootCooldown > 0) return;
    if (!this.game.state.turnSystem?.isPlayerTurn) return;
    e.preventDefault();
    this.face(dx, dy);
    this.game.shootCooldown = SHOOT_COOLDOWN_BASE / this.game.state.player.effectiveMoveSpeed;
    this.game.projectileSystem.fireProjectile(dx, dy);
  }

  private handleInput = (e: KeyboardEvent) => {
    const keyName = keyNameFromEvent(e);
    if (!keyName) return;
    const action = this.keyToAction.get(keyName);
    if (!action) return;

    const dir = MOVE_DIRS[action];
    if (dir) {
      // Só toques novos entram no buffer (repetição automática do teclado não),
      // senão soltar a tecla durante a animação daria um passo a mais.
      if (!e.repeat) this.queuedDir = dir;
      return;
    }

    switch (action) {
      case 'pause':
        this.game.openPauseMenu();
        return;
      case 'wait':
        if (this.game.isAnimating) return;
        if (!this.game.state.turnSystem?.isPlayerTurn) return;
        e.preventDefault();
        this.game.endTurn();
        return;
      case 'ability_0':
        if (this.game.isAnimating) return;
        if (!this.game.state.turnSystem?.isPlayerTurn) return;
        this.game.actionSystem.useAbility(0);
        return;
      case 'ability_1':
        if (this.game.isAnimating) return;
        if (!this.game.state.turnSystem?.isPlayerTurn) return;
        this.game.actionSystem.useAbility(1);
        return;
      case 'ability_2':
        if (this.game.isAnimating) return;
        if (!this.game.state.turnSystem?.isPlayerTurn) return;
        this.game.actionSystem.useAbility(2);
        return;
      case 'shoot_up':
        this.tryShoot(e, 0, -1);
        return;
      case 'shoot_down':
        this.tryShoot(e, 0, 1);
        return;
      case 'shoot_left':
        this.tryShoot(e, -1, 0);
        return;
      case 'shoot_right':
        this.tryShoot(e, 1, 0);
        return;
      case 'item_0':
      case 'item_1':
      case 'item_2':
      case 'item_3':
      case 'item_4':
      case 'item_5':
        // Itens gastam o turno: bloqueia durante animações para não processar dois turnos.
        if (this.game.isAnimating) return;
        if (!this.game.state.turnSystem?.isPlayerTurn) return;
        this.game.actionSystem.useItem(Number(action.slice(5)));
        return;
    }
  };
}
