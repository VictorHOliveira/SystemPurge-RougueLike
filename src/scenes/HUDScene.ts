import Phaser from 'phaser';
import { addImage, hasTex, setTex } from '../assets';
import { version } from '../../package.json';
import { ALL_ITEMS } from '../data/items';
import { CLASSES } from '../data/classes';
import { ALL_UPGRADES } from '../data/upgrades';
import { loadBindings, type Bindings, type GameAction } from '../data/keybindings';
import { inputLabel, padName } from '../input/glyphs';
import { getInputMode, onInputModeChange } from '../input/inputMode';
import { RegistryKeys } from '../RegistryKeys';
import { FONT, COLORS, FONT_SIZES } from '../theme';
import { tr } from '../i18n';

const HUD_X = 648;
const PANEL_W = 358;
const RIGHT = 1006;
const LOW_HP_ENTER = 0.3;
const LOW_HP_EXIT = 0.4;

const ITEM_NAMES: Record<string, string> = {};
const ITEM_ICONS: Record<string, string> = {};
for (const item of ALL_ITEMS) {
  ITEM_NAMES[item.id] = `${item.name}`;
  ITEM_ICONS[item.id] = item.icon;
}

const CLASS_NAMES: Record<string, string> = {};
for (const c of CLASSES) {
  CLASS_NAMES[c.id] = c.name;
}

const UPGRADE_LOOKUP: Record<string, string> = {};
for (const u of ALL_UPGRADES) {
  UPGRADE_LOOKUP[u.id] = u.name;
}

export class HUDScene extends Phaser.Scene {
  private panel1!: Phaser.GameObjects.Graphics;
  private panel2!: Phaser.GameObjects.Graphics;
  private panel3!: Phaser.GameObjects.Graphics;
  private panel4!: Phaser.GameObjects.Graphics;
  private panel5!: Phaser.GameObjects.Graphics;

  private headerText!: Phaser.GameObjects.Text;
  private classText!: Phaser.GameObjects.Text;
  private hpBarFill!: Phaser.GameObjects.Graphics;
  private hpBarBg!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private xpBarFill!: Phaser.GameObjects.Graphics;
  private xpBarBg!: Phaser.GameObjects.Graphics;
  private xpText!: Phaser.GameObjects.Text;
  private statsText!: Phaser.GameObjects.Text;
  private statusIcons: Phaser.GameObjects.Image[] = [];

  private abilTexts: Phaser.GameObjects.Text[] = [];
  private abilDescTexts: Phaser.GameObjects.Text[] = [];
  private abilIcons: Phaser.GameObjects.Image[] = [];
  private abilTitle!: Phaser.GameObjects.Text;
  private invTexts: Phaser.GameObjects.Text[] = [];
  private invIcons: Phaser.GameObjects.Image[] = [];
  private itemTitle!: Phaser.GameObjects.Text;

  private upgradeTitle!: Phaser.GameObjects.Text;
  private upgradeText!: Phaser.GameObjects.Text;

  private logHeader!: Phaser.GameObjects.Text;
  private messageTexts: Phaser.GameObjects.Text[] = [];

  private footerText!: Phaser.GameObjects.Text;
  private lastHudVersion = -1;
  /** Teclas em cache: só são relidas do localStorage quando o HUD volta de uma pausa. */
  private bindings!: Bindings;
  // Assinaturas do conteúdo de cada painel: só redesenha o que realmente mudou.
  private sigAbilities = '';
  private sigUpgrades = '';
  private sigLog = '';
  private sigFooter = '';

  private onResume = () => {
    this.bindings = loadBindings();
    this.lastHudVersion = -1;
    this.sigAbilities = '';
    this.sigFooter = '';
  };
  private lowHpActive = false;
  private lowHpTween?: Phaser.Tweens.Tween;

  constructor() {
    super('HUD');
  }

  create() {
    this.bindings = loadBindings();
    this.lastHudVersion = -1;
    this.sigAbilities = '';
    this.sigUpgrades = '';
    this.sigLog = '';
    this.sigFooter = '';
    this.events.off('resume', this.onResume, this);
    this.events.off('wake', this.onResume, this);
    this.events.on('resume', this.onResume, this);
    this.events.on('wake', this.onResume, this);
    // Trocou entre teclado e controle: redesenha os rótulos de teclas/botões.
    const offMode = onInputModeChange(() => {
      this.sigAbilities = '';
      this.sigFooter = '';
      this.lastHudVersion = -1;
    });
    this.events.once('shutdown', offMode);
    this.lowHpActive = false;
    this.lowHpTween = undefined;
    this.abilTexts = [];
    this.abilDescTexts = [];
    this.abilIcons = [];
    this.invTexts = [];
    this.invIcons = [];
    this.statusIcons = [];
    this.messageTexts = [];

    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a18);
    bg.fillRect(640, 0, 384, 640);

    const vert = this.add.graphics();
    vert.lineStyle(1, 0x1a2a3a);
    vert.lineBetween(640, 0, 640, 640);

    this.addPanelFrame(6, 100);
    this.addPanelFrame(112, 160);
    this.addPanelFrame(278, 190);
    this.addPanelFrame(474, 130);

    this.panel1 = this.add.graphics();
    this.panel2 = this.add.graphics();
    this.panel3 = this.add.graphics();
    this.panel4 = this.add.graphics();
    this.panel5 = this.add.graphics();

    this.buildPanel1();
    this.buildPanel2();
    this.buildPanel3();
    this.buildPanel4();
    this.buildPanel5();
    this.buildFooter();
  }

  private addPanelFrame(y: number, h: number) {
    if (!hasTex(this, 'ui_panel_frame')) return;
    const b = 3;
    addImage(this, HUD_X + 4 + (PANEL_W - 8) / 2, y + h / 2, 'ui_panel_frame')
      .setDisplaySize(PANEL_W - 8 + b * 2, h + b * 2);
  }

  private panelRect(g: Phaser.GameObjects.Graphics, y: number, h: number) {
    g.fillStyle(0x0a1a18, 1);
    g.fillRoundedRect(HUD_X + 4, y, PANEL_W - 8, h, 4);
    g.lineStyle(1, 0x2a4a3a);
    g.strokeRoundedRect(HUD_X + 4, y, PANEL_W - 8, h, 4);
  }

  private buildPanel1() {
    const y = 6;
    const h = 100;
    this.panelRect(this.panel1, y, h);

    const cx = HUD_X + 14;

    this.headerText = this.add.text(cx, y + 8, '', {
      fontFamily: FONT,
      fontSize: FONT_SIZES.header,
      color: COLORS.accent,
      fontStyle: 'bold',
    });

    this.classText = this.add.text(cx, y + 26, '', {
      fontFamily: FONT,
      fontSize: FONT_SIZES.subtitle,
      color: COLORS.subtitle,
    });

    this.hpBarBg = this.add.graphics();
    this.hpBarBg.fillStyle(0x1a1a2e);
    this.hpBarBg.fillRoundedRect(cx, y + 44, PANEL_W - 28, 14, 2);
    this.hpBarBg.lineStyle(1, 0x2a3a4a);
    this.hpBarBg.strokeRoundedRect(cx, y + 44, PANEL_W - 28, 14, 2);

    this.hpBarFill = this.add.graphics();

    this.hpText = this.add.text(cx + (PANEL_W - 28) / 2, y + 51, '', {
      fontFamily: FONT,
      fontSize: FONT_SIZES.hpText,
      color: COLORS.white,
      fontStyle: 'bold',
    }).setOrigin(0.5, 0.5);

    this.xpBarBg = this.add.graphics();
    this.xpBarBg.fillStyle(0x1a2a4e);
    this.xpBarBg.fillRoundedRect(cx, y + 60, PANEL_W - 28, 8, 2);
    this.xpBarBg.lineStyle(1, 0x2a3a4a);
    this.xpBarBg.strokeRoundedRect(cx, y + 60, PANEL_W - 28, 8, 2);

    this.xpBarFill = this.add.graphics();

    this.xpText = this.add.text(cx + (PANEL_W - 28) / 2, y + 60, '', {
      fontFamily: FONT,
      fontSize: FONT_SIZES.xpText,
      color: COLORS.white,
    }).setOrigin(0.5, 0);

    this.statsText = this.add.text(cx, y + 76, '', {
      fontFamily: FONT,
      fontSize: FONT_SIZES.stats,
      color: COLORS.subtitleText,
    });

    const statusKeys = [
      'status_bleed', 'status_crypto', 'status_boot', 'status_dodge',
      'status_regen', 'status_overclock', 'status_defrag', 'status_reflect',
    ];
    this.statusIcons = statusKeys.map((key, i) =>
      addImage(this, 780 + i * 18, y + 80, key).setDisplaySize(14, 14).setVisible(false),
    );
  }

  private buildPanel2() {
    const p2y = 112;
    const p2h = 160;
    this.panelRect(this.panel2, p2y, p2h);
    this.panel2.lineStyle(1, 0x1a3a2a);
    this.panel2.lineBetween(817, p2y + 4, 817, p2y + p2h - 4);

    const cx = HUD_X + 14;

    this.abilTitle = this.add.text(cx, p2y + 4, tr`› HABILIDADES`, {
      fontFamily: FONT,
      fontSize: FONT_SIZES.panelTitle,
      color: COLORS.lightText,
    });

    const maxAbilityWidth = 817 - cx - 4;
    for (let i = 0; i < 3; i++) {
      this.abilIcons.push(addImage(this, cx, 0, 'ability_varredura').setDisplaySize(16, 16).setVisible(false));
      this.abilTexts.push(this.add.text(cx + 18, 0, '', {
        fontFamily: FONT,
        fontSize: FONT_SIZES.ability,
        color: COLORS.subtitle,
        wordWrap: { width: maxAbilityWidth - 18, useAdvancedWrap: true },
      }));
      this.abilDescTexts.push(this.add.text(cx + 24, 0, '', {
        fontFamily: FONT,
        fontSize: FONT_SIZES.subtitle,
        color: COLORS.muted,
        wordWrap: { width: maxAbilityWidth - 24, useAdvancedWrap: true },
      }));
    }

    this.itemTitle = this.add.text(825, p2y + 4, tr`ITENS`, {
      fontFamily: FONT,
      fontSize: FONT_SIZES.panelTitle,
      color: COLORS.lightText,
    });

    const maxItemWidth = RIGHT - 825 - 4;
    for (let i = 0; i < 6; i++) {
      this.invIcons.push(addImage(this, 827, 0, 'item_health_patch').setDisplaySize(16, 16).setVisible(false));
      this.invTexts.push(this.add.text(825 + 18, 0, '', {
        fontFamily: FONT,
        fontSize: FONT_SIZES.ability,
        color: COLORS.gold,
        wordWrap: { width: maxItemWidth - 18, useAdvancedWrap: true },
      }));
    }
  }

  private buildPanel3() {
    const p3y = 278;
    const p3h = 190;
    this.panelRect(this.panel3, p3y, p3h);

    this.upgradeTitle = this.add.text(HUD_X + 14, p3y + 4, tr`› MELHORIAS`, {
      fontFamily: FONT,
      fontSize: FONT_SIZES.panelTitle,
      color: COLORS.lightText,
    });

    this.upgradeText = this.add.text(HUD_X + 18, p3y + 22, '', {
      fontFamily: FONT,
      fontSize: FONT_SIZES.upgrade,
      color: COLORS.muted,
      lineSpacing: 2,
    });
  }

  private buildPanel4() {
    const p4y = 474;
    const p4h = 130;
    this.panelRect(this.panel4, p4y, p4h);

    this.logHeader = this.add.text(HUD_X + 14, p4y + 4, tr`› LOG DO SISTEMA`, {
      fontFamily: FONT,
      fontSize: FONT_SIZES.panelTitle,
      color: COLORS.lightText,
    });

    for (let i = 0; i < 8; i++) {
      this.messageTexts.push(this.add.text(HUD_X + 14, 0, '', {
        fontFamily: FONT,
        fontSize: FONT_SIZES.log,
        color: COLORS.muted,
      }));
    }
  }

  private buildPanel5() {
    // unused - kept for structure parity
  }

  private buildFooter() {
    this.footerText = this.add.text(HUD_X + 14, 616, '', {
      fontFamily: FONT,
      fontSize: FONT_SIZES.footer,
      color: COLORS.dimBorder,
    });
  }

  // As palavras-chave também passam pela tradução (tr) para colorir o log em qualquer idioma.
  private messageColor(msg: string): string {
    if (msg.includes('***') || msg.includes(tr`ATUALIZADO`)) return COLORS.warning;
    if (msg.includes(tr`FALHOU`)) return COLORS.error;
    if ((msg.includes(tr`acerta`) || msg.includes(tr`EXPLODE`)) && msg.includes(tr`dano`)) return COLORS.logDano;
    if (msg.includes(tr`Armadilha de dados`)) return COLORS.logDano;
    if (msg.includes(tr`neutralizado`)) return COLORS.logMorte;
    if (msg.includes('---') || msg.includes(tr`Acessando`) || msg.includes(tr`SYSTEM KNIGHTS`) || msg.includes(tr`Kernel`)) return COLORS.logSistema;
    return COLORS.muted;
  }

  update() {
    const R = RegistryKeys;
    const hudVer = (this.registry.get(R.hud) as number) ?? 0;
    if (hudVer === this.lastHudVersion) return;
    this.lastHudVersion = hudVer;

    const hp = (this.registry.get(R.hp) as number) ?? 0;
    const maxHp = (this.registry.get(R.maxHp) as number) ?? 1;
    const level = (this.registry.get(R.level) as number) ?? 1;
    const floor = (this.registry.get(R.floor) as number) ?? 1;
    const atk = (this.registry.get(R.attack) as number) ?? 0;
    const def = (this.registry.get(R.defense) as number) ?? 0;
    const tempAtk = (this.registry.get(R.tempAtkBonus) as number) ?? 0;
    const tempAtkMultiplier = (this.registry.get(R.tempAtkMultiplier) as number) ?? 1;
    const tempAtkCharges = (this.registry.get(R.tempAtkCharges) as number) ?? 0;
    const shieldCharges = (this.registry.get(R.shieldCharges) as number) ?? 0;
    const effectiveAtk = Math.floor((atk + tempAtk) * tempAtkMultiplier);
    const xp = (this.registry.get(R.xp) as number) ?? 0;
    const xpN = (this.registry.get(R.xpNext) as number) ?? 1;
    const kills = (this.registry.get(R.kills) as number) ?? 0;
    const name = (this.registry.get(R.name) as string) ?? 'process.exe';
    const msgs = (this.registry.get(R.messages) as string[]) ?? [];
    const inventory = (this.registry.get(R.inventory) as (string | null)[]) ?? [null, null, null, null, null, null];
    const unlockedSlots = (this.registry.get(R.unlockedSlots) as number) ?? 2;
    const classId = (this.registry.get(R.classId) as string) ?? 'limpador';
    const cooldowns = (this.registry.get(R.cooldowns) as number[]) ?? [];
    const abilities = (this.registry.get(R.abilities) as {
      id: string; name: string; cooldown: number; type: string;
      description?: string; damage?: number; duration?: number; icon?: string;
    }[]) ?? [];
    const bleedTicks = (this.registry.get(R.bleedTicks) as number) ?? 0;
    const defenseBuff = (this.registry.get(R.defenseBuff) as number) ?? 0;
    const upgradesMap = (this.registry.get(R.upgrades) as Map<string, number>) ?? new Map();
    const hasFatalGuard = (this.registry.get(R.hasFatalGuard) as boolean) ?? false;
    const hasDodge = (this.registry.get(R.hasDodge) as boolean) ?? false;
    const hasRegen = (this.registry.get(R.hasRegen) as boolean) ?? false;
    const reflectBuff = (this.registry.get(R.reflectBuff) as number) ?? 0;
    const baseFov = (this.registry.get(R.baseFov) as number) ?? 8;
    const bonusFov = (this.registry.get(R.bonusFov) as number) ?? 0;
    const moveSpeed = (this.registry.get(R.currentMoveSpeed) as number) ?? 1;
    const bossAlive = (this.registry.get(R.bossAlive) as boolean) ?? false;
    const bossVisible = (this.registry.get(R.bossVisible) as boolean) ?? false;

    const className = CLASS_NAMES[classId] ?? classId;
    const b = this.bindings;

    this.updatePanel1({ name, level, floor, className, bleedTicks, defenseBuff, hasFatalGuard, hasDodge, hasRegen, reflectBuff, tempAtk, tempAtkMultiplier, tempAtkCharges, shieldCharges, tempDef: (this.registry.get(R.tempDefBonus) as number) ?? 0, hp, maxHp, xp, xpN, kills, atk, def, baseFov, bonusFov, moveSpeed, bossAlive, bossVisible });

    const abilKey0 = inputLabel('ability_0', b);
    const abilKey1 = inputLabel('ability_1', b);
    const abilKey2 = inputLabel('ability_2', b);
    this.updatePanel2_3(abilities, cooldowns, inventory, unlockedSlots, effectiveAtk, hp, maxHp, [abilKey0, abilKey1, abilKey2], b);
    this.updatePanel4(upgradesMap);
    this.updatePanel5(msgs);
    this.updateFooter(b);
  }

  private updatePanel1(data: { name: string; level: number; floor: number; className: string; bleedTicks: number; defenseBuff: number; hasFatalGuard: boolean; hasDodge: boolean; hasRegen: boolean; reflectBuff: number; tempAtk: number; tempAtkMultiplier: number; tempAtkCharges: number; shieldCharges: number; tempDef: number; hp: number; maxHp: number; xp: number; xpN: number; kills: number; atk: number; def: number; baseFov: number; bonusFov: number; moveSpeed: number; bossAlive: boolean; bossVisible: boolean }) {
    this.headerText.setText(data.name);
    let classLine = tr`Nv ${data.level}  \u2502  /system/${data.floor}  \u2502  ${data.className}`;
    if (data.bleedTicks > 0) classLine += tr`   ▸ SANGRA`;
    if (data.defenseBuff > 0) classLine += tr`   ▸ CRIPTO`;
    if (data.tempAtkMultiplier > 1) classLine += tr`   \u25b8 ATQ x${data.tempAtkMultiplier} (${data.tempAtkCharges})`;
    if (data.shieldCharges > 0) classLine += tr`   \u25b8 BARREIRA ${data.shieldCharges}`;
    if (data.hasFatalGuard) classLine += tr`   ▸ BOOT`;
    if (data.bossAlive) classLine += data.bossVisible ? tr`   ▸ BOSS À VISTA` : tr`   ▸ BOSS`;
    this.classText.setText(classLine);

    const y = 6;
    const barW = PANEL_W - 28;
    const hpPct = Math.max(0, Math.min(1, data.hp / data.maxHp));
    if (this.lowHpActive && hpPct >= LOW_HP_EXIT) {
      this.lowHpActive = false;
      this.lowHpTween?.stop();
      this.lowHpTween = undefined;
      this.hpBarFill.setAlpha(1);
      this.hpText.setAlpha(1);
    } else if (!this.lowHpActive && hpPct <= LOW_HP_ENTER) {
      this.lowHpActive = true;
      this.lowHpTween = this.tweens.add({
        targets: [this.hpBarFill, this.hpText],
        alpha: 0.4,
        duration: 350,
        yoyo: true,
        repeat: -1,
      });
    }
    this.hpBarFill.clear();
    if (hpPct > 0) {
      this.hpBarFill.fillStyle(this.lowHpActive ? 0xff4444 : 0x00ff88);
      this.hpBarFill.fillRect(HUD_X + 15, y + 45, Math.floor((barW - 2) * hpPct), 12);
    }
    this.hpText.setText(this.lowHpActive ? tr`${data.hp}/${data.maxHp}  \u25b8 VIDA CR\u00cdTICA` : `${data.hp}/${data.maxHp}`);
    this.hpText.setColor(this.lowHpActive ? '#ff6644' : '#ffffff');

    const xpPct = Math.max(0, Math.min(1, data.xp / data.xpN));
    this.xpBarFill.clear();
    if (xpPct > 0) {
      this.xpBarFill.fillStyle(0x4488ff);
      this.xpBarFill.fillRect(HUD_X + 15, y + 61, Math.floor((barW - 2) * xpPct), 6);
    }
    this.xpText.setText(tr`XP ${data.xp}/${data.xpN}`);
    const effectiveAtk = Math.floor((data.atk + data.tempAtk) * data.tempAtkMultiplier);
    this.statsText.setText(tr`ATQ ${effectiveAtk}  DEF ${data.def}  VIS ${data.baseFov + data.bonusFov}  VEL ${data.moveSpeed.toFixed(1)}x  ABATES ${data.kills}`);
    this.statusIcons[0].setVisible(data.bleedTicks > 0);
    this.statusIcons[1].setVisible(data.defenseBuff > 0);
    this.statusIcons[2].setVisible(data.hasFatalGuard);
    this.statusIcons[3].setVisible(data.hasDodge);
    this.statusIcons[4].setVisible(data.hasRegen);
    this.statusIcons[5].setVisible(data.tempAtk > 0 || data.tempAtkMultiplier > 1);
    this.statusIcons[6].setVisible(data.tempDef > 0 || data.shieldCharges > 0);
    this.statusIcons[7].setVisible(data.reflectBuff > 0);
  }

  private updatePanel2_3(
    abilities: { id: string; name: string; cooldown: number; type: string; description?: string; damage?: number; duration?: number; icon?: string }[],
    cooldowns: number[],
    inventory: (string | null)[],
    unlockedSlots: number,
    effectiveAtk: number,
    hp: number,
    maxHp: number,
    abilKeys: string[],
    b: Bindings,
  ) {
    const p2y = 112;
    const sig = `${abilities.map(a => a.id).join(',')}|${cooldowns.join(',')}|${inventory.join(',')}|${unlockedSlots}|${effectiveAtk}|${hp}|${maxHp}|${abilKeys.join(',')}`;
    if (sig === this.sigAbilities) return;
    this.sigAbilities = sig;

    const abilX = HUD_X + 14;
    let curY = p2y + 22;

    for (let i = 0; i < 3; i++) {
      if (i < abilities.length) {
        const a = abilities[i];
        const cd = cooldowns[i] ?? 0;
        const ready = cd === 0;
        const key = abilKeys[i];
        const displayKey_ = ready ? key : `${cd}`;
        this.abilTexts[i].setText(`[${displayKey_}] ${a.name}`);
        this.abilTexts[i].setColor(ready ? COLORS.abilityReady : COLORS.abilityCd);
        this.abilTexts[i].setPosition(abilX + 18, curY);
        this.abilTexts[i].setVisible(true);
        if (a.icon) {
          setTex(this.abilIcons[i], a.icon);
          this.abilIcons[i].setPosition(abilX, curY + 1);
          this.abilIcons[i].setVisible(true);
        } else {
          this.abilIcons[i].setVisible(false);
        }
        curY += this.abilTexts[i].height + 1;

        const statsStr = this.abilityStats(a, effectiveAtk, hp, maxHp);
        this.abilDescTexts[i].setText(`\u2192 ${statsStr}`);
        this.abilDescTexts[i].setPosition(abilX + 24, curY);
        this.abilDescTexts[i].setVisible(true);
        curY += 16;
      } else {
        this.abilTexts[i].setVisible(false);
        this.abilDescTexts[i].setVisible(false);
        this.abilIcons[i].setVisible(false);
      }
    }

    const itemX = 825;
    curY = p2y + 22;
    for (let i = 0; i < 6; i++) {
      const key = inputLabel(`item_${i}` as GameAction, b);
      const locked = i >= unlockedSlots;
      if (locked) {
        this.invTexts[i].setText(`[${key}]  \u{1F512}`);
        this.invTexts[i].setColor(COLORS.error);
        this.invIcons[i].setVisible(false);
      } else {
        const id = inventory[i];
        const txt = id && ITEM_NAMES[id] ? `[${key}]  ${ITEM_NAMES[id]}` : `[${key}]  ---`;
        this.invTexts[i].setText(txt);
        this.invTexts[i].setColor(COLORS.gold);
        const icon = id ? ITEM_ICONS[id] : undefined;
        if (icon) {
          setTex(this.invIcons[i], icon);
          this.invIcons[i].setPosition(itemX + 2, curY + 1);
          this.invIcons[i].setVisible(true);
        } else {
          this.invIcons[i].setVisible(false);
        }
      }
      this.invTexts[i].setPosition(itemX + 18, curY);
      this.invTexts[i].setVisible(true);
      curY += this.invTexts[i].height + 2;
    }
  }

  private updatePanel4(upgradesMap: Map<string, number>) {
    let sig = '';
    for (const [id, lvl] of upgradesMap) sig += `${id}:${lvl};`;
    if (sig === this.sigUpgrades) return;
    this.sigUpgrades = sig;

    const entries: string[] = [];
    for (const [id, lvl] of upgradesMap) {
      const displayName = UPGRADE_LOOKUP[id];
      if (!displayName) continue;
      const suffix = lvl > 1 ? tr` (nv${lvl})` : '';
      entries.push(`\u2022 ${displayName}${suffix}`);
    }
    const mid = Math.ceil(entries.length / 2);
    const col1 = entries.slice(0, mid);
    const col2 = entries.slice(mid);
    const padLen = col1.reduce((m, s) => Math.max(m, s.length), 0);
    const lines: string[] = [];
    for (let i = 0; i < Math.max(col1.length, col2.length); i++) {
      const left = col1[i] ?? '';
      const right = col2[i] ?? '';
      lines.push(left.padEnd(padLen + 3) + right);
    }
    this.upgradeText.setText(lines.join('\n'));
  }

  private updatePanel5(msgs: string[]) {
    const p4y = 474;
    const sig = msgs.join('\n');
    if (sig === this.sigLog) return;
    this.sigLog = sig;

    const logStartY = p4y + 20;
    const lineH = 13;
    const maxLines = 8;
    const total = msgs.length;
    const offset = Math.max(0, total - maxLines);

    for (let i = 0; i < maxLines; i++) {
      const msgIdx = i + offset;
      if (msgIdx < total) {
        const msg = msgs[msgIdx];
        this.messageTexts[i].setText(msg);
        this.messageTexts[i].setColor(this.messageColor(msg));
        const alpha = maxLines > 1 ? 0.55 + 0.45 * (i / (maxLines - 1)) : 1;
        this.messageTexts[i].setAlpha(alpha);
        this.messageTexts[i].setPosition(HUD_X + 14, logStartY + i * lineH);
        this.messageTexts[i].setVisible(true);
      } else {
        this.messageTexts[i].setVisible(false);
      }
    }
  }

  private updateFooter(b: Bindings) {
    const abil0 = inputLabel('ability_0', b);
    const abil1 = inputLabel('ability_1', b);
    const abil2 = inputLabel('ability_2', b);
    const inv0 = inputLabel('item_0', b);
    const inv1 = inputLabel('item_1', b);
    const inv2 = inputLabel('item_2', b);
    const inv3 = inputLabel('item_3', b);
    const inv4 = inputLabel('item_4', b);
    const inv5 = inputLabel('item_5', b);
    const sig = `${getInputMode()}${abil0}${abil1}${abil2}${inv0}${inv1}${inv2}${inv3}${inv4}${inv5}`;
    if (sig === this.sigFooter) return;
    this.sigFooter = sig;
    const items = getInputMode() === 'gamepad'
      ? `${padName('lb')}+${[inv0, inv1, inv2, inv3, inv4, inv5].map(l => l.split('+').pop()).join('/')}`
      : `${inv0}-${inv1}-${inv2}-${inv3}-${inv4}-${inv5}`;
    this.footerText.setText(tr`System Knights v${version}    [${abil0}/${abil1}/${abil2}] Hab  [${items}] Usar`);
  }

  private abilityStats(a: { type: string; damage?: number; duration?: number }, effectiveAtk: number, hp: number, maxHp: number): string {
    switch (a.type) {
      case 'melee_aoe': return tr`[ATQ - DEF]`;
      case 'projectile_barrage': return tr`[ATQ ×1,5]`;
      case 'defense_buff': return `[-50% ${a.duration ?? 3}a]`;
      case 'aoe_damage': return a.duration ? tr`[${a.damage ?? 8} + sangra]` : `[${a.damage ?? 8}]`;
      case 'dot': return a.duration ? tr`[${a.damage ?? 10} + sangra ${a.duration}t]` : `[${a.damage ?? 10}]`;
      case 'heal': return tr`[cura ~${Math.max(1, Math.floor((maxHp - hp) * 0.5))}]`;
      case 'self_buff': return tr`[ATQ x${a.damage ?? 2} ${a.duration ?? 10}a]`;
      case 'shield': return tr`[absorve ${a.duration ?? 2}a]`;
      case 'knockback': return '[empurra]';
      case 'reflect_buff': return tr`[reflete ${a.duration ?? 2}a]`;
      default: return '';
    }
  }
}
