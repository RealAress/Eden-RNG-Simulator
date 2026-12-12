
const { app, BrowserWindow, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

function createWindow() {
    const win = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1000,
        minHeight: 700,
        title: 'Eden RNG Simulator',
        autoHideMenuBar: true,
        backgroundColor: '#05080d'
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
