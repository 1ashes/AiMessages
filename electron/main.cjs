const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

let mainWindow = null
let appServer = null
let appUrl = null

// Packaged app uses "%APPDATA%\AiMessagesbyAshes" (see README for server.env).
// Keep development runs separate so they don't share a single-instance lock or cache.
app.setName('AiMessagesbyAshes')
app.setPath('userData', path.join(app.getPath('appData'), app.isPackaged ? 'AiMessagesbyAshes' : 'aimessagesbyashes-dev'))

// Carry over chats/settings from the pre-rename folder on first launch.
try {
  const oldDir = path.join(app.getPath('appData'), app.isPackaged ? 'Messages AI' : 'messages-ai-dev')
  const newDir = app.getPath('userData')
  if (oldDir !== newDir && !fs.existsSync(newDir) && fs.existsSync(oldDir)) {
    fs.mkdirSync(newDir, { recursive: true })
    for (const name of ['messages-store.json', 'server.env']) {
      const from = path.join(oldDir, name)
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(newDir, name))
    }
  }
} catch {}

if (!app.requestSingleInstanceLock()) {
  app.quit()
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

function storeFile() {
  return path.join(app.getPath('userData'), 'messages-store.json')
}

function setupStore() {
  const file = storeFile()
  ipcMain.handle('store:load', () => {
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch {
      return {}
    }
  })
  ipcMain.handle('store:save', (_event, data) => {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      const tmp = `${file}.tmp`
      fs.writeFileSync(tmp, JSON.stringify(data), 'utf8')
      fs.renameSync(tmp, file)
      return true
    } catch (err) {
      console.error('Failed to save app state:', err)
      return false
    }
  })
}

function backendDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'backend')
    : __dirname.replace(/[\\/]electron$/, '')
}

async function startBackend() {
  const dir = backendDir()
  // Allow the installed app to override the bundled key from userData (server-side only).
  const userEnv = path.join(app.getPath('userData'), 'server.env')
  if (fs.existsSync(userEnv)) {
    for (const line of fs.readFileSync(userEnv, 'utf8').split(/\r?\n/)) {
      const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line)
      if (m && process.env[m[1]] === undefined) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
      }
    }
  }

  const serverFile = path.join(dir, 'server.mjs')
  const { createAppServer } = await import(pathToFileURL(serverFile).href)
  appServer = createAppServer()
  // Stable loopback origin keeps browser localStorage (including Puter sign-in)
  // across restarts; fall back to an ephemeral port only if it is occupied.
  const preferredPort = 38187
  const listen = (port) => new Promise((resolve, reject) => {
    const onError = (err) => {
      appServer.removeListener('listening', onListening)
      reject(err)
    }
    const onListening = () => {
      appServer.removeListener('error', onError)
      resolve()
    }
    appServer.once('error', onError)
    appServer.once('listening', onListening)
    appServer.listen(port, '127.0.0.1')
  })
  try {
    await listen(preferredPort)
  } catch (err) {
    if (err.code !== 'EADDRINUSE') throw err
    await listen(0)
  }
  const { port } = appServer.address()
  return `http://127.0.0.1:${port}/`
}

function createWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    title: 'Messages',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  })

  mainWindow.once('ready-to-show', () => mainWindow.show())
  mainWindow.on('closed', () => { mainWindow = null })

  // Puter sign-in opens a popup that must stay attached to this window;
  // other external links (docs, key pages) go to the system browser.
  mainWindow.webContents.setWindowOpenHandler(({ url: target }) => {
    if (/^https:\/\/([\w-]+\.)?puter\.com\//i.test(target)) return { action: 'allow' }
    if (/^https?:\/\//i.test(target)) {
      void shell.openExternal(target)
      return { action: 'deny' }
    }
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event, target) => {
    if (!target.startsWith(url) && !target.startsWith('https://puter.com/')) {
      event.preventDefault()
      void shell.openExternal(target)
    }
  })

  void mainWindow.loadURL(url)
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null)
  setupStore()
  try {
    appUrl = await startBackend()
    createWindow(appUrl)
  } catch (err) {
    const { dialog } = require('electron')
    dialog.showErrorBox('Messages could not start', String(err?.stack || err))
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && appUrl) {
    createWindow(appUrl)
  }
})

app.on('before-quit', () => {
  if (appServer) {
    appServer.close()
    appServer = null
  }
})
