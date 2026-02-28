'use strict'

const { existsSync, readFileSync, writeFileSync } = require('node:fs')
const Logger = require('electron-log')
const { getResourcePath, getUserDataPath } = require('./utils')

let userConfigPath = null
let userConfig = {}
let defaultConfig = {}
let appConfig = {}

function getDefaultConfig(app) {
  const path = getResourcePath(app, 'config.json')
  Logger.info(`加载默认配置: ${path}`)
  if (existsSync(path)) {
    try {
      const config = JSON.parse(readFileSync(path, 'utf-8'))
      Logger.info('默认配置加载成功', JSON.stringify(config))
      return config
    }
    catch (err) {
      Logger.error('默认配置加载失败:', err)
    }
  }
  else {
    Logger.warn(`默认配置文件不存在: ${path}`)
  }
  return {}
}

function getUserConfig() {
  Logger.info(`加载用户配置: ${userConfigPath}`)
  if (existsSync(userConfigPath)) {
    try {
      const config = JSON.parse(readFileSync(userConfigPath, 'utf-8'))
      Logger.info('用户配置加载成功', JSON.stringify(config))
      return config
    }
    catch (err) {
      Logger.error('用户配置加载失败:', err)
    }
  }
  else {
    Logger.info('用户配置文件不存在，使用默认配置')
  }
  return {}
}

function mergeConfig() {
  const merged = { ...defaultConfig, ...userConfig }
  Logger.info('最终使用配置:', JSON.stringify(merged))
  return merged
}

function initConfig(app) {
  defaultConfig = getDefaultConfig(app)
  userConfigPath = getUserDataPath(app, 'electron-config.json')
  createUserConfig()
  userConfig = getUserConfig()
  appConfig = mergeConfig()
  return appConfig
}

function getAppConfig() {
  userConfig = getUserConfig()
  appConfig = mergeConfig()
  return { ...appConfig }
}

function createUserConfig() {
  try {
    if (existsSync(userConfigPath)) {
      return true
    }
    writeFileSync(userConfigPath, JSON.stringify(defaultConfig, null, 2), 'utf-8')
    Logger.info('用户配置初始化成功', JSON.stringify(defaultConfig))
    return true
  }
  catch (error) {
    Logger.error('用户配置初始化失败:', error)
    return false
  }
}

function saveUserConfig(config) {
  try {
    appConfig = { ...appConfig, ...config }
    writeFileSync(userConfigPath, JSON.stringify(appConfig, null, 2), 'utf-8')
    Logger.info('用户配置保存成功', JSON.stringify(appConfig))
    return { ...appConfig }
  }
  catch (err) {
    Logger.error('用户配置保存失败:', err)
    return false
  }
}

function resetUserConfig() {
  try {
    appConfig = { ...defaultConfig }
    writeFileSync(userConfigPath, JSON.stringify(defaultConfig, null, 2), 'utf-8')
    Logger.info('用户配置重置成功', JSON.stringify(appConfig))
    return { ...appConfig }
  }
  catch (err) {
    Logger.error('用户配置重置失败:', err)
    return false
  }
}

module.exports = {
  initConfig,
  getAppConfig,
  createUserConfig,
  saveUserConfig,
  resetUserConfig
}
