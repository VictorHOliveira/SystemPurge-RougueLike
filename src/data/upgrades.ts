import { ALL_ITEMS } from './items';
import { tr } from '../i18n';

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  category: 'stat' | 'passive';
  unique: boolean;
  maxLevel?: number;
  classId?: string; // exclusive to a class
}

export const ALL_UPGRADES: Upgrade[] = [
  // --- General stat upgrades (stackable) ---
  { id: 'virus_scan', name: tr`Varredura de Vírus`, description: tr`ATQ +2`, category: 'stat', unique: false },
  { id: 'patch_firewall', name: tr`Firewall Reforçado`, description: tr`DEF +2`, category: 'stat', unique: false },
  { id: 'memory_expansion', name: tr`Expansão de Memória`, description: tr`HP Máx +10, cura +10`, category: 'stat', unique: false },
  { id: 'kernel_optimization', name: tr`Otimização do Kernel`, description: tr`Alcance de Visão +2`, category: 'stat', unique: false },
  { id: 'root_access', name: tr`Acesso Root`, description: tr`ATQ +1`, category: 'stat', unique: false },
  { id: 'disk_cleanup', name: tr`Limpeza de Disco`, description: tr`ATQ +1, DEF +1`, category: 'stat', unique: false },
  { id: 'ram_overclock', name: tr`Overclock de RAM`, description: tr`HP Máx +8, Visão +1`, category: 'stat', unique: false },
  { id: 'cache_boost', name: tr`Cache Acelerado`, description: tr`ATQ +3`, category: 'stat', unique: false },
  { id: 'memory_page', name: tr`Página de Memória`, description: tr`DEF +3`, category: 'stat', unique: false },
  { id: 'hyperthreading', name: 'HyperThreading', description: tr`HP Máx +15`, category: 'stat', unique: false },
  { id: 'data_bus', name: tr`Barramento de Dados`, description: tr`ATQ +2, Visão +1`, category: 'stat', unique: false },
  { id: 'projectile_range', name: tr`Alcance Estendido`, description: tr`Alcance de projétil +2 (máx 3)`, category: 'stat', unique: false, maxLevel: 3 },

  // --- Unique stat upgrades ---
  { id: 'system_restore', name: tr`Restauração do Sistema`, description: tr`Recupera HP totalmente`, category: 'stat', unique: true },
  { id: 'compression_algorithm', name: tr`Algoritmo de Compressão`, description: tr`HP Máx +2 por nível`, category: 'stat', unique: true },

  // --- Speed Boost (stackable, max 3) ---
  { id: 'speed_boost', name: tr`Aumento de Velocidade`, description: tr`Velocidade +0,2×: 1 ação extra a cada 5 por nível, sem reação inimiga (máx 3)`, category: 'stat', unique: false, maxLevel: 3 },

  // --- Life Steal (stackable, max 3) ---
  { id: 'life_steal', name: tr`Dreno de Vida`, description: tr`50% chance: cura 2/4/8 HP por golpe (nv1/2/3)`, category: 'stat', unique: false, maxLevel: 3 },


  // --- Passive upgrades (unique) ---
  { id: 'registry_cleaner', name: tr`Limpador de Registro`, description: tr`15% de chance de desviar ataques`, category: 'passive', unique: true },
  { id: 'network_shield', name: tr`Escudo de Rede`, description: tr`15%/30%/50% de chance de refletir dano (nv1/2/3)`, category: 'passive', unique: false, maxLevel: 3 },
  { id: 'cache_partition', name: tr`Cache Particionado`, description: tr`Regenera 0,3 HP a cada 6 turnos`, category: 'passive', unique: true },
  { id: 'boot_sector', name: tr`Proteção do Setor de Boot`, description: tr`Sobrevive a um golpe fatal recuperando 25% da vida (uma vez)`, category: 'passive', unique: true },
  { id: 'encryption_layer', name: tr`Camada de Criptografia`, description: tr`Primeiro golpe por andar reduzido em 3`, category: 'passive', unique: true },
  { id: 'trap_resistance', name: tr`Blindagem de Trilha`, description: tr`Dano de armadilha -15% por nível (máx 3)`, category: 'passive', unique: false, maxLevel: 3 },

  // --- Class-exclusive upgrades ---
  { id: 'lamina_energizada', name: tr`Lâmina Energizada`, description: tr`Golpes corpo a corpo causam sangramento (1 dmg 3 turnos)`, category: 'passive', unique: true, classId: 'limpador' },
  { id: 'golpe_duplo', name: tr`Golpe Duplo`, description: tr`30% de chance de atacar duas vezes no melee`, category: 'passive', unique: true, classId: 'limpador' },
  { id: 'mira_a_laser', name: tr`Mira a Laser`, description: tr`Projéteis causam +3 de dano`, category: 'stat', unique: true, classId: 'ping_sniper' },
  { id: 'recarga_rapida', name: tr`Recarga Rápida`, description: tr`Cooldown das habilidades reduzido em 1`, category: 'passive', unique: true, classId: 'ping_sniper' },
  { id: 'escudo_reativo', name: tr`Escudo Reativo`, description: tr`DEF +1, reflexo +15%`, category: 'stat', unique: true, classId: 'muralha' },
  { id: 'campo_pressurizado', name: tr`Campo Pressurizado`, description: tr`Pressão de Pacotes causa +1 de dano`, category: 'passive', unique: true, classId: 'muralha' },
  { id: 'script_compactado', name: tr`Script Compactado`, description: tr`Cooldown das habilidades reduzido em 1`, category: 'passive', unique: true, classId: 'daemon' },
  { id: 'dados_corrompidos', name: tr`Dados Corrompidos`, description: tr`Sangramento causa +1 de dano`, category: 'passive', unique: true, classId: 'daemon' },
  { id: 'estouro_em_cascata', name: tr`Estouro em Cascata`, description: tr`Overflow alcança +1 tile por nível (max 4)`, category: 'passive', unique: false, maxLevel: 4, classId: 'daemon' },
];

export const UPGRADE_ICONS: Record<string, string> = {
  virus_scan: 'ui_upgrade_atk',
  root_access: 'ui_upgrade_atk',
  cache_boost: 'ui_upgrade_atk',
  mira_a_laser: 'ui_upgrade_atk',
  patch_firewall: 'ui_upgrade_def',
  memory_page: 'ui_upgrade_def',
  disk_cleanup: 'ui_upgrade_def',
  escudo_reativo: 'ui_upgrade_def',
  memory_expansion: 'ui_upgrade_hp',
  ram_overclock: 'ui_upgrade_hp',
  hyperthreading: 'ui_upgrade_hp',
  compression_algorithm: 'ui_upgrade_hp',
  system_restore: 'ui_upgrade_hp',
  kernel_optimization: 'ui_upgrade_vis',
  data_bus: 'ui_upgrade_vis',
  projectile_range: 'ui_upgrade_vis',
  speed_boost: 'ui_upgrade_speed',
  life_steal: 'ui_upgrade_passive',
  registry_cleaner: 'ui_upgrade_passive',
  network_shield: 'ui_upgrade_passive',
  cache_partition: 'ui_upgrade_passive',
  boot_sector: 'ui_upgrade_passive',
  encryption_layer: 'ui_upgrade_passive',
  trap_resistance: 'ui_upgrade_passive',
  lamina_energizada: 'ui_upgrade_passive',
  golpe_duplo: 'ui_upgrade_passive',
  recarga_rapida: 'ui_upgrade_passive',
  campo_pressurizado: 'ui_upgrade_passive',
  script_compactado: 'ui_upgrade_passive',
  dados_corrompidos: 'ui_upgrade_passive',
  estouro_em_cascata: 'ui_upgrade_passive',
};

export function rollUpgrades(
  acquired: Map<string, number>,
  count: number,
  classId?: string,
): Upgrade[] {
  const pool = ALL_UPGRADES.filter(u => {
    if (u.unique && acquired.has(u.id)) return false;
    if (u.maxLevel !== undefined && (acquired.get(u.id) ?? 0) >= u.maxLevel) return false;
    if (u.classId && u.classId !== classId) return false;
    return true;
  });

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export interface RewardOption {
  kind: 'upgrade' | 'item';
  id: string;
}

export function rollRewards(
  acquired: Map<string, number>,
  freeSlots: number,
  count: number = 3,
  classId?: string,
): RewardOption[] {
  const upgradePool = ALL_UPGRADES.filter(u => {
    if (u.unique && acquired.has(u.id)) return false;
    if (u.maxLevel !== undefined && (acquired.get(u.id) ?? 0) >= u.maxLevel) return false;
    if (u.classId && u.classId !== classId) return false;
    return true;
  });

  const combined: RewardOption[] = [
    ...upgradePool.map(u => ({ kind: 'upgrade' as const, id: u.id })),
  ];

  if (freeSlots > 0) {
    combined.push(...ALL_ITEMS.map(i => ({ kind: 'item' as const, id: i.id })));
  }

  const shuffled = [...combined];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export const UPGRADE_DISP: Record<string, { fmt(lvl: number, plvl: number): string; color: string }> = {
  virus_scan:           { color: '#4488ff', fmt: (l) => tr`ATQ+${2*l}` },
  patch_firewall:       { color: '#44cc88', fmt: (l) => `DEF+${2*l}` },
  memory_expansion:     { color: '#ffdd44', fmt: (l) => `HP+${10*l}` },
  kernel_optimization:  { color: '#88ddff', fmt: (l) => tr`VIS+${2*l}` },
  root_access:          { color: '#4488ff', fmt: (l) => tr`ATQ+${1*l}` },
  disk_cleanup:         { color: '#44aaaa', fmt: (l) => tr`ATQ+${1*l}/DEF+${1*l}` },
  ram_overclock:        { color: '#ccaa44', fmt: (l) => tr`HP+${8*l}/VIS+${1*l}` },
  cache_boost:          { color: '#4488ff', fmt: (l) => tr`ATQ+${3*l}` },
  memory_page:          { color: '#44cc88', fmt: (l) => `DEF+${3*l}` },
  hyperthreading:       { color: '#ffdd44', fmt: (l) => `HP+${15*l}` },
  data_bus:             { color: '#44aaaa', fmt: (l) => tr`ATQ+${2*l}/VIS+${1*l}` },
  projectile_range:     { color: '#88ddff', fmt: (l) => tr`ALC+${2*l}` },
  speed_boost:          { color: '#44ddbb', fmt: (l) => tr`VEL+${(0.2*l).toFixed(1)}` },
  compression_algorithm:{ color: '#ffdd44', fmt: (l, p) => p ? `HP+${p*2*l}` : `HP+?` },
  life_steal:           { color: '#aa88cc', fmt: (l) => l >= 3 ? tr`Dreno 8` : l >= 2 ? tr`Dreno 4` : tr`Dreno 2` },
  system_restore:       { color: '#ffdd44', fmt: () => tr`Cura total` },
  registry_cleaner:     { color: '#aa88cc', fmt: () => tr`Esq 15%` },
  network_shield:       { color: '#aa88cc', fmt: (l) => l >= 3 ? tr`Ref 50%` : l >= 2 ? tr`Ref 30%` : tr`Ref 15%` },
  cache_partition:      { color: '#aa88cc', fmt: () => tr`Regen 0.3` },
  boot_sector:          { color: '#ff8844', fmt: () => tr`Cura 25%` },
  encryption_layer:     { color: '#ff8844', fmt: () => tr`-3 1×/and` },
  trap_resistance:      { color: '#44ddbb', fmt: (l) => tr`Armadilha -${15*l}%` },
  lamina_energizada:    { color: '#aa88cc', fmt: () => tr`Sangra 1` },
  golpe_duplo:          { color: '#aa88cc', fmt: () => tr`×2 30%` },
  mira_a_laser:         { color: '#4488ff', fmt: (l) => `PROJ+${3*l}` },
  recarga_rapida:       { color: '#aa88cc', fmt: () => 'CD-1' },
  escudo_reativo:       { color: '#44cc88', fmt: (l) => `DEF+${1*l}` },
  campo_pressurizado:   { color: '#aa88cc', fmt: () => tr`Pressão+1` },
  script_compactado:    { color: '#aa88cc', fmt: () => 'CD-1' },
  dados_corrompidos:    { color: '#aa88cc', fmt: () => tr`Sangra+1` },
  estouro_em_cascata:   { color: '#aa88cc', fmt: (l) => tr`Alc+${l}` },
};
