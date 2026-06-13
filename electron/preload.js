const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loadData: () => ipcRenderer.invoke('load-data'),
  saveData: (data) => ipcRenderer.invoke('save-data', data),
  selectBillImage: () => ipcRenderer.invoke('select-bill-image'),
  exportReport: (data) => ipcRenderer.invoke('export-report', data),
});
