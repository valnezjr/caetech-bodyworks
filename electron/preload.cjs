const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bodyworks', {
  openProject: () => ipcRenderer.invoke('project:open'),
  saveProject: (name, text) => ipcRenderer.invoke('project:save', name, text),
  exportMesh: (name, data) => ipcRenderer.invoke('mesh:save', name, data),
  confirmDiscard: () => ipcRenderer.invoke('project:discard'),
});
