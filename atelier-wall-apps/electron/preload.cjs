const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('atelierDesktop', {
  isElectron: true,
  platform: process.platform,
  saveFile: (payload) => ipcRenderer.invoke('atelier:save-file', payload),
});
