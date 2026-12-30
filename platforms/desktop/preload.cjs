const { contextBridge } = require('electron');

// Safe sandboxed bridge for desktop platform metadata and future Steamworks DLC integration.
// Keeps contextIsolation: true, nodeIntegration: false, sandbox: true.
contextBridge.exposeInMainWorld('fccDesktop', {
  platform: process.platform,
  steam: {
    available: false,
    listDlc: () => Promise.resolve([]),
    openStoreOverlay: () => Promise.resolve({ ok: false }),
  },
});
