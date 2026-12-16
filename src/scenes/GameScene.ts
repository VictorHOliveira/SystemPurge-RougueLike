import Phaser from 'phaser';
import { Enemy } from '../entities/Enemy';
import { EnemyAI, type EnemyTurnHandlers } from '../systems/EnemyAI';
import { Player, totalXpForLevel } from '../entities/Player';
import { FOVSystem } from '../systems/FOV';
import { RenderSystem } from '../systems/RenderSystem';
import { CombatSystem } from '../systems/CombatSystem';
import { ProjectileSystem } from '../systems/ProjectileSystem';
import { ActionSystem } from '../systems/ActionSystem';
import { FloorGenerator } from '../systems/FloorGenerator';
import { GameState } from '../systems/GameState';
import { TurnSystem } from '../systems/TurnSystem';
import { MessageLog } from '../ui/MessageLog';
import { GameMap } from '../world/GameMap';
import { TileType } from '../data/tiles';
import { version } from '../../package.json';
import { trackEvent } from '../analytics';
import { sound } from '../audio/SoundManager';
import { MAP_W, MAP_H, TILE, TRAP_DETECT_RADIUS } from '../constants';
import { InputHandler } from './GameInput';
import { RegistryKeys } from '../RegistryKeys';
import { META_UPGRADES, CLASS_FLOOR_UNLOCK } from '../data/metaUpgrades';
import { loadMeta, saveMeta } from '../utils/metaSave';
import { PURCHASABLE_ABILITIES } from '../data/purchasableAbilities';
import { CLASSES, getClassById } from '../data/classes';
import { saveRun, saveCheckpoint, loadRunSave, loadCheckpoint, deleteRunSave, deleteCheckpoint, restorePlayerFromSave, restoreMapFromSave, restoreEnemyBleeds, restoreChests } from '../utils/runSave';
import type { EnemyTemplate } from '../data/enemies';
import { bgm } from '../audio/BGMPlayer';
import { COLORS } from '../theme';
import { showToast } from '../ui/Toast';
import { IS_DEMO } from '../edition';
import { unlockAchievement, addStat, setPresence, CLASS_ACHIEVEMENT, FLOOR_ACHIEVEMENTS } from '../systems/Achievements';
import { tr } from '../i18n';

export class GameScene extends Phaser.Scene {
  state!: GameState;
  renderSystem!: RenderSystem;
  combatSystem!: CombatSystem;
  projectileSystem!: ProjectileSystem;
  actionSystem!: ActionSystem;
  floorGenerator!: FloorGenerator;
  inputHandler!: InputHandler;

  isAnimating = false;
  tempMoveCooldown = 0;
  shootCooldown = 0;

  classId: string = 'limpador';


  init(data?: { classId?: string; loadFromSave?: boolean }) {
    if (data?.classId) this.classId = data.classId;
    if (data?.loadFromSave) this.data.set('loadFromSave', true);
  }

  constructor() {
    super('Game');
  }

  private onResume = () => {
    if (this.registry.get(RegistryKeys.restartPending)) {
      this.registry.set(RegistryKeys.restartPending, false);
      this.fullRestart();
    }
    this.inputHandler.initBindings();
    this.inputHandler.clearQueuedMove();
    this.renderSystem.applyCameraFollow();
    // Recompensas (ex.: +visão) podem ter mudado o campo de visão durante a pausa.
    this.renderSystem.redrawMap();
    this.renderSystem.syncEntitySprites();
    this.syncStaticRegistry();
    this.syncRegistry();
    this.checkProgressAchievements();
  };

  create() {
    this.state = {
      map: null as any,
      player: null as any,
      enemies: [],
      fov: null as any,
      turnSystem: null as any,
      messageLog: null as any,
      kills: 0,
      eliteKills: 0,
      chests: new Map(),
      bossRoomIdx: -1,
      minibossRoomIdx: -1,
      altarRoomIdx: -1,
      altarUsed: false,
      bossKilled: false,
      bossSeen: false,
      classId: this.classId,
      enemyBleeds: new Map(),
    };

    this.renderSystem = new RenderSystem(this, this.state);
    this.projectileSystem = new ProjectileSystem(this, this.state, {
      meleeAttack: (a, d, p, m) => this.combatSystem.meleeAttack(a, d, p, m),
      onAnimationStart: () => { this.isAnimating = true; },
      onAnimationEnd: () => { this.isAnimating = false; this.endTurn(); },
    });
    this.combatSystem = new CombatSystem(this, this.state, {
      onEnemyDeath: (enemy) => this.handleEnemyDeath(enemy),
      spawnParticles: (x, y, tint, c) => this.renderSystem.spawnParticles(x, y, tint, c),
      spawnFx: (x, y, key, size, duration) => this.renderSystem.spawnFx(x, y, key, size, duration),
      spawnEnemyProjectile: (fx, fy, tx, ty) => this.renderSystem.spawnEnemyProjectile(fx, fy, tx, ty),
      onPlayerDamaged: () => this.renderSystem.flashDamage(),
      enemyAt: (x, y) => this.projectileSystem.enemyAt(x, y),
    });
    this.actionSystem = new ActionSystem(this, this.state, {
      meleeAttack: (a, d, p, m) => this.combatSystem.meleeAttack(a, d, p, m),
      spawnParticles: (x, y, tint, c) => this.renderSystem.spawnParticles(x, y, tint, c),
      spawnFx: (x, y, key, size, duration) => this.renderSystem.spawnFx(x, y, key, size, duration),
      onEnemyDeath: (enemy) => this.handleEnemyDeath(enemy),
      getDirEnemy: (dx, dy) => this.projectileSystem.getDirEnemy(dx, dy),
      onAnimationStart: () => { this.isAnimating = true; },
      onAnimationEnd: () => { this.isAnimating = false; },
      onMapRevealed: () => this.renderSystem.markAllDirty(),
      endTurn: () => this.endTurn(),
      onBossRewardsComplete: () => {
        // Na demo as outras classes não são desbloqueadas.
        if (IS_DEMO) return;
        const meta = loadMeta();
        const floor = this.state.player.floor;
        let newUnlock: string | null = null;
        for (const [classId, reqFloor] of Object.entries(CLASS_FLOOR_UNLOCK)) {
          if (floor >= reqFloor && !meta.unlocks[classId]) {
            meta.unlocks[classId] = true;
            newUnlock = classId;
            if (CLASS_ACHIEVEMENT[classId]) unlockAchievement(CLASS_ACHIEVEMENT[classId]);
          }
        }
        if (newUnlock) {
          saveMeta(meta);
          this.scene.pause();
          this.scene.launch('ClassUnlock', { classId: newUnlock });
        }
      },
    });
    this.floorGenerator = new FloorGenerator(this, this.state);

    this.cameras.main.setViewport(0, 0, 640, 640);
    this.cameras.main.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);

    if (this.data.get('loadFromSave')) {
      if (!this.loadFromSave()) {
        this.generateFloor(true);
      }
    } else {
      const meta = loadMeta();
      const startFloor = meta.startFloor ?? 0;
      if (startFloor > 0) {
        delete meta.startFloor;
        saveMeta(meta);
      }
      this.generateFloor(true, startFloor);

      if (startFloor > 1) {
        this.state.player.addXp(totalXpForLevel(startFloor));
      }

      this.applyMetaUpgrades();
      this.loadActiveAbilities();
    }

    bgm.play('game');

    this.syncStaticRegistry();
    this.syncRegistry();

    this.inputHandler = new InputHandler(this);
    this.inputHandler.init();

    this.events.on('resume', this.onResume, this);
    this.events.on('shutdown', () => {
      this.renderSystem?.destroyAll();
      this.inputHandler?.destroy();
      this.events.off('resume', this.onResume, this);
    });

    this.scene.launch('HUD');
  }

  update(_time: number, delta: number) {
    if (this.shootCooldown > 0) this.shootCooldown -= delta;
    // O intervalo entre passos corre também durante a animação: assim, segurando a
    // seta, o próximo passo começa no mesmo frame em que o atual termina.
    if (this.tempMoveCooldown > 0) this.tempMoveCooldown -= delta;
    if (!this.state.player) return;
    this.renderSystem.followAttachments();
    if (this.isAnimating) return;
    this.inputHandler.handleMovement(delta);
  }

  endTurn() {
    const s = this.state;
    s.turnSystem.endPlayerTurn();

    this.combatSystem.processClassPressure();

    s.fov.compute(s.map, s.player.x, s.player.y, (x, y) => this.renderSystem.onTileVisibilityChange(x, y));
    this.detectNearbyTraps();
    this.markBossVisibleIfInSight(true);

    // Velocidade > 1×: algumas ações são "extras" e os inimigos não reagem a elas.
    if (s.player.consumeFreeAction()) {
      s.messageLog.add(tr`» Ação extra! Os processos inimigos não reagiram.`);
    } else {
      this.processEnemyAI();
      if (!s.player.isAlive) {
        this.handlePlayerDeath();
        return;
      }
    }
    this.rebuildSpatial();

    s.turnSystem.reset();

    s.player.processTurnEnd();
    if (!s.player.isAlive) {
      this.handlePlayerDeath();
      return;
    }

    this.renderSystem.redrawMap();
    this.renderSystem.syncEntitySprites();
    // A câmera não é mais recentralizada aqui: ela segue o sprite do jogador (startFollow).
    // Sincroniza o HUD no FIM do turno, depois do dano inimigo, sangramento e regeneração.
    this.syncRegistry();
    this.checkProgressAchievements();
  }

  /** Armadilhas ocultas próximas podem ser detectadas (chance maior com Blindagem de Trilha). */
  private detectNearbyTraps() {
    const { map, player, messageLog } = this.state;
    const chance = Math.min(0.9, 0.35 + 0.15 * (player.acquiredUpgrades.get('trap_resistance') ?? 0));
    for (let dy = -TRAP_DETECT_RADIUS; dy <= TRAP_DETECT_RADIUS; dy++) {
      for (let dx = -TRAP_DETECT_RADIUS; dx <= TRAP_DETECT_RADIUS; dx++) {
        const x = player.x + dx;
        const y = player.y + dy;
        if (!map.isInBounds(x, y) || map.tiles[y][x] !== TileType.TRAP) continue;
        if (Math.random() >= chance) continue;
        map.setTile(x, y, TileType.TRAP_REVEALED);
        this.renderSystem.markDirty(x, y);
        messageLog.add(tr`Armadilha de dados detectada por perto.`);
      }
    }
  }

  private markBossVisibleIfInSight(announce: boolean) {
    if (this.state.bossSeen) return;
    const boss = this.state.enemies.find(e => e.isAlive && e.textureKey === 'enemy_boss');
    if (!boss || !this.state.map.visible[boss.y]?.[boss.x]) return;
    this.state.bossSeen = true;
    if (announce) {
      sound.play('boss_appear');
      this.state.messageLog.add(tr`*** ROOTKIT À VISTA ***`);
      showToast(this, {
        title: tr`ROOTKIT À VISTA`,
        detail: tr`Chefe detectado no /system/${this.state.player.floor}`,
        color: COLORS.error,
      });
    }
    this.syncRegistry();
  }

  private handlePlayerDeath() {
    bgm.stop();
    sound.play('player_death');
    this.renderSystem.spawnParticles(this.state.player.x, this.state.player.y, 0xff4444, 12);
    this.renderSystem.spawnFx(this.state.player.x, this.state.player.y, 'fx_explosion', 64, 500);
    this.state.messageLog.add(tr`*** SISTEMA FALHOU ***`);
    trackEvent('player_death', { floor: this.state.player.floor, level: this.state.player.level, kills: this.state.kills });
    this.syncRegistry();
    this.renderSystem.syncEntitySprites();
    this.scene.pause();
    this.scene.launch('GameOver', {
      floor: this.state.player.floor,
      level: this.state.player.level,
      kills: this.state.kills,
      eliteKills: this.state.eliteKills,
      name: this.state.player.name,
      classId: this.state.classId,
      bossKilled: this.state.bossKilled,
      checkpointFloor: loadCheckpoint()?.player.floor ?? 0,
    });
  }

  /** Reconstrói as grades de lookup de inimigos usadas por projéteis e combate. */
  private rebuildSpatial() {
    this.projectileSystem.clearEnemyGrid();
    this.combatSystem.clearEnemyMap();
    const { enemies } = this.state;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.isAlive) continue;
      this.projectileSystem.setEnemy(e);
      this.combatSystem.addEnemy(e);
    }
  }


  private enemyAI = new EnemyAI(MAP_W, MAP_H);

  private enemyHandlers: EnemyTurnHandlers = {
    melee: (enemy) => this.combatSystem.meleeAttack(enemy, this.state.player),
    ranged: (enemy) => this.combatSystem.rangedAttack(enemy, this.state.player),
    arm: (enemy) => {
      this.state.messageLog.add(tr`${enemy.name} está criptografando tudo! Vai EXPLODIR no próximo turno.`);
      sound.play('boss_appear');
    },
    explode: (enemy) => {
      const player = this.state.player;
      // Explodiu sozinho: não conta como "desarmado" para a conquista.
      enemy.armed = false;
      this.combatSystem.suicideExplosion(enemy, player);
      if (player.isAlive && !enemy.isAlive) this.handleEnemyDeath(enemy);
    },
  };

  private processEnemyAI() {
    const { player, map, enemies, chests } = this.state;
    if (!player.isAlive) return;
    this.combatSystem.processEnemyBleeds();
    this.rebuildSpatial();
    this.enemyAI.runTurn(map, player, enemies, chests, this.enemyHandlers);
  }

  /** Abre o menu de pausa (tecla de pausa, Start do controle ou janela perdeu o foco). */
  openPauseMenu() {
    if (!this.scene.isActive()) return;
    this.scene.pause();
    this.scene.pause('HUD');
    this.scene.launch('Pause');
  }

  /** Demo: depois do último andar da demo mostra a tela de fim. */
  showDemoEnd() {
    this.scene.pause();
    this.scene.pause('HUD');
    this.scene.launch('DemoEnd');
  }

  private trackKillAchievements(enemy: Enemy) {
    unlockAchievement('ACH_FIRST_KILL');
    if (addStat('kills') >= 500) unlockAchievement('ACH_KILLS_500');
    if (enemy.isElite && addStat('elites') >= 10) unlockAchievement('ACH_ELITES_10');
    if (enemy.textureKey === 'enemy_boss') unlockAchievement('ACH_FIRST_BOSS');
    if (enemy.textureKey === 'enemy_miniboss') unlockAchievement('ACH_MINIBOSS');
    if (enemy.behavior === 'suicide' && enemy.armed) unlockAchievement('ACH_DEFUSE');
  }

  /** Conquistas que dependem do estado do jogador (nível, velocidade, andar). */
  private checkProgressAchievements() {
    const p = this.state.player;
    if (!p) return;
    if (p.level >= 15) unlockAchievement('ACH_LEVEL_15');
    if (p.moveSpeed >= 1.6 - 1e-6) unlockAchievement('ACH_OVERCLOCK');
    for (const [floor, id] of FLOOR_ACHIEVEMENTS) if (p.floor >= floor) unlockAchievement(id);
  }

  private handleEnemyDeath(enemy: Enemy) {
    this.state.kills++;
    this.trackKillAchievements(enemy);
    if (enemy.isElite) this.state.eliteKills++;
    const color = enemy.textureKey === 'enemy_boss' ? 0xffd700 : 0xff4444;
    this.renderSystem.spawnParticles(enemy.x, enemy.y, color, 8);
    this.renderSystem.spawnFx(enemy.x, enemy.y, 'fx_explosion', enemy.textureKey === 'enemy_boss' ? 64 : 48, 400);
    sound.play('enemy_death');
    this.state.messageLog.add(tr`${enemy.name} foi neutralizado.`);

    if (enemy.behavior === 'splitter') {
      this.floorGenerator.spawnFragments(enemy.x, enemy.y);
      this.renderSystem.syncEntitySprites();
    }

    if (enemy.textureKey === 'enemy_boss' && this.state.bossRoomIdx !== -1) {
      this.state.bossKilled = true;
      this.state.map.setTile(enemy.x, enemy.y, TileType.STAIRS_DOWN);
      this.renderSystem.markDirty(enemy.x, enemy.y);
      this.state.messageLog.add(tr`*** ACESSO AO PRÓXIMO DIRETÓRIO LIBERADO ***`);
      showToast(this, {
        title: tr`ACESSO LIBERADO`,
        detail: tr`A escada surgiu onde o rootkit caiu`,
        color: COLORS.accent,
      });
      trackEvent('boss_kill', { floor: this.state.player.floor, level: this.state.player.level });
      this.actionSystem.showBossRewards();
    }

    if (enemy.textureKey === 'enemy_miniboss' && this.state.minibossRoomIdx !== -1) {
      this.state.chests.set(`${enemy.x},${enemy.y}`, false);
      this.renderSystem.markDirty(enemy.x, enemy.y);
      this.state.messageLog.add(tr`Um baú de tesouro aparece!`);
    }

    const leveled = this.state.player.addXp(enemy.xpValue);
    if (leveled) {
      sound.play('level_up');
      this.renderSystem.spawnFx(this.state.player.x, this.state.player.y, 'fx_levelup', 48, 600);
      this.state.messageLog.add(tr`*** SISTEMA ATUALIZADO para v${this.state.player.level} ***`);
      showToast(this, {
        title: tr`NÍVEL ${this.state.player.level}`,
        detail: tr`Recompensa por subir de nível`,
        color: COLORS.warning,
      });
      trackEvent('level_up', { new_level: this.state.player.level, floor: this.state.player.floor, kills: this.state.kills });
      this.actionSystem.showRewardChoices('level');
    }
  }

  private loadFromSave(): boolean {
    const data = loadRunSave();
    if (!data || data.version !== version) {
      deleteRunSave();
      return false;
    }

    this.renderSystem.destroyAll();

    Enemy.resetId();

    const map = new GameMap(MAP_W, MAP_H);
    restoreMapFromSave(data, map);

    this.state.map = map;
    this.state.kills = data.game.kills;
    this.state.eliteKills = data.game.eliteKills ?? 0;
    this.state.chests = restoreChests(data);
    this.state.bossRoomIdx = data.game.bossRoomIdx;
    this.state.minibossRoomIdx = data.game.minibossRoomIdx;
    this.state.altarRoomIdx = data.game.altarRoomIdx;
    this.state.altarUsed = data.game.altarUsed;
    this.state.bossKilled = data.game.bossKilled;
    this.state.bossSeen = data.game.bossSeen ?? false;
    this.state.classId = data.player.classId;
    this.classId = data.player.classId;

    const classDef = getClassById(data.player.classId);
    const p = new Player(classDef, data.player.x, data.player.y);
    restorePlayerFromSave(data, p);
    this.state.player = p;

    this.state.enemies = [];
    for (const eData of data.enemies) {
      const template: EnemyTemplate = {
        name: eData.name,
        hp: eData.maxHp,
        attack: eData.attack,
        defense: eData.defense,
        color: 0xffffff,
        textureKey: eData.textureKey,
        behavior: eData.behavior,
        minFloor: 1,
        splitOnDeath: eData.splitOnDeath,
        rangedRange: eData.rangedRange,
        fleeDistance: eData.fleeDistance,
        speed: eData.speed,
        tint: eData.tint,
      };
      const e = new Enemy(template, eData.x, eData.y);
      e.armed = eData.armed ?? false;
      e.alertTurns = eData.alertTurns ?? 0;
      e.energy = eData.energy ?? 0;
      e.hp = eData.hp;
      e.maxHp = eData.maxHp;
      e.isElite = eData.isElite;
      e.skipNextTurn = eData.skipNextTurn;
      e.xpValue = eData.xpValue;
      this.state.enemies.push(e);
    }

    this.state.fov = new FOVSystem(p.effectiveFov);
    this.state.turnSystem = new TurnSystem();
    this.state.messageLog = new MessageLog();
    for (const msg of data.game.messages) {
      this.state.messageLog.messages.push(msg);
    }

    this.state.enemyBleeds = restoreEnemyBleeds(data, this.state.enemies);

    this.renderSystem.createRenderObjects(p.classDef.textureKey);
    this.renderSystem.createEnemySprites();
    this.state.fov.setListener((x, y) => this.renderSystem.onTileVisibilityChange(x, y));
    this.renderSystem.setBossFloorTheme(this.state.bossRoomIdx !== -1);

    this.state.fov.compute(this.state.map, p.x, p.y, (x, y) => this.renderSystem.onTileVisibilityChange(x, y));

    this.loadActiveAbilities();

    for (let i = 0; i < Math.min(data.player.cooldowns.length, p.cooldowns.length); i++) {
      p.cooldowns[i] = data.player.cooldowns[i];
    }

    this.projectileSystem.syncClassMode();
    this.rebuildSpatial();
    this.renderSystem.markAllDirty();
    this.renderSystem.redrawMap();
    this.renderSystem.syncEntitySprites();
    this.renderSystem.centerOnPlayer();

    this.isAnimating = false;
    return true;
  }

  generateFloor(forceNewPlayer: boolean = false, startFloor: number = 0) {
    this.tempMoveCooldown = 0;
    this.inputHandler?.clearQueuedMove();
    this.shootCooldown = 0;
    this.renderSystem.destroyAll();
    this.floorGenerator.generateFloor(forceNewPlayer, startFloor);
    this.renderSystem.createRenderObjects(this.state.player.classDef.textureKey);
    this.renderSystem.createEnemySprites();
    this.renderSystem.setBossFloorTheme(this.state.bossRoomIdx !== -1);
    this.state.fov.setListener((x, y) => this.renderSystem.onTileVisibilityChange(x, y));
    this.projectileSystem.syncClassMode();
    this.rebuildSpatial();
    this.renderSystem.markAllDirty();
    this.renderSystem.redrawMap();
    this.renderSystem.syncEntitySprites();
    this.renderSystem.centerOnPlayer();
    this.markBossVisibleIfInSight(false);

    if (this.state.player.floor > 1) {
      sound.play('stairs_down');
      this.state.messageLog.add(tr`--- /system/dir_${this.state.player.floor} ---`);
      const isBossFloor = this.state.bossRoomIdx !== -1;
      if (isBossFloor) {
        sound.play('boss_appear');
        this.state.messageLog.add(tr`*** ALERTA: ROOTKIT DETECTADO ***`);
        bgm.play('boss');
      }
      showToast(this, {
        title: tr`ANDAR ${this.state.player.floor}`,
        detail: isBossFloor ? tr`ROOTKIT DETECTADO` : tr`Novo diretório carregado`,
        color: isBossFloor ? COLORS.error : COLORS.subtitle,
      });
      trackEvent('floor_reach', { floor: this.state.player.floor, level: this.state.player.level });
    } else {
      this.state.messageLog.add(tr`SYSTEM KNIGHTS v${version} — Kernel inicializado.`);
    }

    saveRun(this.state);
    if (this.state.player.floor % 5 === 0) {
      saveCheckpoint(this.state);
      showToast(this, {
        title: tr`CHECKPOINT ${this.state.player.floor}`,
        detail: tr`Progresso salvo neste diretório`,
        color: COLORS.accent,
      });
    }

    // Ao descer a escada o HUD precisa refletir o novo andar imediatamente.
    this.syncStaticRegistry();
    this.syncRegistry();
    this.checkProgressAchievements();
    const className = getClassById(this.state.classId)?.name ?? this.state.classId;
    setPresence(`Andar ${this.state.player.floor} · ${className}`, '#InRun', {
      floor: String(this.state.player.floor),
      playerclass: className,
    });
    this.isAnimating = false;
  }

  private applyMetaUpgrades() {
    const meta = loadMeta();
    for (const def of META_UPGRADES) {
      const lvl = meta.upgrades[def.id] ?? 0;
      if (lvl > 0) def.apply(this.state.player, lvl);
    }
  }

  private fullRestart() {
    deleteCheckpoint();
    this.tempMoveCooldown = 0;
    this.shootCooldown = 0;
    this.isAnimating = false;
    this.state.enemyBleeds.clear();
    this.state.kills = 0;
    this.state.eliteKills = 0;
    this.state.chests.clear();
    this.state.altarUsed = false;
    this.state.bossKilled = false;
    this.generateFloor(true);
    this.applyMetaUpgrades();
    this.loadActiveAbilities();
  }

  private loadActiveAbilities() {
    const meta = loadMeta();
    if (!meta.activeAbilities) return;
    const p = this.state.player;
    const originalClass = CLASSES.find(c => c.id === this.classId)!;
    p.classDef = { ...originalClass, abilities: [...originalClass.abilities] };
    p.cooldowns = p.classDef.abilities.map(() => 0);
    const list = this.classId === 'daemon'
      ? meta.activeAbilities.slice(0, 1)
      : meta.activeAbilities;
    for (const abilId of list) {
      const purchAbil = PURCHASABLE_ABILITIES.find(a => a.id === abilId);
      if (purchAbil) {
        p.classDef.abilities.push(purchAbil);
        p.cooldowns.push(0);
      }
    }
  }

  private hudVersion = 0;

  private setIfChanged<T>(key: string, value: T): void {
    const prev = this.registry.get(key) as T;
    if (prev === value) return;
    if (Array.isArray(prev) && Array.isArray(value)) {
      if (prev.length === value.length) {
        let same = true;
        for (let i = 0; i < prev.length; i++) {
          if (prev[i] !== value[i]) { same = false; break; }
        }
        if (same) return;
      }
    }
    this.registry.set(key, value);
  }

  private syncStaticRegistry() {
    const p = this.state.player!;
    const R = RegistryKeys;
    this.setIfChanged(R.name, p.name);
    this.setIfChanged(R.baseFov, p.classDef.fov);
    this.setIfChanged(R.baseMoveSpeed, p.classDef.moveSpeed);
    this.setIfChanged(R.upgrades, p.acquiredUpgrades);
    this.setIfChanged(R.inventory, p.inventory);
    this.setIfChanged(R.unlockedSlots, p.unlockedSlots);
    this.setIfChanged(R.classId, this.classId);
    this.setIfChanged(R.abilities, p.classDef.abilities);
  }

  private syncRegistry() {
    const p = this.state.player!;
    const R = RegistryKeys;
    this.setIfChanged(R.hp, p.hp);
    this.setIfChanged(R.maxHp, p.maxHp);
    this.setIfChanged(R.level, p.level);
    this.setIfChanged(R.floor, p.floor);
    this.setIfChanged(R.attack, p.attack);
    this.setIfChanged(R.defense, p.defense);
    this.setIfChanged(R.xp, p.xp);
    this.setIfChanged(R.xpNext, p.xpToNext);
    this.setIfChanged(R.kills, this.state.kills);
    this.setIfChanged(R.bleedTicks, p.bleedTicks);
    this.setIfChanged(R.defenseBuff, p.defenseBuffCharges);
    this.setIfChanged(R.tempAtkBonus, p.tempAtkBonus);
    this.setIfChanged(R.tempAtkMultiplier, p.tempAtkMultiplier);
    this.setIfChanged(R.tempAtkCharges, p.tempAtkCharges);
    this.setIfChanged(R.tempDefBonus, p.tempDefBonus);
    this.setIfChanged(R.shieldCharges, p.shieldCharges);
    this.setIfChanged(R.bonusFov, p.bonusFov);
    this.setIfChanged(R.hasFatalGuard, p.hasFatalGuard);
    this.setIfChanged(R.hasDodge, p.hasDodge);
    this.setIfChanged(R.hasRegen, p.hasRegen);
    this.setIfChanged(R.reflectBuff, p.reflectBuffCharges);
    this.setIfChanged(R.cooldownReduction, p.cooldownReduction);
    this.setIfChanged(R.currentMoveSpeed, p.moveSpeed);
    this.setIfChanged(R.cooldowns, p.cooldowns);
    const boss = this.state.enemies.find(e => e.isAlive && e.textureKey === 'enemy_boss');
    this.setIfChanged(R.bossAlive, !!boss);
    this.setIfChanged(R.bossVisible, !!(boss && this.state.map.visible[boss.y]?.[boss.x]));
    const msgs = this.state.messageLog?.getLast(10) ?? [];
    this.setIfChanged(R.messages, msgs);
    this.hudVersion++;
    this.setIfChanged(R.hud, this.hudVersion);
  }
}
