// Expõe ao jogo uma API mínima e segura (window.systemPurgeDesktop).
// O jogo detecta a versão de desktop por ela (ver src/desktop.ts).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('systemPurgeDesktop', {
  storage: {
    get: (key) => ipcRenderer.sendSync('storage:get', key),
    set: (key, value) => { ipcRenderer.sendSync('storage:set', key, value); },
    remove: (key) => { ipcRenderer.sendSync('storage:remove', key); },
    dir: ipcRenderer.sendSync('storage:dir'),
  },
  steam: {
    available: ipcRenderer.sendSync('steam:available'),
    unlockAchievement: (name) => ipcRenderer.send('steam:achievement', name),
    setRichPresence: (values) => ipcRenderer.send('steam:presence', values),
  },
  openSavesFolder: () => ipcRenderer.send('desktop:open-saves'),
  quit: () => ipcRenderer.send('desktop:quit'),
  toggleFullscreen: () => ipcRenderer.send('desktop:toggle-fullscreen'),
  isFullscreen: () => ipcRenderer.invoke('desktop:is-fullscreen'),
  platform: process.platform,
  version: ipcRenderer.sendSync('desktop:version'),
});
