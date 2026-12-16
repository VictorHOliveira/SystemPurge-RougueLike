// Integração com a Steam (Steamworks) via steamworks.js.
// Tudo aqui é opcional: sem Steam aberta, sem App ID ou fora da Steam, o jogo roda normal
// e as chamadas viram no-op.
const fs = require('node:fs');
const path = require('node:path');

let client = null;
let steamworks = null;

function isDemoBuild() {
  try {
    return /demo/i.test(require('./package.json').productName || '');
  } catch {
    return false;
  }
}

function configuredAppId() {
  try {
    // A demo tem App ID próprio na Steam.
    const file = isDemoBuild() ? 'steam.demo.config.json' : 'steam.config.json';
    const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));
    return Number(cfg.appId) || 0;
  } catch {
    return 0;
  }
}

/**
 * Inicializa antes de criar a janela. Retorna false se o jogo deve fechar porque a Steam
 * vai reabri-lo (restartAppIfNecessary), o que garante que a versão da Steam rode pela Steam.
 */
function initSteam({ isPackaged }) {
  const envAppId = Number(process.env.SteamAppId) || 0;
  const appId = envAppId || configuredAppId();
  if (!appId) {
    console.log('[steam] sem App ID: rodando sem Steam.');
    return true;
  }
  try {
    steamworks = require('steamworks.js');
    if (isPackaged && !envAppId && steamworks.restartAppIfNecessary(appId)) {
      return false;
    }
    client = steamworks.init(appId);
    console.log('[steam] conectado como', client.localplayer.getName());
  } catch (err) {
    console.warn('[steam] indisponível:', err && err.message);
    client = null;
  }
  return true;
}

/** Overlay da Steam (Shift+Tab) dentro da janela do Electron. Chamar depois de initSteam. */
function enableOverlay() {
  if (!client || !steamworks) return;
  try {
    steamworks.electronEnableSteamOverlay();
  } catch (err) {
    console.warn('[steam] overlay indisponível:', err && err.message);
  }
}

function isAvailable() {
  return !!client;
}

function unlockAchievement(name) {
  if (!client || typeof name !== 'string') return false;
  try {
    if (client.achievement.isActivated(name)) return true;
    return client.achievement.activate(name);
  } catch (err) {
    console.warn('[steam] conquista falhou', name, err && err.message);
    return false;
  }
}

function setRichPresence(values) {
  if (!client || !values || typeof values !== 'object') return;
  try {
    for (const [key, value] of Object.entries(values)) {
      client.localplayer.setRichPresence(String(key), value == null ? undefined : String(value));
    }
  } catch (err) {
    console.warn('[steam] rich presence falhou', err && err.message);
  }
}

module.exports = { initSteam, enableOverlay, isAvailable, unlockAchievement, setRichPresence };
