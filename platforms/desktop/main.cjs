const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('node:path');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({ width: 1600, height: 900, backgroundColor: '#140a26', fullscreen: !process.argv.includes('--windowed'), title: 'Full Court Carnage', icon: path.join(__dirname, '../../assets/icon.png'), webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.cjs') } });
  win.loadFile(path.join(__dirname, '../../dist/index.html'));
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F11' || (i.key === 'Enter' && i.alt))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  if (process.argv.includes('--smoke')) win.webContents.once('did-finish-load', () => setTimeout(async () => { console.log('SMOKE', await win.webContents.executeJavaScript('window.__FCC ? __FCC.state : "missing"')); app.quit(); }, 2500));
});
app.on('window-all-closed', () => app.quit());
