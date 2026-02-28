'use strict'

const { desktopCapturer, ipcMain } = require('electron')
const Logger = require('electron-log')

function registerScreenHandlers() {
  ipcMain.handle('screen:getSources', async (_, options = {}) => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['window', 'screen'],
        thumbnailSize: { width: 320, height: 180 },
        fetchWindowIcons: true,
        ...options
      })
      return sources.map(source => ({
        ...source,
        thumbnail: source.thumbnail.toDataURL(),
        appIcon: source.appIcon ? source.appIcon.toDataURL() : null
      }))
    }
    catch (error) {
      Logger.error('获取屏幕共享源失败:', error)
      throw error
    }
  })
}

module.exports = { registerScreenHandlers }
