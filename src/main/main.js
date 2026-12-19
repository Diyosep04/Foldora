const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const os = require('os');
const { HistoryStore } = require('./historyStore');
const { CATEGORY_MAP, buildDefaultFolderGroups } = require('./categories');
const { previewFolder, executePlan, undoBatch } = require('./organizer');
const { FolderWatcherManager } = require('./watcher');

let mainWindow = null;
let historyStore = null;
let watcherManager = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1220,
    height: 780,
    minWidth: 940,
    minHeight: 640,
    backgroundColor: '#f8f7f4',
    title: 'Foldora — Smart Folder Organizer',
    icon: path.join(__dirname, '../../assets/icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist-renderer/index.html'));
  }
}

async function initBackend() {
  const dataDir = process.env.FOLDORA_USER_DATA_DIR
    ? path.resolve(process.env.FOLDORA_USER_DATA_DIR)
    : path.join(app.getPath('userData'), 'foldora-data');
  historyStore = new HistoryStore(dataDir);
  watcherManager = new FolderWatcherManager(historyStore);

  watcherManager.on('activity', (event) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('watcher:activity', event);
    }
  });

  watcherManager.on('status', (status) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('watcher:status', status);
    }
  });

  const config = await historyStore.getConfig();
  await watcherManager.syncFromConfig(config);
}

app.whenReady().then(async () => {
  await initBackend();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (watcherManager) watcherManager.stopAll();
  if (process.platform !== 'darwin') app.quit();
});

// --- IPC Handlers ---

ipcMain.handle('dialog:pickFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Choose a folder to organize'
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('system:quickFolders', async () => {
  const home = os.homedir();
  return [
    { label: 'Downloads', path: path.join(home, 'Downloads') },
    { label: 'Desktop', path: path.join(home, 'Desktop') },
    { label: 'Documents', path: path.join(home, 'Documents') }
  ];
});

ipcMain.handle('system:categoryPresets', async () => {
  const home = os.homedir();
  return {
    categories: [...Object.keys(CATEGORY_MAP), 'Other'],
    defaultGroups: buildDefaultFolderGroups(),
    windowsDefaults: {
      Images: { destinationPath: path.join(home, 'Pictures'), createSubfolder: false },
      Videos: { destinationPath: path.join(home, 'Videos'), createSubfolder: false },
      Audio: { destinationPath: path.join(home, 'Music'), createSubfolder: false },
      Documents: { destinationPath: path.join(home, 'Documents'), createSubfolder: false },
      Spreadsheets: { destinationPath: path.join(home, 'Documents'), createSubfolder: true },
      Presentations: { destinationPath: path.join(home, 'Documents'), createSubfolder: true }
    }
  };
});

ipcMain.handle('system:openFolder', async (_evt, folderPath) => {
  if (!folderPath) return;
  await shell.openPath(folderPath);
});

ipcMain.handle('config:get', async () => {
  const config = await historyStore.getConfig();
  return {
    ...config,
    activeWatcherIds: watcherManager.getActiveIds()
  };
});

ipcMain.handle('config:save', async (_evt, nextConfig) => {
  const saved = await historyStore.saveConfig(nextConfig);
  await watcherManager.syncFromConfig(saved);
  return {
    ...saved,
    activeWatcherIds: watcherManager.getActiveIds()
  };
});

ipcMain.handle('organizer:preview', async (_evt, { folderPath, outputFolder, mode, applyCustomRulesFirst, skipHiddenAndTemp }) => {
  const config = await historyStore.getConfig();
  return previewFolder(folderPath, {
    mode,
    outputFolder: outputFolder || '',
    rules: config.rules || [],
    categoryDestinations: config.categoryDestinations || {},
    folderGroups: config.folderGroups || null,
    applyCustomRulesFirst,
    skipHiddenAndTemp
  });
});

ipcMain.handle('organizer:execute', async (_evt, { folderPath, items }) => {
  return executePlan(folderPath, items, historyStore, 'manual');
});

ipcMain.handle('history:list', async () => {
  return historyStore.getHistory();
});

ipcMain.handle('history:undo', async (_evt, batchId) => {
  return undoBatch(batchId, historyStore);
});

ipcMain.handle('history:clear', async () => {
  await historyStore.clearHistory();
  return true;
});
