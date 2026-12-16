/// <reference types="vite/client" />
import { describe, it, expect } from 'vitest';

// No Steam Deck (1280×800) o jogo (1024×640) aparece 1,25× maior. A Steam exige texto de
// pelo menos 9px na tela do Deck; com mínimo de 9px aqui, nada fica abaixo de ~11px lá.
const MIN_PX = 9;

const sources = import.meta.glob(['../**/*.ts', '!../__tests__/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('legibilidade (Steam Deck)', () => {
  it(`nenhum texto do jogo usa fonte menor que ${MIN_PX}px`, () => {
    expect(Object.keys(sources).length).toBeGreaterThan(20);
    const small: string[] = [];
    for (const [file, src] of Object.entries(sources)) {
      for (const m of src.matchAll(/(?:fontSize|[a-zA-Z]+):\s*'(\d+)px'/g)) {
        if (Number(m[1]) < MIN_PX) small.push(`${file}: ${m[0]}`);
      }
    }
    expect(small).toEqual([]);
  });
});
