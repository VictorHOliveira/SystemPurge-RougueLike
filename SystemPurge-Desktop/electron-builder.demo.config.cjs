// Empacotamento da DEMO: mesmo app, outro nome/ID (a Steam trata a demo como um app separado)
// e saída em release-demo/. Gere o jogo antes com `npm run build:game:demo`.
const base = require('./electron-builder.config.cjs');

module.exports = {
  ...base,
  appId: `${base.appId}.demo`,
  productName: 'System Knights Demo',
  extraMetadata: { name: 'system-knights-demo', productName: 'System Knights Demo' },
  directories: { ...base.directories, output: 'release-demo' },
  files: [...base.files, 'steam.demo.config.json'],
  win: { ...base.win, artifactName: 'SystemKnightsDemo-${version}-win-${arch}.${ext}' },
  nsis: { ...base.nsis, shortcutName: 'System Knights Demo', artifactName: 'SystemKnightsDemo-Setup-${version}.${ext}' },
  linux: { ...base.linux, executableName: 'system-knights-demo', artifactName: 'SystemKnightsDemo-${version}-linux-${arch}.${ext}' },
};
