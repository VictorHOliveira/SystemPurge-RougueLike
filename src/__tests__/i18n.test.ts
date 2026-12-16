/// <reference types="vite/client" />
import { describe, it, expect, afterEach } from 'vitest';
import { tr, setLangForTests } from '../i18n';
import { EN } from '../i18n/en';

const sources = import.meta.glob(['../**/*.ts', '!../__tests__/**', '!../i18n/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** Extrai as chaves de todos os tr`...` do código (cada ${...} vira "{}"). */
function extractKeys(src: string): string[] {
  const keys: string[] = [];
  let i = 0;
  while ((i = src.indexOf('tr`', i)) !== -1) {
    if (i > 0 && /[\w$]/.test(src[i - 1])) { i += 3; continue; }
    let j = i + 3;
    let raw = '';
    while (j < src.length && src[j] !== '`') {
      const c = src[j];
      if (c === '\\') { raw += src.slice(j, j + 2); j += 2; continue; }
      if (c === '$' && src[j + 1] === '{') {
        let depth = 1;
        j += 2;
        while (j < src.length && depth > 0) {
          const d = src[j];
          if (d === '{') depth++;
          else if (d === '}') depth--;
          else if (d === '`' || d === "'" || d === '"') {
            j++;
            while (j < src.length && src[j] !== d) { if (src[j] === '\\') j++; j++; }
          }
          j++;
        }
        raw += '{}';
        continue;
      }
      raw += c;
      j++;
    }
    const cooked = raw.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|.)/g, (_m, e: string) =>
      e.startsWith('u{') ? String.fromCodePoint(parseInt(e.slice(2, -1), 16))
        : e[0] === 'u' && e.length === 5 ? String.fromCharCode(parseInt(e.slice(1), 16))
          : e === 'n' ? '\n' : e === 't' ? '\t' : e);
    keys.push(cooked);
    i = j + 1;
  }
  return keys;
}

describe('i18n', () => {
  afterEach(() => setLangForTests('pt'));

  it('todo texto marcado com tr`` tem tradução em inglês', () => {
    const missing: string[] = [];
    let total = 0;
    for (const [file, src] of Object.entries(sources)) {
      for (const key of extractKeys(src)) {
        total++;
        if (!(key in EN)) missing.push(`${file}: ${JSON.stringify(key)}`);
      }
    }
    expect(total).toBeGreaterThan(300);
    expect(missing).toEqual([]);
  });

  it('as traduções têm a mesma quantidade de valores que o original', () => {
    const bad = Object.entries(EN).filter(([k, v]) => (v.match(/\{\d*\}/g) ?? []).length !== (k.match(/\{\}/g) ?? []).length);
    expect(bad).toEqual([]);
  });

  it('traduz textos e valores, e cai no português sem tradução', () => {
    const floor = 12;
    expect(tr`ANDAR ${floor}`).toBe('ANDAR 12');
    setLangForTests('en');
    expect(tr`ANDAR ${floor}`).toBe('FLOOR 12');
    const a = 'trojan.exe';
    expect(tr`${a} acerta ${'você'} com ${3} de dano.`).toBe('trojan.exe hits você for 3 damage.');
    expect(tr`texto sem tradução ${1}`).toBe('texto sem tradução 1');
  });
});
