'use strict'

const process = require('node:process')
const { ipcMain } = require('electron')
const { setScreenToCenter } = require('../utils')

function registerWindowHandlers({ windows, openNewWindow }) {
  ipcMain.on('window:resize', (_, winId, width = 1280, height = 800, center = true) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      win.setSize(width, height)
      if (center) {
        setScreenToCenter(win)
      }
    }
  })

  ipcMain.on('window:maximize', (_, winId) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      if (process.platform === 'linux') {
        win.setResizable(true)
      }
      win.maximize()
    }
  })

  ipcMain.on('window:minimize', (_, winId) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      win.minimize()
    }
  })

  ipcMain.on('window:unminimize', (_, winId) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      win.restore()
    }
  })

  ipcMain.on('window:unmaximize', (_, winId) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      win.unmaximize()
    }
  })

  ipcMain.on('window:show', (_, winId) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      win.show()
    }
  })

  ipcMain.on('window:hide', (_, winId) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      win.hide()
    }
  })

  ipcMain.on('window:close', (_, winId) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      win.close()
      windows.delete(winId)
    }
  })

  ipcMain.on('window:setPosition', (_, winId, x, y) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      win.setPosition(Math.round(x), Math.round(y), false)
    }
  })

  ipcMain.handle('window:getPosition', (_, winId) => {
    const win = windows.get(winId)
    if (win && !win.isDestroyed()) {
      return win.getPosition()
    }
    return null
  })

  ipcMain.handle('window:open', (_, options = {}) => {
    return openNewWindow(options)
  })
}

module.exports = { registerWindowHandlers }
