const { contextBridge, ipcRenderer } = require('electron')

// File-backed persistence so chats, settings, and keys survive app restarts
// even when the local backend uses a new ephemeral loopback port.
contextBridge.exposeInMainWorld('desktopStore', {
  load: () => ipcRenderer.invoke('store:load'),
  save: (data) => ipcRenderer.invoke('store:save', data),
})
