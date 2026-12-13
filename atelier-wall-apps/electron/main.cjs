const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const APP_NAME = 'Atelier Wall';
const APP_ID = 'com.atelierwall.studio';

app.setName(APP_NAME);
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_ID);
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

let mainWindow = null;
let cachedLastExportDir = null;

function getPreferencesPath() {
  return path.join(app.getPath('userData'), 'atelier-preferences.json');
}

async function loadLastExportDir() {
  if (cachedLastExportDir) return cachedLastExportDir;
  try {
    const raw = await fs.readFile(getPreferencesPath(), 'utf8');
    const parsed = JSON.parse(raw);
    if (typeof parsed?.lastExportDir === 'string' && parsed.lastExportDir.length > 0) {
      cachedLastExportDir = parsed.lastExportDir;
      return cachedLastExportDir;
    }
  } catch {
    // Ignore missing or unreadable preference file
  }
  return app.getPath('documents');
}

async function saveLastExportDir(dirPath) {
  cachedLastExportDir = dirPath;
  try {
    await fs.mkdir(app.getPath('userData'), { recursive: true });
    await fs.writeFile(
      getPreferencesPath(),
      JSON.stringify({ lastExportDir: dirPath }, null, 2),
      'utf8'
    );
  } catch {
    // Non-fatal preference write failure
  }
}

function sanitizeFileName(rawName) {
  const base = path.basename(String(rawName || 'atelier-export'));
  let cleaned = '';
  for (const ch of base) {
    const code = ch.charCodeAt(0);
    cleaned += code < 32 || '<>:"/\\|?*'.includes(ch) ? '-' : ch;
  }
  return cleaned.trim() || 'atelier-export';
}

function isAllowedExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isAllowedInternalUrl(rawUrl) {
  const devUrl = process.env.ATELIER_DEV_URL;
  if (devUrl && rawUrl.startsWith(devUrl)) {
    return true;
  }
  return rawUrl.startsWith('file://');
}

function resolveWindowIcon() {
  const icoPath = path.join(__dirname, '..', 'build', 'icon.ico');
  const pngPath = path.join(__dirname, '..', 'build', 'icon.png');
  return process.platform === 'win32' ? icoPath : pngPath;
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    title: APP_NAME,
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: '#0b0c0f',
    show: false,
    autoHideMenuBar: true,
    icon: resolveWindowIcon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isAllowedInternalUrl(targetUrl)) {
      event.preventDefault();
      if (isAllowedExternalUrl(targetUrl)) {
        void shell.openExternal(targetUrl);
      }
    }
  });

  const devUrl = process.env.ATELIER_DEV_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('atelier:save-file', async (_event, payload) => {
  try {
    if (!payload || typeof payload !== 'object') {
      return { saved: false, cancelled: false, error: 'Invalid export payload' };
    }

    const safeName = sanitizeFileName(payload.defaultFileName);
    const defaultDir = await loadLastExportDir();
    const defaultPath = path.join(defaultDir, safeName);
    const filters = Array.isArray(payload.filters) ? payload.filters : undefined;

    const ownerWindow =
      mainWindow && !mainWindow.isDestroyed() ? mainWindow : BrowserWindow.getFocusedWindow();

    const dialogOptions = {
      title: typeof payload.title === 'string' && payload.title ? payload.title : 'Save Export',
      defaultPath,
      filters,
    };

    const result = ownerWindow
      ? await dialog.showSaveDialog(ownerWindow, dialogOptions)
      : await dialog.showSaveDialog(dialogOptions);

    if (result.canceled || !result.filePath) {
      return { saved: false, cancelled: true };
    }

    const encoding = payload.encoding === 'base64' ? 'base64' : 'utf8';
    const rawData = typeof payload.data === 'string' ? payload.data : '';
    const buffer = Buffer.from(rawData, encoding);

    await fs.mkdir(path.dirname(result.filePath), { recursive: true });
    await fs.writeFile(result.filePath, buffer);
    await saveLastExportDir(path.dirname(result.filePath));

    return {
      saved: true,
      cancelled: false,
      filePath: result.filePath,
    };
  } catch (err) {
    return {
      saved: false,
      cancelled: false,
      error: err instanceof Error ? err.message : 'Failed to save file',
    };
  }
});

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
