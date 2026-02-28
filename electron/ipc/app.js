'use strict'

const { ipcMain } = require('electron')
const { getAppConfig, saveUserConfig, resetUserConfig } = require('../appConfig')
const { getPlatformInfo } = require('../utils')

function registerAppHandlers() {
  ipcMain.handle('app:getConfig', () => getAppConfig())

  ipcMain.handle('app:saveConfig', (_, newConfig) => saveUserConfig(newConfig))

  ipcMain.handle('app:resetConfig', () => resetUserConfig())

  ipcMain.handle('app:getPlatform', () => getPlatformInfo())
}

module.exports = { registerAppHandlers }
