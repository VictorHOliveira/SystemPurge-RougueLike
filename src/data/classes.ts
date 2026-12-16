import { tr } from '../i18n';
export interface ClassAbility {
  id: string;
  icon: string;
  name: string;
  description: string;
  cooldown: number;          // turnos de cooldown
  type: 'melee_aoe' | 'projectile_barrage' | 'defense_buff' | 'aoe_damage' | 'dot' | 'heal' | 'self_buff' | 'shield' | 'knockback' | 'reflect_buff';
  damage?: number;
  duration?: number;         // duração em turnos (buffs/dot)
}

export interface PlayerClass {
  id: string;
  name: string;
  description: string;
  textureKey: string;
  hp: number;
  attack: number;
  defense: number;
  moveSpeed: number;
  fov: number;
  canMelee: boolean;
  canShoot: boolean;
  meleeBonus: number;
  meleeMultiplier: number;
  rangedMultiplier: number;
  ignoreDefense: boolean;
  projectilesPierce: boolean;
  reflectPercent: number;
  pressureDamage: number;
  abilities: ClassAbility[];
  exclusiveUpgradeIds: string[];
}

export const CLASSES: PlayerClass[] = [
  {
    id: 'limpador',
    name: tr`Limpador de Registro`,
    description: tr`Especialista em combate corpo a corpo. Varre o sistema com golpes diretos.`,
    textureKey: 'class_limpador',
    hp: 30,
    attack: 5,
    defense: 2,
    moveSpeed: 1,
    fov: 8,
    canMelee: true,
    canShoot: false,
    meleeBonus: 2,
    meleeMultiplier: 1,
    rangedMultiplier: 1,
    ignoreDefense: false,
    projectilesPierce: false,
    reflectPercent: 0,
    pressureDamage: 0,
    abilities: [
      {
        id: 'varredura',
        icon: 'ability_varredura',
        name: tr`Varredura`,
        description: tr`Ataca todos os inimigos adjacentes`,
        cooldown: 5,
        type: 'melee_aoe',
        damage: 0, // usa ATQ do player
      },
    ],
    exclusiveUpgradeIds: ['lamina_energizada', 'golpe_duplo'],
  },
  {
    id: 'ping_sniper',
    name: tr`Ping Sniper`,
    description: tr`Atirador de elite. Analisa o sistema de longe com projéteis precisos.`,
    textureKey: 'class_ping',
    hp: 22,
    attack: 7,
    defense: 1,
    moveSpeed: 1,
    fov: 10,
    canMelee: false,
    canShoot: true,
    meleeBonus: 0,
    meleeMultiplier: 1,
    rangedMultiplier: 1.2,
    ignoreDefense: false,
    projectilesPierce: true,
    reflectPercent: 0,
    pressureDamage: 0,
    abilities: [
      {
        id: 'rajada',
        icon: 'ability_rajada',
        name: tr`Rajada de Pacotes`,
        description: tr`3 projéteis em leque com 1,5× de dano`,
        cooldown: 6,
        type: 'projectile_barrage',
        damage: 0, // usa ATQ do player
      },
    ],
    exclusiveUpgradeIds: ['mira_a_laser', 'recarga_rapida'],
  },
  {
    id: 'muralha',
    name: tr`Muralha de Dados`,
    description: tr`Firewall ambulante. Absorve dano, reflete ataques e combate corpo a corpo.`,
    textureKey: 'class_muralha',
    hp: 45,
    attack: 3,
    defense: 5,
    moveSpeed: 1,
    fov: 8,
    canMelee: true,
    canShoot: true,
    meleeBonus: 0,
    meleeMultiplier: 1,
    rangedMultiplier: 0.8,
    ignoreDefense: false,
    projectilesPierce: false,
    reflectPercent: 50,
    pressureDamage: 1,
    abilities: [
      {
        id: 'criptografia',
        icon: 'ability_criptografia',
        name: tr`Criptografia Total`,
        description: tr`Reduz dano recebido em 50% por 3 ataques`,
        cooldown: 8,
        type: 'defense_buff',
        damage: 0,
        duration: 3,
      },
    ],
    exclusiveUpgradeIds: ['escudo_reativo', 'campo_pressurizado'],
  },
  {
    id: 'daemon',
    name: tr`Daemon`,
    description: tr`Processo oculto que corrompe o sistema com scripts maliciosos.`,
    textureKey: 'class_daemon',
    hp: 25,
    attack: 3,
    defense: 2,
    moveSpeed: 1,
    fov: 8,
    canMelee: false,
    canShoot: true,
    meleeBonus: 0,
    meleeMultiplier: 1,
    rangedMultiplier: 1,
    ignoreDefense: true,
    projectilesPierce: false,
    reflectPercent: 0,
    pressureDamage: 0,
    abilities: [
      {
        id: 'overflow',
        icon: 'ability_overflow',
        name: tr`Overflow de Pilha`,
        description: tr`8 de dano em área + sangra 2 por 6 turnos`,
        cooldown: 5,
        type: 'aoe_damage',
        damage: 8,
        duration: 6,
      },
      {
        id: 'vazamento',
        icon: 'ability_vazamento',
        name: tr`Vazamento de Memória`,
        description: tr`10 de dano ao inimigo mais próximo`,
        cooldown: 4,
        type: 'dot',
        damage: 10,
      },
    ],
    exclusiveUpgradeIds: ['script_compactado', 'dados_corrompidos', 'estouro_em_cascata'],
  },
];

export function getClassById(id: string): PlayerClass {
  const c = CLASSES.find(c => c.id === id);
  if (!c) throw new Error(`Classe desconhecida: ${id}`);
  return c;
}
