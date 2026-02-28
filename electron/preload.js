'use strict'

const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  emit: (channel, ...args) => ipcRenderer.send('custom:emit', channel, ...args),

  on: (channel, func) => {
    const listener = (_event, ...args) => func(...args)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.off(channel, listener)
  },

  off: (channel, func) => ipcRenderer.off(channel, func),

  getScreenSources: options => ipcRenderer.invoke('screen:getSources', options),

  getPlatformInfo: () => ipcRenderer.invoke('app:getPlatform'),

  testApi: options => ipcRenderer.invoke('network:testApi', options),

  window: {
    resize: (winId = 'main', width, height, center) =>
      ipcRenderer.send('window:resize', winId, width, height, center),
    maximize: (winId = 'main') => ipcRenderer.send('window:maximize', winId),
    minimize: (winId = 'main') => ipcRenderer.send('window:minimize', winId),
    unminimize: (winId = 'main') => ipcRenderer.send('window:unminimize', winId),
    unmaximize: (winId = 'main') => ipcRenderer.send('window:unmaximize', winId),
    show: (winId = 'main') => ipcRenderer.send('window:show', winId),
    hide: (winId = 'main') => ipcRenderer.send('window:hide', winId),
    close: (winId = 'main') => ipcRenderer.send('window:close', winId),
    getPosition: (winId = 'main') => ipcRenderer.invoke('window:getPosition', winId),
    setPosition: (winId = 'main', x, y) => ipcRenderer.send('window:setPosition', winId, x, y),
    open: options => ipcRenderer.invoke('window:open', options)
  },

  config: {
    get: () => ipcRenderer.invoke('app:getConfig'),
    save: config => ipcRenderer.invoke('app:saveConfig', config),
    reset: () => ipcRenderer.invoke('app:resetConfig')
  },

  store: {
    get: (key, defaultValue) => ipcRenderer.invoke('store:get', key, defaultValue),
    set: (key, value) => ipcRenderer.send('store:set', key, value),
    has: key => ipcRenderer.invoke('store:has', key),
    delete: key => ipcRenderer.send('store:delete', key),
    clear: () => ipcRenderer.send('store:clear'),
    getAll: () => ipcRenderer.invoke('store:getAll'),
    getPath: () => ipcRenderer.invoke('store:getPath'),
    openEditor: () => ipcRenderer.send('store:openEditor')
  },

  update: {
    check: () => ipcRenderer.invoke('update:check'),
    download: () => ipcRenderer.invoke('update:download'),
    install: () => ipcRenderer.send('update:install'),
    getUpdateInfo: () => ipcRenderer.invoke('update:getUpdateInfo')
  }
})
