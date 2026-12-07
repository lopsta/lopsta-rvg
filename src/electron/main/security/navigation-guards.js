/** Applies deny-by-default navigation and popup rules to one BrowserWindow. */
export function applyWindowNavigationGuards(window, { allowedOrigin }) {
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event, targetUrl) => {
    const currentUrl = window.webContents.getURL();
    if (isSameApplicationNavigation({ currentUrl, targetUrl, allowedOrigin })) return;
    event.preventDefault();
  });
}

function isSameApplicationNavigation({ currentUrl, targetUrl, allowedOrigin }) {
  if (targetUrl === currentUrl) return true;
  const target = new URL(targetUrl);
  const current = new URL(currentUrl);
  if (allowedOrigin) return target.origin === allowedOrigin;
  return (
    target.protocol === "file:" &&
    current.protocol === "file:" &&
    target.pathname === current.pathname
  );
}
