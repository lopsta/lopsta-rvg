const trustedRenderers = new Map();

/** Registers a BrowserWindow renderer with its role and allowed source. */
export function registerTrustedRenderer(webContents, policy) {
  trustedRenderers.set(webContents.id, { ...policy });
}

/** Removes a renderer registration after its WebContents has been destroyed. */
export function unregisterTrustedRenderer(webContentsId) {
  trustedRenderers.delete(webContentsId);
}

/** Verifies the real Electron sender before any privileged endpoint dispatch. */
export function assertTrustedRendererRequest(event) {
  const sender = event?.sender;
  if (!sender || sender.isDestroyed()) throw new Error("IPC_UNTRUSTED_RENDERER");
  const trusted = trustedRenderers.get(sender.id);
  if (!trusted) throw new Error("IPC_UNTRUSTED_RENDERER");
  const frameUrl = event?.senderFrame?.url ?? "";
  if (!isAllowedRendererUrl(frameUrl, trusted)) throw new Error("IPC_RENDERER_ORIGIN_NOT_ALLOWED");
  return trusted;
}

function isAllowedRendererUrl(frameUrl, trusted) {
  try {
    const url = new URL(frameUrl);
    if (trusted.allowedOrigin && url.origin === trusted.allowedOrigin) return true;
    return trusted.allowFileProtocol === true && url.protocol === "file:";
  } catch {
    return false;
  }
}
