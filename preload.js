const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('katze', {
  open: () => ipcRenderer.invoke('panel:open'),
  close: () => ipcRenderer.invoke('panel:close'),
  onToggle: (fn) => ipcRenderer.on('panel:toggle', fn),
  onBlur: (fn) => ipcRenderer.on('panel:blur', fn),
  getSound: () => ipcRenderer.invoke('sound:get'),
  onSound: (fn) => ipcRenderer.on('sound:set', fn),
  dragStart: () => ipcRenderer.send('drag:start'),
  dragMove: () => ipcRenderer.send('drag:move'),
  dragEnd: () => ipcRenderer.send('drag:end'),
});
