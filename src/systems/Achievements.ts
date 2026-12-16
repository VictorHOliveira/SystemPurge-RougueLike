import { getDesktop } from '../desktop';
import { storage } from '../platform/storage';
import { tr } from '../i18n';

/**
 * Conquistas. O `id` é o "API Name" que precisa ser cadastrado igual no Steamworks
 * (App Admin → Stats & Achievements). Ver SystemPurge-Desktop/steam/achievements/.
 *
 * O progresso fica salvo localmente (também na versão web) e é reenviado à Steam a cada
 * abertura do jogo, então nada se perde se a Steam estiver offline no momento.
 */
export interface AchievementDef {
  id: string;
  name: string;
  description: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ACH_FIRST_KILL', name: tr`Primeira Varredura`, description: tr`Neutralize seu primeiro processo malicioso.` },
  { id: 'ACH_MINIBOSS', name: tr`Sem Privilégios`, description: tr`Derrote um admin.exe.` },
  { id: 'ACH_FIRST_BOSS', name: tr`Rootkit Removido`, description: tr`Derrote o rootkit.exe pela primeira vez.` },
  { id: 'ACH_FLOOR_10', name: tr`Diretório 10`, description: tr`Chegue ao andar 10.` },
  { id: 'ACH_FLOOR_20', name: tr`Diretório 20`, description: tr`Chegue ao andar 20.` },
  { id: 'ACH_FLOOR_30', name: tr`Diretório 30`, description: tr`Chegue ao andar 30.` },
  { id: 'ACH_FLOOR_50', name: tr`Kernel Profundo`, description: tr`Chegue ao andar 50.` },
  { id: 'ACH_UNLOCK_PING', name: tr`Ping Sniper Online`, description: tr`Desbloqueie a classe Ping Sniper.` },
  { id: 'ACH_UNLOCK_MURALHA', name: tr`Muralha Erguida`, description: tr`Desbloqueie a classe Muralha de Dados.` },
  { id: 'ACH_UNLOCK_DAEMON', name: tr`Daemon Invocado`, description: tr`Desbloqueie a classe Daemon.` },
  { id: 'ACH_LEVEL_15', name: tr`Sistema Atualizado`, description: tr`Chegue ao nível 15 em uma partida.` },
  { id: 'ACH_ELITES_10', name: tr`Caçador de Elites`, description: tr`Abata 10 inimigos elite.` },
  { id: 'ACH_KILLS_500', name: tr`Antivírus Implacável`, description: tr`Neutralize 500 processos maliciosos.` },
  { id: 'ACH_DEFUSE', name: tr`Resgate Negado`, description: tr`Destrua um ransomware.exe armado antes que ele exploda.` },
  { id: 'ACH_OVERCLOCK', name: tr`Overclock Máximo`, description: tr`Chegue a 1,6× de velocidade em uma partida.` },
  { id: 'ACH_ALL_ABILITIES', name: tr`Arsenal Completo`, description: tr`Compre todas as habilidades universais.` },
  { id: 'ACH_MAX_META', name: tr`Hardware no Limite`, description: tr`Leve todas as melhorias permanentes ao nível máximo.` },
];

export const CLASS_ACHIEVEMENT: Record<string, string> = {
  ping_sniper: 'ACH_UNLOCK_PING',
  muralha: 'ACH_UNLOCK_MURALHA',
  daemon: 'ACH_UNLOCK_DAEMON',
};

export const FLOOR_ACHIEVEMENTS: [number, string][] = [
  [10, 'ACH_FLOOR_10'],
  [20, 'ACH_FLOOR_20'],
  [30, 'ACH_FLOOR_30'],
  [50, 'ACH_FLOOR_50'],
];

const STORAGE_KEY = 'systempurge_achievements';

interface AchievementData {
  unlocked: string[];
  stats: Record<string, number>;
}

function load(): AchievementData {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        unlocked: Array.isArray(p.unlocked) ? p.unlocked.filter((x: unknown) => typeof x === 'string') : [],
        stats: p.stats && typeof p.stats === 'object' ? p.stats : {},
      };
    }
  } catch { }
  return { unlocked: [], stats: {} };
}

function save(data: AchievementData): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch { }
}

type Listener = (def: AchievementDef) => void;
const listeners = new Set<Listener>();

/** Avisado quando uma conquista é desbloqueada pela primeira vez (o jogo mostra um aviso). */
export function onAchievementUnlocked(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function isUnlocked(id: string): boolean {
  return load().unlocked.includes(id);
}

export function unlockedAchievements(): string[] {
  return load().unlocked;
}

/** Desbloqueia (idempotente). Retorna true só na primeira vez. */
export function unlockAchievement(id: string): boolean {
  const def = ACHIEVEMENTS.find(a => a.id === id);
  if (!def) return false;
  const data = load();
  if (data.unlocked.includes(id)) return false;
  data.unlocked.push(id);
  save(data);
  getDesktop()?.steam?.unlockAchievement(id);
  listeners.forEach(fn => fn(def));
  return true;
}

/** Soma a um contador permanente (ex.: abates) e devolve o novo total. */
export function addStat(name: string, amount = 1): number {
  const data = load();
  data.stats[name] = (data.stats[name] ?? 0) + amount;
  save(data);
  return data.stats[name];
}

export function getStat(name: string): number {
  return load().stats[name] ?? 0;
}

/** Reenvia à Steam tudo que já foi desbloqueado (ex.: conquistas obtidas offline). */
export function syncAchievementsToSteam(): void {
  const steam = getDesktop()?.steam;
  if (!steam?.available) return;
  for (const id of load().unlocked) steam.unlockAchievement(id);
}

/** Texto exibido para amigos na Steam ("Andar 12 · Ping Sniper"). */
export function setPresence(status: string, display: string, params: Record<string, string> = {}): void {
  getDesktop()?.steam?.setRichPresence({ status, steam_display: display, ...params });
}

/** Só para testes. */
export function resetAchievementsForTests(): void {
  save({ unlocked: [], stats: {} });
}
