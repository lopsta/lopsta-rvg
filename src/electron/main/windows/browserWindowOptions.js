/** Returns the restrictive BrowserWindow options mandated by the Lopsta Cosmos. */
export function createBrowserWindowOptions(preloadPath, { show = true } = {}) {
  return {
    width: 1280,
    height: 820,
    minWidth: 768,
    minHeight: 600,
    show,
    backgroundColor: "#bfbfbf",
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
    },
  };
}
