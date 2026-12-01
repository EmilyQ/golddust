'use strict';

const path = require('path');
const { app, BrowserWindow, Tray, Menu, nativeImage, dialog } = require('electron');
const { startServer } = require('./server');

const WINDOW_TITLE = '金粉知识库';
const IS_MAC = process.platform === 'darwin';

let mainWindow = null;
let serverHandle = null;
let tray = null;
let quitting = false;

function reportFatalStartError(err) {
  const message = err && err.stack ? err.stack : String(err);
  console.error('[electron] failed to start server:', message);
  if (app.isReady()) {
    dialog.showErrorBox('金粉知识库无法启动', `本地服务启动失败:\n\n${message}`);
  }
  quitting = true;
  app.quit();
  process.exit(1);
}

function shutdownServer() {
  if (!serverHandle) return;
  try {
    serverHandle.shutdown();
  } catch (err) {
    console.error('[electron] shutdown error:', err);
  }
  serverHandle = null;
}

function focusMainWindow() {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createTrayImage() {
  const iconPath = path.join(__dirname, '../../build/tray-22.png');
  const img = nativeImage.createFromPath(iconPath);
  return img.isEmpty() ? nativeImage.createEmpty() : img;
}

function setupTray() {
  if (!IS_MAC || tray) return;
  const trayImage = createTrayImage();
  if (trayImage.isEmpty()) return;
  tray = new Tray(trayImage);
  tray.setToolTip(WINDOW_TITLE);
  const menu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => focusMainWindow(),
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        quitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', () => focusMainWindow());
}

async function createWindow() {
  if (!serverHandle) {
    serverHandle = await startServer();
  }

  mainWindow = new BrowserWindow({
    title: WINDOW_TITLE,
    width: 1280,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.setTitle(WINDOW_TITLE);
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    focusMainWindow();
  });

  const url = `http://${serverHandle.host}:${serverHandle.port}/`;
  await mainWindow.loadURL(url);

  mainWindow.on('close', (event) => {
    if (IS_MAC && !quitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (!IS_MAC) {
      shutdownServer();
    }
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => focusMainWindow());

  app.whenReady().then(async () => {
    try {
      await createWindow();
      setupTray();
    } catch (err) {
      reportFatalStartError(err);
    }
  });

  app.on('window-all-closed', () => {
    if (!IS_MAC) app.quit();
  });

  app.on('before-quit', () => {
    quitting = true;
    shutdownServer();
  });

  app.on('activate', () => {
    if (mainWindow) focusMainWindow();
    else createWindow().catch(reportFatalStartError);
  });
}