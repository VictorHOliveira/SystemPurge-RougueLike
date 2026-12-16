import { getDesktop } from '../desktop';

/**
 * Armazenamento dos saves e configurações.
 *  - Navegador: localStorage (como sempre foi).
 *  - Desktop (Electron): um arquivo JSON por chave na pasta de saves do usuário
 *    (Windows: %APPDATA%\System Knights\saves). É essa pasta que o Steam Cloud sincroniza.
 * A API é síncrona de propósito, igual ao localStorage, para não mudar o resto do jogo.
 */

/** Todas as chaves que o jogo usa (para migrar do localStorage na primeira execução no desktop). */
export const STORAGE_KEYS = [
  'systempurge_meta',
  'systempurge_run',
  'systempurge_checkpoint',
  'systempurge_bindings',
  'systempurge_audio',
  'systempurge_motion',
  'systempurge_lang',
  'systempurge_achievements',
] as const;

const MIGRATION_MARK = 'systempurge_migrated';
let migrated = false;

function webStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Primeira execução no desktop: copia o que existir no localStorage do app para os
 * arquivos (só chaves que ainda não têm arquivo). Roda uma vez por instalação.
 */
function migrateOnce(): void {
  if (migrated) return;
  migrated = true;
  const desktop = getDesktop();
  const web = webStorage();
  if (!desktop?.storage || !web) return;
  try {
    if (desktop.storage.get(MIGRATION_MARK) !== null) return;
    for (const key of STORAGE_KEYS) {
      const value = web.getItem(key);
      if (value !== null && desktop.storage.get(key) === null) desktop.storage.set(key, value);
    }
    desktop.storage.set(MIGRATION_MARK, JSON.stringify({ at: Date.now() }));
  } catch {
    // sem permissão de escrita: segue sem migrar
  }
}

export const storage = {
  getItem(key: string): string | null {
    const desktop = getDesktop();
    if (desktop?.storage) {
      migrateOnce();
      return desktop.storage.get(key);
    }
    return webStorage()?.getItem(key) ?? null;
  },
  setItem(key: string, value: string): void {
    const desktop = getDesktop();
    if (desktop?.storage) {
      migrateOnce();
      desktop.storage.set(key, value);
      return;
    }
    webStorage()?.setItem(key, value);
  },
  removeItem(key: string): void {
    const desktop = getDesktop();
    if (desktop?.storage) {
      migrateOnce();
      desktop.storage.remove(key);
      return;
    }
    webStorage()?.removeItem(key);
  },
};

/** Só para testes. */
export function resetStorageMigrationForTests(): void {
  migrated = false;
}
