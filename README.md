# electron-container-win7

一个基于 Electron 的通用 Web 容器，将任意 Web 应用包装为原生桌面程序。支持 Windows（含 Windows 7）、macOS 与 Linux 多平台打包。

## 功能特性

- **零侵入接入**：无需修改现有 Web 应用，仅配置 URL 即可生成桌面客户端
- **Windows 7 兼容**：Electron 22（最后一个支持 Win7/8/8.1 的版本），提供 32 位安装包
- **跨平台打包**：支持 Windows x64、Windows ia32（Win7）、macOS x64/arm64、Linux x64/arm64
- **系统托盘**：最小化到托盘，支持隐藏/显示/更新/退出菜单
- **自动更新**：基于 `electron-updater`，支持检查、下载、安装全流程，进度实时通知渲染进程
- **子窗口管理**：拦截 `window.open()`，以原生 Electron 窗口打开，保持 Session 和 Cookie
- **屏幕捕获**：提供桌面/窗口源枚举接口，供渲染进程使用
- **持久化存储**：通过 `electron-store` 提供键值存储，可从渲染进程读写
- **配置热更新**：支持运行时读写用户配置文件，无需重启
- **离线构建支持**：内置 Electron 二进制缓存，可在隔离网络环境中完成 Docker 构建

## 技术栈


| 技术             | 版本    | 用途                    |
| ---------------- | ------- | ----------------------- |
| Electron         | 22.3.27 | 桌面运行时（兼容 Win7） |
| electron-builder | ^26     | 跨平台安装包打包        |
| electron-updater | ^6      | 自动更新                |
| electron-store   | ^8      | 持久化键值存储          |
| electron-log     | ^4      | 日志记录                |
| node-fetch       | ^2      | 主进程 HTTP 网络探测    |

## 项目结构

```
electron-container-win7/
├── electron/                # 主进程源码
│   ├── main.js              # 主进程入口
│   ├── preload.js           # 预加载脚本，暴露 window.electronAPI
│   ├── appConfig.js         # 配置加载/保存/重置
│   ├── update.js            # 自动更新逻辑
│   ├── events.js            # IPC 事件名常量
│   ├── utils.js             # 路径与屏幕工具函数
│   └── ipc/                 # IPC 处理模块
│       ├── index.js         # 注册所有 IPC 处理器
│       ├── app.js           # 应用配置与平台信息
│       ├── window.js        # 窗口管理
│       ├── store.js         # 持久化存储
│       ├── update.js        # 更新 IPC
│       ├── network.js       # 网络连通性测试
│       └── screen.js        # 屏幕捕获
├── public/
│   └── config.json          # 默认配置（webUrl、updateUrl 等）
├── build/                   # 打包图标资源
├── cache/                   # 离线构建缓存（Electron 二进制 + 构建工具）
├── scripts/
│   └── set-encoding.mjs     # Windows 控制台 UTF-8 编码修复
├── Dockerfile.base          # Linux 构建镜像
├── Dockerfile.win.base      # Windows 交叉编译镜像（Wine）
├── docker-compose.yml       # 多平台 Docker 构建编排
└── electron-builder.yml     # 打包配置
```

## 快速开始

### 前置要求

- Node.js >= 18.0.0
- npm

### 安装依赖

```bash
npm install
```

### 配置应用

编辑 `public/config.json`，设置目标 Web 应用地址：

```json
{
  "appName": "My App",
  "webUrl": "https://your-web-app.com",
  "updateUrl": "https://your-update-server.com/updates/",
  "ignoreCert": false
}
```


| 字段         | 说明                                             |
| ------------ | ------------------------------------------------ |
| `appName`    | 应用名称（显示在托盘 Tooltip）                   |
| `webUrl`     | 要加载的 Web 应用 URL                            |
| `updateUrl`  | 自动更新服务器路径                               |
| `ignoreCert` | 是否忽略 TLS 证书错误（内网 HTTPS 可设为`true`） |

### 开发运行

```bash
npm run dev
```

## 打包构建

### 平台支持说明


| 平台                         | 产物               | 构建方式              |
| ---------------------------- | ------------------ | --------------------- |
| Windows x64                  | NSIS 安装包 (.exe) | 本地 / Docker         |
| Windows ia32（Win7）         | NSIS 安装包 (.exe) | 本地 / Docker         |
| macOS x64（Intel）           | DMG + ZIP          | **仅限 macOS 宿主机** |
| macOS arm64（Apple Silicon） | DMG + ZIP          | **仅限 macOS 宿主机** |
| Linux x64                    | deb + rpm          | 本地 / Docker         |
| Linux arm64                  | deb + rpm          | 本地 / Docker         |

> **macOS 构建限制**：Apple 工具链（`codesign`、`xcrun` 等）只能在真实 macOS 系统上运行，无法通过 Docker/Wine 在 Linux 或 Windows 上交叉编译。macOS 包必须在 macOS 宿主机上本地执行 `pack:mac` 系列命令。

### 本地构建

```bash
# Windows x64
npm run pack:win

# Windows ia32（兼容 Win7）
npm run pack:win7

# macOS x64（Intel）— 需在 macOS 上执行
npm run pack:mac

# macOS arm64（Apple Silicon）— 需在 macOS 上执行
npm run pack:mac-arm64

# macOS 全架构（x64 + arm64）— 需在 macOS 上执行
npm run pack:mac-all

# Linux x64（生成 deb + rpm）
npm run pack:linux

# Linux arm64
npm run pack:linux-arm64

# 全平台（在 macOS 上执行时包含 macOS 包）
npm run pack:all
```

输出文件位于 `dist/` 目录下，按平台分子目录存放：

```
dist/
├── win/          # Windows x64
├── win7/         # Windows ia32（Win7）
├── mac-x64/      # macOS Intel
├── mac-arm64/    # macOS Apple Silicon
├── linux-x64/    # Linux x64
└── linux-arm64/  # Linux arm64
```

### Docker 构建（Windows / Linux 推荐）

Docker 构建适用于在 Linux 或 Windows 宿主机上构建 Windows 和 Linux 安装包，不支持 macOS 目标。

#### 1. 构建 Docker 镜像

```bash
# 构建所有构建镜像
npm run docker:all-base

# 或分别构建
npm run docker:linux-base   # Linux 构建镜像（生成 deb/rpm）
npm run docker:win-base     # Windows 构建镜像（Wine，生成 NSIS）
```

#### 2. 执行打包

```bash
# 单独构建
npm run docker:linux-x64    # Linux x64
npm run docker:linux-arm64  # Linux arm64
npm run docker:win          # Windows x64
npm run docker:win7         # Windows ia32（Win7）

# 全部 Linux + Windows（不含 macOS）
npm run docker:all
```

#### 离线/隔离环境

将cache.zip进行解压，`cache/` 目录为预置目标平台的 Electron 二进制文件及构建工具，供Docker 离线构建使用，请在构建镜像前将所需要的包下载放进`cache/electron`目录中，至于electron-builder中需要的包可在首次打包时自动联网下载：

```js
cache/electron文件: 
Win:
x64: https://cdn.npmmirror.com/binaries/electron/v22.3.27/electron-v22.3.27-win32-x64.zip
x32: https://cdn.npmmirror.com/binaries/electron/v22.3.27/electron-v22.3.27-win32-ia32.zip

Linux:
arm64: https://cdn.npmmirror.com/binaries/electron/v22.3.27/electron-v22.3.27-linux-arm64.zip
x64: https://cdn.npmmirror.com/binaries/electron/v22.3.27/electron-v22.3.27-linux-x64.zip

Mac:
darwin-arm64: https://cdn.npmmirror.com/binaries/electron/v22.3.27/electron-v22.3.27-darwin-arm64.zip
darwin-x64: https://cdn.npmmirror.com/binaries/electron/v22.3.27/electron-v22.3.27-darwin-x64.zip

```

如需迁移构建环境，可导出/导入 Docker 镜像：

```bash
# 导出镜像为 .tar
npm run docker:save-linux
npm run docker:save-win

# 在新环境加载
npm run docker:load-linux
npm run docker:load-win
```

### macOS 代码签名

未签名的 macOS 应用在首次运行时会被 Gatekeeper 拦截。有以下两种处理方式：

**方式一：跳过签名（内部分发）**

`electron-builder.yml` 中已配置 `dmg.sign: false`，打包时不进行代码签名，适合内部使用。用户安装后需在「系统设置 > 隐私与安全性」中手动允许运行。

**方式二：Apple 开发者签名（正式分发）**

需要 Apple Developer 账号，在 `electron-builder.yml` 的 `mac` 配置块中补充：

```yaml
mac:
  identity: 'Developer ID Application: Your Name (TEAMID)'
  notarize:
    teamId: 'TEAMID'
```

## 渲染进程 API

预加载脚本通过 `contextBridge` 将以下 API 暴露给渲染进程（即 Web 应用），通过 `window.electronAPI` 访问：

### 配置

```js
window.electronAPI.config.get() // 获取完整配置
window.electronAPI.config.save(config) // 保存用户配置
window.electronAPI.config.reset() // 重置为默认配置
```

### 窗口管理

```js
window.electronAPI.window.resize(width, height)
window.electronAPI.window.maximize()
window.electronAPI.window.minimize()
window.electronAPI.window.unmaximize()
window.electronAPI.window.show()
window.electronAPI.window.hide()
window.electronAPI.window.close()
window.electronAPI.window.getPosition()
window.electronAPI.window.setPosition(x, y)
window.electronAPI.window.open(url, options)
```

### 持久化存储

```js
window.electronAPI.store.get(key)
window.electronAPI.store.set(key, value)
window.electronAPI.store.has(key)
window.electronAPI.store.delete(key)
window.electronAPI.store.clear()
window.electronAPI.store.getAll()
```

### 自动更新

```js
window.electronAPI.update.check() // 检查更新
window.electronAPI.update.download() // 开始下载
window.electronAPI.update.install() // 安装并重启
window.electronAPI.update.getUpdateInfo() // 获取更新信息

// 监听更新状态事件
window.electronAPI.on('update:status', (event, data) => {
  // data.status: checking | available | not-available | downloading | downloaded | cancelled | error
  // data.progress: 下载进度（0-100）
})
```

### 其他

```js
window.electronAPI.getScreenSources(options) // 获取屏幕捕获源
window.electronAPI.getPlatformInfo() // 获取平台/版本信息
window.electronAPI.testApi(url) // 测试 URL 连通性
```

### 事件总线

```js
window.electronAPI.emit(channel, ...args)
window.electronAPI.on(channel, handler)
window.electronAPI.off(channel, handler)
```

## 快捷键


| 快捷键                 | 功能                                            |
| ---------------------- | ----------------------------------------------- |
| `F12` / `Ctrl+Shift+I` | 打开/关闭 DevTools                              |
| `Ctrl+Shift+F`         | 触发配置界面（向渲染进程发送`openConfig` 事件） |
| `Ctrl+Shift+Alt+L`     | 用系统编辑器打开持久化存储 JSON 文件            |

## 日志

日志文件位于系统 `userData` 目录下的 `logs/main.log`，单文件最大 10 MB。

- Windows：`%APPDATA%\<appName>\logs\main.log`
- macOS：`~/Library/Logs/<appName>/main.log`
- Linux：`~/.config/<appName>/logs/main.log`

## 代码规范

```bash
npm run lint      # ESLint 检查并自动修复
npm run format    # Prettier 格式化
```

## 许可证

MIT
