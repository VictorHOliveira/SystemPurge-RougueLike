import { tr } from '../i18n';
export interface PurchasableAbility {
  id: string;
  icon: string;
  name: string;
  description: string;
  cooldown: number;
  type: 'heal' | 'self_buff' | 'shield' | 'knockback' | 'reflect_buff' | 'dot';
  damage?: number;
  duration?: number;
  cost: number;
}

export const PURCHASABLE_ABILITIES: PurchasableAbility[] = [
  {
    id: 'injecao_virus',
    icon: 'ability_injecao_virus',
    name: tr`Injeção de Vírus`,
    description: tr`6 de dano + sangra 3 por 4 turnos no inimigo mais próximo`,
    cooldown: 25,
    type: 'dot',
    damage: 6,
    duration: 4,
    cost: 800,
  },
  {
    id: 'pulso_emergencia',
    icon: 'ability_pulso_emergencia',
    name: tr`Pulso de Emergência`,
    description: tr`Empurra todos os inimigos adjacentes para longe`,
    cooldown: 30,
    type: 'knockback',
    cost: 800,
  },
  {
    id: 'sobrecarga_kernel',
    icon: 'ability_sobrecarga_kernel',
    name: tr`Sobrecarga de Kernel`,
    description: tr`ATQ ×2 por 10 ataques`,
    cooldown: 35,
    type: 'self_buff',
    damage: 2,
    duration: 10,
    cost: 800,
  },
  {
    id: 'barreira_protocolo',
    icon: 'ability_barreira_protocolo',
    name: tr`Barreira de Protocolo`,
    description: tr`Absorve os próximos 2 ataques recebidos`,
    cooldown: 35,
    type: 'shield',
    duration: 2,
    cost: 800,
  },
  {
    id: 'restauracao_sistema',
    icon: 'ability_restauracao_sistema',
    name: tr`Restauração de Sistema`,
    description: tr`Cura 50% da vida perdida`,
    cooldown: 40,
    type: 'heal',
    cost: 800,
  },
  {
    id: 'espelhamento',
    icon: 'ability_espelhamento',
    name: tr`Espelhamento`,
    description: tr`100% de chance de refletir dano por 2 ataques`,
    cooldown: 40,
    type: 'reflect_buff',
    duration: 2,
    cost: 800,
  },
];
