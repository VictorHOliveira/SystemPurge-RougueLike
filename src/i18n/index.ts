/// <reference types="vite/client" />
import { storage } from '../platform/storage';
import { EN } from './en';

/**
 * Tradução. O texto em português no código é a própria chave:
 *
 *   tr`Andar ${n}`   →  procura "Andar {}" no dicionário e devolve "Floor 12".
 *
 * Cada ${...} vira "{}" na chave. Na tradução, "{}" usa os valores em ordem e
 * "{0}", "{1}"... permitem mudar a ordem. Sem tradução, mostra o português.
 * Trocar o idioma recarrega o jogo (os textos de dados são montados na carga).
 */
export type Lang = 'pt' | 'en';
export const LANGS: Lang[] = ['pt', 'en'];
export const LANG_NAMES: Record<Lang, string> = { pt: 'Português', en: 'English' };

const STORAGE_KEY = 'systempurge_lang';

function detectLang(): Lang {
  try {
    if (import.meta.env?.MODE === 'test') return 'pt';
  } catch { }
  try {
    const saved = storage.getItem(STORAGE_KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch { }
  const nav = typeof navigator !== 'undefined' ? navigator.language ?? '' : '';
  return nav.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

let lang: Lang = detectLang();

export function getLang(): Lang {
  return lang;
}

/** Grava o idioma e recarrega o jogo para aplicar em todos os textos. */
export function setLang(next: Lang, reload = true): void {
  try {
    storage.setItem(STORAGE_KEY, next);
  } catch { }
  lang = next;
  if (reload && typeof window !== 'undefined') window.location.reload();
}

/** Só para testes. */
export function setLangForTests(next: Lang): void {
  lang = next;
}

const DICTS: Record<Lang, Record<string, string> | null> = { pt: null, en: EN };

function fill(template: string, values: unknown[]): string {
  let i = 0;
  return template.replace(/\{(\d*)\}/g, (_m, idx: string) => {
    const v = idx === '' ? values[i++] : values[Number(idx)];
    return v === undefined || v === null ? '' : String(v);
  });
}

/** Tradução de um texto fixo ou de um template com valores. */
export function tr(strings: TemplateStringsArray | string, ...values: unknown[]): string {
  const parts = typeof strings === 'string' ? [strings] : Array.from(strings);
  const key = parts.join('{}');
  const dict = DICTS[lang];
  const translated = dict ? dict[key] : undefined;
  if (translated !== undefined) return fill(translated, values);
  // Sem tradução: devolve o original com os valores.
  let out = parts[0];
  for (let i = 1; i < parts.length; i++) out += String(values[i - 1] ?? '') + parts[i];
  return out;
}

/** Chave que um tr`` geraria (usado nos testes de cobertura). */
export function keyOf(strings: TemplateStringsArray | string): string {
  return typeof strings === 'string' ? strings : Array.from(strings).join('{}');
}
