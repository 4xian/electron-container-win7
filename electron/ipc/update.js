'use strict'

const { ipcMain } = require('electron')
const { checkForUpdates, downloadUpdate, quitAndInstall, getUpdateInfo } = require('../update')

function registerUpdateHandlers() {
  ipcMain.handle('update:check', () => checkForUpdates())

  ipcMain.handle('update:download', () => downloadUpdate())

  ipcMain.on('update:install', () => quitAndInstall())

  ipcMain.handle('update:getUpdateInfo', () => getUpdateInfo())
}

module.exports = { registerUpdateHandlers }
