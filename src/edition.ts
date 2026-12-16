/// <reference types="vite/client" />
/**
 * Edição do jogo. A demo (`npm run build:demo`) libera só a classe Limpador de Registro
 * e termina depois do chefe do andar 10, com um convite para a versão completa.
 */
export const IS_DEMO = (() => {
  try {
    return import.meta.env?.VITE_DEMO === '1';
  } catch {
    return false;
  }
})();

export const DEMO_LAST_FLOOR = 10;
export const DEMO_CLASS = 'limpador';

/** Classe disponível nesta edição (na demo, só a inicial). */
export function classAvailableInEdition(classId: string): boolean {
  return !IS_DEMO || classId === DEMO_CLASS;
}
