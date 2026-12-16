// Configuração do empacotamento (electron-builder).
// Saída em release/: instalador e .zip para Windows; AppImage e .tar.gz para Linux.
const onWindows = process.platform === 'win32';

module.exports = {
  appId: 'com.victoroliver.systemknights',
  productName: 'System Knights',
  copyright: 'Victor Oliveira',
  directories: { output: 'release', buildResources: 'build' },
  files: [
    'main.cjs',
    'preload.cjs',
    'steam.cjs',
    'steam.config.json',
    'build/icon.png',
    'app/**/*',
    // arquivos só do site (redes sociais / SEO)
    '!app/banner.jpg',
    '!app/og-image.jpg',
    '!app/sitemap.xml',
  ],
  // Licenças ao lado do executável (fácil de achar para o jogador).
  extraFiles: [{ from: 'app/THIRD_PARTY_NOTICES.txt', to: 'THIRD_PARTY_NOTICES.txt' }],
  asar: true,
  // Módulo nativo da Steam e as bibliotecas do SDK precisam ficar fora do .asar.
  asarUnpack: ['node_modules/steamworks.js/**'],
  win: {
    target: [
      { target: 'nsis', arch: ['x64'] },
      { target: 'zip', arch: ['x64'] },
    ],
    icon: 'build/icon.png',
    // Gravar ícone e versão dentro do .exe exige o Windows (ou Wine).
    // Gerado em outro sistema, o .exe fica com o ícone padrão do Electron
    // (a janela do jogo usa o ícone certo mesmo assim).
    signAndEditExecutable: onWindows,
    artifactName: 'SystemKnights-${version}-win-${arch}.${ext}',
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    shortcutName: 'System Knights',
    artifactName: 'SystemKnights-Setup-${version}.${ext}',
  },
  linux: {
    target: ['AppImage', 'tar.gz'],
    category: 'Game',
    executableName: 'system-knights',
    icon: 'build/icon.png',
    artifactName: 'SystemKnights-${version}-linux-${arch}.${ext}',
  },
};
