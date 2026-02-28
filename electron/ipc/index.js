'use strict'

const { registerAppHandlers } = require('./app')
const { registerNetworkHandlers } = require('./network')
const { registerScreenHandlers } = require('./screen')
const { registerStoreHandlers } = require('./store')
const { registerUpdateHandlers } = require('./update')
const { registerWindowHandlers } = require('./window')

function registerAllHandlers(ctx) {
  registerWindowHandlers(ctx)
  registerStoreHandlers(ctx)
  registerAppHandlers()
  registerScreenHandlers()
  registerNetworkHandlers()
  registerUpdateHandlers()
}

module.exports = { registerAllHandlers }
