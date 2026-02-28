'use strict'

const { app } = require('electron')
const Logger = require('electron-log')
const { autoUpdater } = require('electron-updater')
const { getAppConfig } = require('./appConfig')
const Events = require('./events')

let mainWindow = null
let isChecking = false
let isDownloading = false
let updateUrl = ''

function initUpdater(win) {
  mainWindow = win
  autoUpdater.autoDownload = false
  autoUpdater.forceDevUpdateConfig = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.logger = Logger
  updateUrl = getAppConfig().updateUrl
  initEvents(autoUpdater)
}

async function setFeedURL(options = {}) {
  updateUrl = options.url || getAppConfig().updateUrl
  if (!updateUrl) {
    const message = `检查更新错误：未配置线上安装包地址！`
    Logger.error(message)
    noticeRenderer('error', { message })
    throw new Error(message)
  }
  const { provider = 'generic' } = options
  autoUpdater.setFeedURL({
    provider,
    url: updateUrl
  })
  Logger.info(`线上安装包地址: `, updateUrl)
  return true
}

function noticeRenderer(status, data) {
  data = data || {}
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(Events.UPDATE_STATUS, Object.assign({ status }, data))
  }
}

async function checkForUpdates() {
  try {
    if (isChecking) {
      const message = `已有检查进行中!`
      Logger.warn(message)
      return { success: false, message }
    }
    await setFeedURL()
    isChecking = true
    const data = await autoUpdater.checkForUpdates()
    isChecking = false
    return { success: true, data }
  }
  catch (error) {
    isChecking = false
    // Logger.error(`安装包检查更新失败: `, JSON.stringify(error))
    return { success: false, message: error?.message }
  }
}

async function downloadUpdate() {
  try {
    if (isDownloading) {
      const message = `已有下载安装包进行中!`
      return { success: false, message }
    }
    isDownloading = true
    noticeRenderer('download', { percent: 0, message: `开始下载安装包...` })
    await autoUpdater.downloadUpdate()
    isDownloading = false
    return { success: true }
  }
  catch (error) {
    isDownloading = false
    return { success: false, message: error?.message }
  }
}

function quitAndInstall() {
  Logger.info('准备退出程序并安装...')
  noticeRenderer('install', { message: '正在退出程序并安装...' })
  setTimeout(() => {
    autoUpdater.quitAndInstall(false, true)
  }, 1000)
}

function getUpdateInfo() {
  return {
    updateUrl,
    version: app.getVersion()
  }
}

function initEvents(autoUpdater) {
  autoUpdater.on('checking-for-update', () => {
    const message = '正在检查安装包是否需要更新...'
    Logger.info(message)
    noticeRenderer('checking', { message })
  })

  autoUpdater.on('update-available', (info) => {
    const message = `发现新版本: ${info.version}`
    Logger.info(message)
    noticeRenderer('available', Object.assign({}, info, { message }))
  })

  autoUpdater.on('update-not-available', (info) => {
    const message = `当前已是最新版本: ${info.version}`
    Logger.info(message)
    noticeRenderer('not-available', Object.assign({}, info, { message }))
  })

  autoUpdater.on('download-progress', (progress) => {
    const percent = Math.round(progress.percent)
    const message = `下载安装包进度: ${percent}`
    Logger.info(message)
    noticeRenderer('downloading', Object.assign({}, progress, { percent, message }))
  })

  autoUpdater.on('update-downloaded', (info) => {
    const message = `下载安装包完成: ${info.version}`
    Logger.info(message)
    noticeRenderer('downloaded', Object.assign({}, info, { message }))
  })

  autoUpdater.on('update-cancelled', (info) => {
    const message = `取消更新: ${info.version}`
    Logger.info(message)
    noticeRenderer('cancelled', { version: info.version, message })
  })

  autoUpdater.on('error', (error) => {
    const message = `更新错误: ${error && error.message}`
    Logger.error(message)
    noticeRenderer('error', { message })
    isChecking = false
    isDownloading = false
  })
}

module.exports = {
  initUpdater,
  checkForUpdates,
  downloadUpdate,
  quitAndInstall,
  getUpdateInfo
}
