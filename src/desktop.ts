/**
 * Ponte com a versão de desktop (Electron, pasta SystemPurge-Desktop).
 * No navegador `window.systemPurgeDesktop` não existe e tudo aqui vira no-op.
 */
export interface DesktopStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  /** Pasta onde os saves ficam (mostrada ao jogador). */
  dir: string;
}

export interface DesktopSteam {
  /** true se a Steam está aberta e o jogo foi iniciado com um App ID válido. */
  available: boolean;
  unlockAchievement(apiName: string): void;
  setRichPresence(values: Record<string, string | null>): void;
}

export interface DesktopBridge {
  storage?: DesktopStorage;
  steam?: DesktopSteam;
  openSavesFolder?(): void;
  quit(): void;
  toggleFullscreen(): void;
  isFullscreen(): Promise<boolean>;
  platform: string;
  version: string;
}

declare global {
  interface Window {
    systemPurgeDesktop?: DesktopBridge;
  }
}

export function getDesktop(): DesktopBridge | undefined {
  return typeof window !== 'undefined' ? window.systemPurgeDesktop : undefined;
}

export function isDesktop(): boolean {
  return !!getDesktop();
}
