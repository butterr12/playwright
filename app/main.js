const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { download } = require('./downloader');

function createWindow() {
  const win = new BrowserWindow({
    width: 400,
    height: 340,
    resizable: false,
    title: 'UVLe Downloader',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, 'index.html'));
  win.setMenuBarVisibility(false);
}

ipcMain.handle('download', async (_event, { username, password }) => {
  try {
    const result = await download(username, password);
    return { success: true, filename: result.filename };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
