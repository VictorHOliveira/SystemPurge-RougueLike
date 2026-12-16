// Processo principal do Electron: abre a janela do jogo e serve o build de
// `app/` (gerado por `npm run build:game`) pelo protocolo app://.
const { app, BrowserWindow, ipcMain, protocol, net, Menu, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const steam = require('./steam.cjs');

// No Linux, dentro do Steam Linux Runtime (container pressure-vessel), o sandbox SUID do
// Chromium não consegue subir. O jogo só carrega conteúdo local (app://), então é seguro.
if (process.platform === 'linux' && (process.env.SteamAppId || process.env.SteamEnv || process.env.PRESSURE_VESSEL_RUNTIME)) {
  app.commandLine.appendSwitch('no-sandbox');
}

const GAME_DIR = path.join(__dirname, 'app');
// Saves: um JSON por chave. Windows: %APPDATA%\System Knights\saves (é a pasta do Steam Cloud).
const SAVE_DIR = () => path.join(app.getPath('userData'), 'saves');

function saveFile(key) {
  if (typeof key !== 'string' || !/^[a-z0-9_]{1,64}$/i.test(key)) throw new Error(`chave inválida: ${key}`);
  return path.join(SAVE_DIR(), `${key}.json`);
}
const SETTINGS_FILE = () => path.join(app.getPath('userData'), 'window.json');

// app:// precisa ser "standard" e "secure" para módulos ES, fetch e localStorage funcionarem.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

// O jogo se chamava "System Purge": na primeira execução com o nome novo, traz os saves e as
// configurações da janela da pasta antiga (%APPDATA%\System Purge → %APPDATA%\System Knights).
function migrateLegacyUserData() {
  try {
    const current = app.getPath('userData');
    const legacy = path.join(app.getPath('appData'), path.basename(current).replace('System Knights', 'System Purge'));
    if (legacy === current || !fs.existsSync(legacy)) return;
    const legacySaves = path.join(legacy, 'saves');
    const saves = path.join(current, 'saves');
    if (fs.existsSync(legacySaves) && !fs.existsSync(saves)) {
      fs.mkdirSync(saves, { recursive: true });
      for (const f of fs.readdirSync(legacySaves)) {
        if (f.endsWith('.json')) fs.copyFileSync(path.join(legacySaves, f), path.join(saves, f));
      }
    }
    const legacyWin = path.join(legacy, 'window.json');
    if (fs.existsSync(legacyWin) && !fs.existsSync(SETTINGS_FILE())) {
      fs.mkdirSync(current, { recursive: true });
      fs.copyFileSync(legacyWin, SETTINGS_FILE());
    }
  } catch (err) {
    console.error('Falha ao migrar dados do System Purge:', err);
  }
}
migrateLegacyUserData();

// Só uma instância do jogo por vez (abrir de novo foca a janela existente).
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

// Steam: se o jogo foi aberto fora da Steam numa build da Steam, a Steam o reabre.
if (!steam.initSteam({ isPackaged: app.isPackaged })) {
  app.quit();
}
// O overlay (Shift+Tab) precisa ser ativado antes de criar a janela.
steam.enableOverlay();

function loadWindowSettings() {
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE(), 'utf8'));
  } catch {
    return { fullscreen: false, width: 1280, height: 800 };
  }
}

function saveWindowSettings(win) {
  try {
    const [width, height] = win.getContentSize();
    const data = win.isFullScreen()
      ? { ...loadWindowSettings(), fullscreen: true }
      : { fullscreen: false, width, height };
    fs.writeFileSync(SETTINGS_FILE(), JSON.stringify(data));
  } catch {
    // sem permissão de escrita: só não lembra o tamanho
  }
}

function createWindow() {
  const settings = loadWindowSettings();
  const win = new BrowserWindow({
    width: settings.width ?? 1280,
    height: settings.height ?? 800,
    minWidth: 800,
    minHeight: 500,
    useContentSize: true,
    fullscreen: !!settings.fullscreen,
    backgroundColor: '#000000',
    title: 'System Knights: The Dungeon Protocol',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // O jogo não deve "dormir" quando a janela perde o foco por um instante.
      backgroundThrottling: false,
    },
  });

  win.once('ready-to-show', () => win.show());
  win.on('close', () => saveWindowSettings(win));

  // Atalhos de janela: F11 ou Alt+Enter alternam a tela cheia. F12 abre o DevTools só em desenvolvimento.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    } else if (input.key === 'F12' && !app.isPackaged) {
      win.webContents.toggleDevTools();
      event.preventDefault();
    }
  });

  // Links externos abrem no navegador; o jogo nunca navega para fora de app://.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('app://')) event.preventDefault();
  });

  win.loadURL('app://game/index.html');
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);

  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    const file = path.normalize(path.join(GAME_DIR, decodeURIComponent(pathname)));
    // Impede sair da pasta do jogo (../).
    if (!file.startsWith(GAME_DIR + path.sep)) {
      return new Response('Not found', { status: 404 });
    }
    return net.fetch(pathToFileURL(file).toString());
  });

  // Armazenamento síncrono (o jogo usa uma API igual à do localStorage).
  ipcMain.on('storage:get', (event, key) => {
    try {
      event.returnValue = fs.readFileSync(saveFile(key), 'utf8');
    } catch {
      event.returnValue = null;
    }
  });
  ipcMain.on('storage:set', (event, key, value) => {
    try {
      fs.mkdirSync(SAVE_DIR(), { recursive: true });
      const file = saveFile(key);
      // Grava num arquivo temporário e renomeia: um crash no meio nunca corrompe o save.
      fs.writeFileSync(`${file}.tmp`, String(value));
      fs.renameSync(`${file}.tmp`, file);
      event.returnValue = true;
    } catch (err) {
      console.error('Falha ao salvar', key, err);
      event.returnValue = false;
    }
  });
  ipcMain.on('storage:remove', (event, key) => {
    try {
      fs.rmSync(saveFile(key), { force: true });
    } catch {
      // nada a fazer
    }
    event.returnValue = true;
  });
  ipcMain.on('storage:dir', (event) => {
    event.returnValue = SAVE_DIR();
  });

  ipcMain.on('steam:available', (event) => {
    event.returnValue = steam.isAvailable();
  });
  ipcMain.on('steam:achievement', (_event, name) => steam.unlockAchievement(name));
  ipcMain.on('steam:presence', (_event, values) => steam.setRichPresence(values));
  ipcMain.on('desktop:open-saves', () => {
    fs.mkdirSync(SAVE_DIR(), { recursive: true });
    shell.openPath(SAVE_DIR());
  });

  ipcMain.on('desktop:quit', () => app.quit());
  ipcMain.on('desktop:toggle-fullscreen', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) win.setFullScreen(!win.isFullScreen());
  });
  ipcMain.handle('desktop:is-fullscreen', (event) => {
    return BrowserWindow.fromWebContents(event.sender)?.isFullScreen() ?? false;
  });
  ipcMain.on('desktop:version', (event) => {
    event.returnValue = app.getVersion();
  });

  const win = createWindow();
  app.on('second-instance', () => {
    if (win.isMinimized()) win.restore();
    win.focus();
  });
});

app.on('window-all-closed', () => app.quit());
