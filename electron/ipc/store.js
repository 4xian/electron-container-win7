'use strict'

const { ipcMain } = require('electron')

function registerStoreHandlers({ store }) {
  ipcMain.handle('store:get', (_, key, defaultValue) => store.get(key, defaultValue))

  ipcMain.on('store:set', (_, key, value) => store.set(key, value))

  ipcMain.handle('store:has', (_, key) => store.has(key))

  ipcMain.on('store:delete', (_, key) => store.delete(key))

  ipcMain.on('store:clear', () => store.clear())

  ipcMain.handle('store:getAll', () => store.store)

  ipcMain.handle('store:getPath', () => store.path)

  ipcMain.on('store:openEditor', () => store.openInEditor())
}

module.exports = { registerStoreHandlers }
