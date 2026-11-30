const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bodyworks', {
  openProject: () => ipcRenderer.invoke('project:open'),
  saveProject: (name, text) => ipcRenderer.invoke('project:save', name, text),
  exportMesh: (name, data) => ipcRenderer.invoke('mesh:save', name, data),
  confirmDiscard: () => ipcRenderer.invoke('project:discard'),
  blenderStatus: () => ipcRenderer.invoke('blender:status'),
  chooseBlender: () => ipcRenderer.invoke('blender:choose'),
  exportBundle: (data, text) => ipcRenderer.invoke('blender:export', data, text),
  cancelExport: () => ipcRenderer.invoke('blender:cancel'),
  onExportLog: callback => {
    const listener=(_event,text)=>callback(text);
    ipcRenderer.on('blender:progress',listener);
    return ()=>ipcRenderer.removeListener('blender:progress',listener);
  },
});
