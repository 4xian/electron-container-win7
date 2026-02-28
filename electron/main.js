'use strict'

const { existsSync, mkdirSync } = require('node:fs')
const { join } = require('node:path')
const process = require('node:process')
const { app, BrowserWindow, dialog, globalShortcut, Menu, session, Tray } = require('electron')
const Logger = require('electron-log')
const Store = require('electron-store')
const { autoUpdater } = require('electron-updater')
const { initConfig } = require('./appConfig')
const Events = require('./events')
const { registerAllHandlers } = require('./ipc/index')
const { checkForUpdates, getUpdateInfo, initUpdater } = require('./update')
const { getResourcePath, getUserDataPath, setScreenToCenter } = require('./utils')

let store = null
let mainWindow = null
const trays = new Map()
const windows = new Map()
const appConfig = initConfig(app)
// const dev = !!process.env.DEV_URL

registerError()
initLogger()

const publicImages = fileName => getResourcePath(app, fileName)

store = new Store({
  name: 'electron-store',
  cwd: getUserDataPath(app)
})
Store.initRenderer()

if (appConfig.ignoreCert === true) {
  app.commandLine.appendSwitch('ignore-certificate-errors')
  Logger.info('已启用忽略所有证书错误模式')
}

// 全局错误捕获
function registerError() {
  process.on('uncaughtException', (error) => {
    Logger.error('未捕获的异常:', error)
    Logger.error('错误堆栈:', error.stack)
  })

  process.on('unhandledRejection', (reason, _promise) => {
    Logger.error('未处理的Promise拒绝:', reason)
  })
}

function initLogger() {
  const logDir = getUserDataPath(app, 'logs')
  try {
    if (!existsSync(logDir)) {
      mkdirSync(logDir, { recursive: true })
    }
  }
  catch (e) {
    console.error('创建日志目录失败:', e)
  }
  Logger.transports.file.maxSize = 10 * 1024 * 1024
  Logger.transports.file.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}] {text}'
  Logger.transports.file.resolvePath = function () {
    return join(logDir, 'main.log')
  }
  Logger.info('=====================')
  Logger.info(`应用启动版本: ${app.getVersion()}; Electron版本: ${process.versions.electron}`)
  Logger.info('=====================')
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    // frame: false,
    titleBarStyle: process.platform === 'darwin' ? 'hidden' : 'default',
    icon: publicImages('images/icon.png'),
    autoHideMenuBar: true,
    resizable: true,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      // 关闭渲染进程同源策略，解决嵌入外部网页的跨域问题
      webSecurity: false
    }
  })

  windows.set('main', mainWindow)
  createSystemTray()
  initUpdater(mainWindow)

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
    const updateUrl = getUpdateInfo().updateUrl
    const ignore = store.get('ignoreUpdate')
    if (updateUrl && !ignore) {
      setTimeout(() => {
        checkForUpdates()
      }, 2000)
    }
  })

  mainWindow.on('maximize', () => {
    mainWindow.webContents.send(Events.WINDOW_MAXIMIZE)
  })

  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send(Events.WINDOW_UNMAXIMIZE)
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    // 第三方页面内调用 window.open 时，用 Electron 子窗口打开（保留 session/cookie）
    openNewWindow({
      url: details.url,
      windows,
      preloadPath: join(__dirname, 'preload.js'),
      ...parseWindowFeatures(details.features)
    })
    return { action: 'deny' }
  })

  // 加载网页地址：开发时用 DEV_URL 环境变量，生产时用 config.json 的 webUrl
  const webUrl = appConfig.webUrl
  if (webUrl) {
    Logger.info(`加载网页地址: ${webUrl}`)
    mainWindow.loadURL(webUrl)
  }
  else {
    Logger.warn('未配置 webUrl，加载空白页')
    mainWindow.loadURL('about:blank')
  }

  if (!app.isPackaged || process.env.DEV_URL) {
    mainWindow.webContents.openDevTools()
  }
}

function createSystemTray() {
  try {
    const icon = publicImages('images/icon.png')
    const tray = new Tray(icon)
    tray.setToolTip(appConfig.appName || 'Electron Container')
    const contextMenu = Menu.buildFromTemplate([
      {
        label: '显示主界面',
        click() {
          if (mainWindow) {
            if (mainWindow.isMinimized())
              mainWindow.restore()
            mainWindow.show()
            mainWindow.focus()
          }
        }
      },
      {
        label: '隐藏主界面',
        click() {
          if (mainWindow)
            mainWindow.hide()
        }
      },
      {
        label: '检查更新',
        click() {
          checkForUpdates()
        }
      },
      {
        label: `当前版本: ${app.getVersion()}`,
        click() {}
      },
      {
        label: '退出',
        click() {
          app.quit()
        }
      }
    ])
    tray.setContextMenu(contextMenu)
    tray.on('double-click', () => {
      if (mainWindow) {
        if (mainWindow.isVisible()) {
          mainWindow.hide()
        }
        else {
          mainWindow.show()
          mainWindow.focus()
        }
      }
    })
    tray.on('right-click', () => {
      tray.popUpContextMenu()
    })
    trays.set('main', tray)
    Logger.info('系统托盘创建成功')
  }
  catch (error) {
    Logger.error('创建系统托盘失败:', error)
    throw error
  }
}

function registerGlobalShortcuts() {
  // F12 / Ctrl+Shift+I 打开开发者工具
  globalShortcut.register('F12', () => {
    const win = BrowserWindow.getFocusedWindow()
    if (win) {
      win.webContents.toggleDevTools()
    }
  })

  globalShortcut.register('CommandOrControl+Shift+I', () => {
    const win = BrowserWindow.getFocusedWindow()
    if (win) {
      win.webContents.toggleDevTools()
    }
  })

  // Ctrl+Shift+F 通知渲染层打开配置界面
  globalShortcut.register('CommandOrControl+Shift+F', () => {
    const win = BrowserWindow.getFocusedWindow()
    if (win && mainWindow) {
      mainWindow.webContents.send('openConfig')
    }
  })

  // Ctrl+Shift+Alt+L 打开 electron-store 文件
  globalShortcut.register('CommandOrControl+Shift+Alt+L', () => {
    const win = BrowserWindow.getFocusedWindow()
    if (win && store) {
      store.openInEditor()
    }
  })
}

function manageAppLifeCycle() {
  const gotTheLock = app.requestSingleInstanceLock()
  if (!gotTheLock) {
    // dialog 只能在 app ready 后使用，这里用 whenReady 包裹后退出
    app.whenReady().then(() => {
      dialog
        .showMessageBox({
          type: 'warning',
          title: '提示',
          message: '当前已有程序在运行中，请先关闭程序后再启动！',
          buttons: ['确定']
        })
        .then(() => {
          app.quit()
        })
    })
  }
  else {
    app.on('second-instance', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized())
          mainWindow.restore()
        mainWindow.show()
        mainWindow.focus()
      }
    })

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0)
        createWindow()
    })

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin')
        app.quit()
    })

    app.on('before-quit', () => {
      trays.forEach((tray) => {
        if (tray && !tray.isDestroyed()) {
          tray.destroy()
        }
      })
      trays.clear()
      if (store) {
        store.set('ignoreUpdate', false)
      }
      if (store && store.get('installOnQuit')) {
        store.set('installOnQuit', false)
        autoUpdater.quitAndInstall(false, true)
      }
    })

    app.on('will-quit', () => {
      globalShortcut.unregisterAll()
    })

    app.whenReady().then(() => {
      // 拦截所有请求：处理 OPTIONS 预检 + 动态注入 CORS 响应头
      session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
        callback({ requestHeaders: details.requestHeaders })
      })

      session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
        // 从请求头中取出实际 Origin，反射回去（兼容带 credentials 的请求）
        const origin = details.requestHeaders?.Origin || details.requestHeaders?.origin || '*'
        const responseHeaders = Object.assign({}, details.responseHeaders, {
          'Access-Control-Allow-Origin': [origin],
          'Access-Control-Allow-Methods': ['GET, POST, PUT, DELETE, OPTIONS, PATCH'],
          'Access-Control-Allow-Headers': [
            'Content-Type, Authorization, X-Requested-With, Accept, Origin'
          ],
          'Access-Control-Allow-Credentials': ['true']
        })
        // OPTIONS 预检请求直接返回 200
        if (details.method === 'OPTIONS') {
          callback({ responseHeaders, statusLine: 'HTTP/1.1 200 OK' })
        }
        else {
          callback({ responseHeaders })
        }
      })
      Logger.info('已启用 CORS 响应头注入（动态 Origin 反射）')

      registerGlobalShortcuts()
      createWindow()
    })
  }
}

/**
 * 解析 window.open 的 features 字符串，提取 width/height
 * 例如："width=800,height=600,resizable=yes"
 * @param {string} features
 * @returns {{ width?: number, height?: number, resizable?: boolean }} 解析后的窗口属性对象
 */
function parseWindowFeatures(features) {
  const result = {}
  if (!features)
    return result
  features.split(',').forEach((pair) => {
    const [key, val] = pair.trim().split('=')
    if (!key)
      return
    const k = key.trim().toLowerCase()
    const v = (val || '').trim()
    if (k === 'width' && !Number.isNaN(Number(v)))
      result.width = Number(v)
    else if (k === 'height' && !Number.isNaN(Number(v)))
      result.height = Number(v)
    else if (k === 'resizable')
      result.resizable = v !== '0' && v !== 'no' && v !== 'false'
  })
  return result
}

/**
 * 创建子窗口并加载指定 URL（主进程内部通用方法）
 * 供 setWindowOpenHandler 和 IPC handler 共同调用
 *
 * @param {object} opts
 * @param {string}  opts.url         目标页面地址
 * @param {Map}     opts.windows     全局窗口 Map
 * @param {string}  opts.preloadPath preload.js 绝对路径
 * @param {string}  [opts.title]     窗口标题
 * @param {number}  [opts.width]     窗口宽度，默认 1280
 * @param {number}  [opts.height]    窗口高度，默认 800
 * @param {boolean} [opts.center]    是否居中，默认 true
 * @param {boolean} [opts.resizable] 是否可调整大小，默认 true
 * @param {boolean} [opts.modal]     是否为模态窗口，默认 false
 * @param {string}  [opts.winId]     自定义窗口 ID，相同 ID 时复用已有窗口
 * @returns {{ success: boolean, winId: string, error?: string }} 操作结果及窗口 ID
 */
function openNewWindow(opts) {
  const {
    url,
    windows: winMap,
    preloadPath,
    title = '',
    width = 1280,
    height = 800,
    center = true,
    resizable = true,
    modal = false,
    winId
  } = opts

  if (!url) {
    Logger.warn('[openNewWindow] url is required')
    return { success: false, error: 'url is required' }
  }

  const id = winId || `child-${Date.now()}`

  // 同 ID 窗口已存在则复用
  const existing = winMap.get(id)
  if (existing && !existing.isDestroyed()) {
    existing.loadURL(url)
    existing.focus()
    return { success: true, winId: id }
  }

  const parentWin = modal ? winMap.get('main') : undefined

  const childWin = new BrowserWindow({
    width,
    height,
    show: false,
    title,
    autoHideMenuBar: true,
    resizable,
    modal: modal && !!parentWin,
    parent: modal && parentWin ? parentWin : undefined,
    webPreferences: {
      preload: preloadPath,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false
    }
  })

  winMap.set(id, childWin)

  childWin.once('ready-to-show', () => {
    childWin.show()
    if (center) {
      setScreenToCenter(childWin)
    }
  })

  childWin.on('closed', () => {
    winMap.delete(id)
    Logger.info(`[openNewWindow] 子窗口已关闭: ${id}`)
  })

  // 子窗口内部的 window.open 继续用相同逻辑处理
  childWin.webContents.setWindowOpenHandler((details) => {
    openNewWindow({
      url: details.url,
      windows: winMap,
      preloadPath,
      ...parseWindowFeatures(details.features)
    })
    return { action: 'deny' }
  })

  childWin.webContents.on('page-title-updated', (_, pageTitle) => {
    if (!title && pageTitle) {
      childWin.setTitle(pageTitle)
    }
  })

  Logger.info(`[openNewWindow] 打开子窗口 [${id}]: ${url}`)
  childWin.loadURL(url)

  return { success: true, winId: id }
}

manageAppLifeCycle()
registerAllHandlers({
  app,
  store,
  windows,
  appConfig,
  openNewWindow: opts =>
    openNewWindow({ ...opts, windows, preloadPath: join(__dirname, 'preload.js') })
})
