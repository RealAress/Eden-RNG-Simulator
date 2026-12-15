const { contextBridge, ipcRenderer } = require('electron');

console.log('EDEN PRELOAD: SCRIPT STARTED');

contextBridge.exposeInMainWorld('edenApp', {
    getVersion: () => ipcRenderer.invoke('get-app-version')
});

console.log('EDEN PRELOAD: API EXPOSED');
