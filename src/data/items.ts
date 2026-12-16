import { tr } from '../i18n';
export interface ItemDef {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export const ALL_ITEMS: ItemDef[] = [
  { id: 'health_patch', name: tr`Patch de Saúde`, description: tr`Recupera 25% da vida máxima`, icon: 'item_health_patch' },
  { id: 'network_pulse', name: tr`Pulso de Rede`, description: tr`Dano 6 a todos no FOV`, icon: 'item_network_pulse' },
  { id: 'packet_sniffer', name: tr`Packet Sniffer`, description: tr`Revela todo o mapa e as armadilhas do andar atual`, icon: 'item_packet_sniffer' },
  { id: 'overclock_inject', name: tr`Overclock Inject`, description: tr`ATQ +5 por 5 ataques`, icon: 'item_overclock_inject' },
  { id: 'defrag_shield', name: tr`Defrag Shield`, description: tr`DEF +5 por 5 ataques`, icon: 'item_defrag_shield' },
];
