// Gera public/atlas/atlas.png + atlas.json (formato JSON Hash do Phaser) a partir
// dos sprites listados em assets/atlas-manifest.json. Rode com: npm run atlas
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { createHash } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'assets/atlas-manifest.json'), 'utf8'));
const PAD = 2;
const ATLAS_W = 512;

const sprites = Object.entries(manifest).map(([key, rel]) => {
  const png = PNG.sync.read(readFileSync(join(root, 'assets/sprites', rel)));
  return { key, png, w: png.width, h: png.height };
});

// Empacotamento em prateleiras, do mais alto para o mais baixo.
sprites.sort((a, b) => b.h - a.h || b.w - a.w || a.key.localeCompare(b.key));
let x = PAD;
let y = PAD;
let shelfH = 0;
for (const s of sprites) {
  if (x + s.w + PAD > ATLAS_W) {
    x = PAD;
    y += shelfH + PAD;
    shelfH = 0;
  }
  s.x = x;
  s.y = y;
  x += s.w + PAD;
  shelfH = Math.max(shelfH, s.h);
}
let height = y + shelfH + PAD;
height = 2 ** Math.ceil(Math.log2(height));

const out = new PNG({ width: ATLAS_W, height });
out.data.fill(0);
const frames = {};
for (const s of sprites) {
  PNG.bitblt(s.png, out, 0, 0, s.w, s.h, s.x, s.y);
  frames[s.key] = {
    frame: { x: s.x, y: s.y, w: s.w, h: s.h },
    rotated: false,
    trimmed: false,
    spriteSourceSize: { x: 0, y: 0, w: s.w, h: s.h },
    sourceSize: { w: s.w, h: s.h },
  };
}

const outDir = join(root, 'public/atlas');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'atlas.png'), PNG.sync.write(out, { colorType: 6, deflateLevel: 9, filterType: -1 }));
const sortedFrames = Object.fromEntries(Object.keys(frames).sort().map(k => [k, frames[k]]));
writeFileSync(join(outDir, 'atlas.json'), JSON.stringify({
  frames: sortedFrames,
  meta: { app: 'scripts/build-atlas.mjs', image: 'atlas.png', format: 'RGBA8888', size: { w: ATLAS_W, h: height }, scale: '1' },
}, null, 1));
// Versão do atlas (hash do conteúdo). O BootScene carrega `atlas.png?v=<hash>`, então o
// navegador nunca reaproveita um atlas antigo do cache depois que um sprite muda.
const hash = createHash('sha1')
  .update(readFileSync(join(outDir, 'atlas.png')))
  .update(readFileSync(join(outDir, 'atlas.json')))
  .digest('hex')
  .slice(0, 10);
mkdirSync(join(root, 'src/generated'), { recursive: true });
writeFileSync(
  join(root, 'src/generated/atlasVersion.ts'),
  `// Gerado por scripts/build-atlas.mjs (npm run atlas). Não edite à mão.\nexport const ATLAS_VERSION = '${hash}';\n`,
);
console.log(`atlas: ${sprites.length} sprites -> ${ATLAS_W}x${height} (versão ${hash})`);
