const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  download: (username, password) => ipcRenderer.invoke('download', { username, password }),
});
