// Gera os scripts SteamPipe (app_build / depot_build) a partir de steam/steampipe/steampipe.json.
// Uso (dentro de SystemPurge-Desktop):  node steam/scripts/make-vdf.mjs [full|demo]
// Saída: steam/steampipe/out/<edição>/*.vdf  — depois envie com steamcmd (veja STEAM.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const desktop = path.resolve(here, '..', '..');
const cfg = JSON.parse(fs.readFileSync(path.join(desktop, 'steam', 'steampipe', 'steampipe.json'), 'utf8'));
const version = JSON.parse(fs.readFileSync(path.join(desktop, 'package.json'), 'utf8')).version;
const edition = process.argv[2] ?? 'full';
const c = cfg[edition];
if (!c) throw new Error(`Edição desconhecida: ${edition} (use full ou demo)`);
const missing = ['appId', 'windowsDepotId', 'linuxDepotId'].filter((k) => !c[k]);
if (missing.length) {
  console.error(`Preencha ${missing.join(', ')} em steam/steampipe/steampipe.json (${edition}).`);
  process.exit(1);
}

const outDir = path.join(desktop, 'steam', 'steampipe', 'out', edition);
fs.mkdirSync(outDir, { recursive: true });
const rel = (p) => path.relative(outDir, p).split(path.sep).join('/') + '/';
const releaseDir = path.join(desktop, c.releaseDir);

const depot = (id, unpacked) => `"DepotBuild"
{
	"DepotID" "${id}"
	"ContentRoot" "${rel(path.join(releaseDir, unpacked))}"
	"FileMapping"
	{
		"LocalPath" "*"
		"DepotPath" "."
		"Recursive" "1"
	}
	"FileExclusion" "*.pdb"
}
`;

fs.writeFileSync(path.join(outDir, `depot_build_${c.windowsDepotId}.vdf`), depot(c.windowsDepotId, 'win-unpacked'));
fs.writeFileSync(path.join(outDir, `depot_build_${c.linuxDepotId}.vdf`), depot(c.linuxDepotId, 'linux-unpacked'));
fs.writeFileSync(
  path.join(outDir, `app_build_${c.appId}.vdf`),
  `"AppBuild"
{
	"AppID" "${c.appId}"
	"Desc" "System Knights ${edition} v${version}"
	"BuildOutput" "${rel(path.join(desktop, 'steam', 'steampipe', 'output'))}"
	"SetLive" "${cfg.setLiveBranch ?? ''}"
	"Depots"
	{
		"${c.windowsDepotId}" "depot_build_${c.windowsDepotId}.vdf"
		"${c.linuxDepotId}" "depot_build_${c.linuxDepotId}.vdf"
	}
}
`,
);
for (const d of ['win-unpacked', 'linux-unpacked']) {
  if (!fs.existsSync(path.join(releaseDir, d))) console.warn(`Aviso: ${c.releaseDir}/${d} não existe ainda — rode o dist correspondente.`);
}
console.log(`VDFs em ${path.relative(desktop, outDir)}`);
console.log(`Envio: steamcmd +login <usuario> +run_app_build "${path.join(outDir, `app_build_${c.appId}.vdf`)}" +quit`);
