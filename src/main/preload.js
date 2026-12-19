const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('foldora', {
  pickFolder: () => ipcRenderer.invoke('dialog:pickFolder'),
  getQuickFolders: () => ipcRenderer.invoke('system:quickFolders'),
  getCategoryPresets: () => ipcRenderer.invoke('system:categoryPresets'),
  openFolder: (folderPath) => ipcRenderer.invoke('system:openFolder', folderPath),
  getPathForFile: (file) => (webUtils && webUtils.getPathForFile ? webUtils.getPathForFile(file) : file.path),

  getConfig: () => ipcRenderer.invoke('config:get'),
  saveConfig: (config) => ipcRenderer.invoke('config:save', config),

  previewFolder: (payload) => ipcRenderer.invoke('organizer:preview', payload),
  executePlan: (payload) => ipcRenderer.invoke('organizer:execute', payload),

  getHistory: () => ipcRenderer.invoke('history:list'),
  undoBatch: (batchId) => ipcRenderer.invoke('history:undo', batchId),
  clearHistory: () => ipcRenderer.invoke('history:clear'),

  onWatcherActivity: (cb) => {
    const listener = (_evt, data) => cb(data);
    ipcRenderer.on('watcher:activity', listener);
    return () => ipcRenderer.removeListener('watcher:activity', listener);
  },
  onWatcherStatus: (cb) => {
    const listener = (_evt, data) => cb(data);
    ipcRenderer.on('watcher:status', listener);
    return () => ipcRenderer.removeListener('watcher:status', listener);
  }
});
