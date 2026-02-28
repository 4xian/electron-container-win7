'use strict'

const { dirname, join, resolve } = require('node:path')
const process = require('node:process')
const { screen } = require('electron')

function getRootPath() {
  return resolve(__dirname, process.cwd())
}

// 获取应用安装目录
function getAppInstallPath(app) {
  if (app.isPackaged) {
    // Linux AppImage: exe路径指向临时挂载点，需通过环境变量获取实际路径
    if (process.platform === 'linux' && process.env.APPIMAGE) {
      return dirname(process.env.APPIMAGE)
    }
    // macOS: exe位于 .app/Contents/MacOS/ 内部，需回退到 .app 所在目录
    if (process.platform === 'darwin') {
      const exePath = app.getPath('exe')
      const match = exePath.match(/^(.+\.app)\//)
      return match ? dirname(match[1]) : dirname(exePath)
    }
    return dirname(app.getPath('exe'))
  }
  return process.cwd()
}

// 获取用户数据目录
// Windows: C:\Users\xxx\AppData\Roaming\{appName}
// Linux: ~/.config/{appName}
// macOS: ~/Library/Application Support/{appName}
function getUserDataPath(app, ...paths) {
  return join(app.getPath('userData'), ...paths)
}

// 获取静态资源路径(public)
function getResourcePath(app, ...paths) {
  if (app.isPackaged) {
    return join(process.resourcesPath, 'public', ...paths)
  }
  return join(process.cwd(), 'public', ...paths)
}

function setScreenToCenter(win) {
  const display = screen.getPrimaryDisplay()
  const bounds = display.bounds
  const [w, h] = win.getSize()
  const x = Math.round((bounds.width - w) / 2)
  const y = Math.round((bounds.height - h) / 2)
  win.setPosition(x, y)
}

function getPlatformInfo() {
  return {
    platform: process.platform,
    node: process.versions.node,
    chrome: process.versions.chrome,
    electron: process.versions.electron
  }
}

module.exports = {
  getRootPath,
  getAppInstallPath,
  getUserDataPath,
  getResourcePath,
  setScreenToCenter,
  getPlatformInfo
}
