
const { app, BrowserWindow, dialog, ipcMain, screen } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { autoUpdater } = require('electron-updater');

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

// Send the current app version to the website
ipcMain.handle('get-app-version', () => app.getVersion());

function createWindow() {
    const preloadPath = app.isPackaged
        ? path.join(process.resourcesPath, 'preload.js')
        : path.join(__dirname, 'preload.js');

    console.log('Preload path:', preloadPath);
    console.log('Preload file exists:', fs.existsSync(preloadPath));

    const win = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 700,
        minHeight: 500,
        title: 'Eden RNG Simulator',
        autoHideMenuBar: true,
        backgroundColor: '#05080d',
        webPreferences: {
            preload: preloadPath,
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    // Choose a default zoom based on the primary display width
    const displayWidth = screen.getPrimaryDisplay().workAreaSize.width;
    const defaultZoom = displayWidth <= 1500 ? 0.7 : 1.0;

    // Apply the default zoom after the page loads
    win.webContents.once('did-finish-load', () => {
        win.webContents.setZoomFactor(defaultZoom);
    });

    // Keyboard zoom controls
    win.webContents.on('before-input-event', (event, input) => {
        if (!input.control || input.type !== 'keyDown') return;

        const key = input.key;

        if (key === '+' || key === '=') {
            event.preventDefault();

            const currentZoom = win.webContents.getZoomFactor();
            const newZoom = Math.min(currentZoom + 0.1, 2.0);

            win.webContents.setZoomFactor(newZoom);
        }

        else if (key === '-') {
            event.preventDefault();

            const currentZoom = win.webContents.getZoomFactor();
            const newZoom = Math.max(currentZoom - 0.1, 0.5);

            win.webContents.setZoomFactor(newZoom);
        }

        else if (key === '0') {
            event.preventDefault();
            win.webContents.setZoomFactor(defaultZoom);
        }
    });

    // Detect preload errors
    win.webContents.on('preload-error', (event, preloadPath, error) => {
        console.error('PRELOAD ERROR:', preloadPath, error);
    });

    win.loadFile('index.html');
}

app.whenReady().then(() => {
    createWindow();

    if (app.isPackaged) {
        autoUpdater.checkForUpdatesAndNotify();
    }

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// Update notifications
autoUpdater.on('update-available', () => {
    dialog.showMessageBox({
        type: 'info',
        title: 'Eden RNG Simulator Update',
        message: 'A new update is available!',
        detail: 'The update is downloading automatically.'
    });
});

autoUpdater.on('update-downloaded', () => {
    dialog.showMessageBox({
        type: 'info',
        title: 'Update Ready',
        message: 'A new version has been downloaded.',
        detail: 'Eden RNG Simulator will install the update when you close the app.',
        buttons: ['OK']
    });
});

autoUpdater.on('error', (error) => {
    console.error('Auto-update error:', error);
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
