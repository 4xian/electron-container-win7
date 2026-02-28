'use strict'

const { ipcMain } = require('electron')
const Logger = require('electron-log')
const fetch = require('node-fetch')

function registerNetworkHandlers() {
  // 通用 URL 连通性测试，由调用方传入完整 url
  ipcMain.handle('network:testApi', async (_, options = {}) => {
    const { url, method = 'GET' } = options
    if (!url) {
      return { success: false, code: 1, message: '未提供测试地址' }
    }
    Logger.info(`服务测试地址: ${url}`)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 60000)
    try {
      const res = await fetch(url, { method, signal: controller.signal })
      clearTimeout(timer)
      if (res.status !== 200) {
        Logger.error(`服务测试失败: ${res.status}`)
        return { success: false, code: res.status, message: `HTTP ${res.status}` }
      }
      Logger.info(`服务测试成功: ${res.status}`)
      return { success: true, code: 0, message: '成功' }
    }
    catch (error) {
      clearTimeout(timer)
      Logger.error(`服务测试错误: ${error?.message}`)
      return { success: false, code: 1, message: error?.message }
    }
  })
}

module.exports = { registerNetworkHandlers }
