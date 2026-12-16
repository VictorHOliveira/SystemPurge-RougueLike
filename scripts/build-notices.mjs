// Gera public/THIRD_PARTY_NOTICES.txt com as licenças das bibliotecas que vão junto com o jogo.
// Rode com: npm run notices (depois de npm install na raiz e em SystemPurge-Desktop).
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGES = [
  { name: 'phaser', dir: join(root, 'node_modules/phaser') },
  { name: 'rot-js', dir: join(root, 'node_modules/rot-js') },
  { name: 'zzfx', dir: join(root, 'node_modules/zzfx') },
  { name: 'electron (versão de desktop)', dir: join(root, 'SystemPurge-Desktop/node_modules/electron') },
  { name: 'steamworks.js (versão de desktop)', dir: join(root, 'SystemPurge-Desktop/node_modules/steamworks.js') },
];

function licenseText(dir) {
  const file = readdirSync(dir).find(f => /^licen[cs]e/i.test(f));
  return file ? readFileSync(join(dir, file), 'utf8').trim() : null;
}

const parts = [
  'System Knights — licenças de terceiros / third-party licenses',
  '='.repeat(60),
  '',
];
for (const p of PACKAGES) {
  if (!existsSync(p.dir)) continue;
  const pkg = JSON.parse(readFileSync(join(p.dir, 'package.json'), 'utf8'));
  parts.push(`## ${p.name} ${pkg.version} — ${pkg.license ?? 'ver texto'}`);
  if (pkg.homepage) parts.push(pkg.homepage);
  parts.push('');
  parts.push(licenseText(p.dir) ?? `Licença: ${pkg.license}`);
  parts.push('', '-'.repeat(60), '');
}
parts.push('## Steamworks SDK (steam_api) — Valve Corporation');
parts.push('Redistribuído conforme o Steamworks SDK Access Agreement.');
parts.push('Chromium/Electron: ver LICENSE.electron.txt e LICENSES.chromium.html na pasta do jogo.');
writeFileSync(join(root, 'public/THIRD_PARTY_NOTICES.txt'), parts.join('\n') + '\n');
console.log('THIRD_PARTY_NOTICES.txt gerado');
