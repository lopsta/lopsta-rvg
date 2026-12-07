import { BrowserWindow, app, dialog } from "electron";
import { fileURLToPath } from "node:url";
import { createBrowserWindowOptions } from "./browserWindowOptions.js";
import {
  registerTrustedRenderer,
  unregisterTrustedRenderer,
} from "../security/trusted-renderer.js";
import { applyWindowNavigationGuards } from "../security/navigation-guards.js";
import { createIpcMessage } from "../../../shared/ipc/message/createIpcMessage.js";
import { inspectRenderer } from "./renderer-smoke.js";

const preloadPath = fileURLToPath(new URL("../../../../dist/preload/preload.cjs", import.meta.url));
const productionHtml = fileURLToPath(
  new URL("../../../../dist/renderer/index.html", import.meta.url),
);

/** Creates, hardens, loads and registers the application's primary trusted renderer. */
export async function createMainWindow() {
  const e2e = process.argv.includes("--cosmos-e2e");
  const window = new BrowserWindow(createBrowserWindowOptions(preloadPath, { show: !e2e }));
  if (e2e) {
    window.webContents.once("preload-error", (_event, _path, error) => {
      console.error("E2E preload failed:", error);
      app.exit(1);
    });
    window.webContents.once("render-process-gone", (_event, details) => {
      console.error("E2E renderer exited:", details.reason);
      app.exit(1);
    });
  }
  window.webContents.on("will-prevent-unload", (event) => {
    const response = dialog.showMessageBoxSync(window, {
      type: "warning",
      buttons: ["Weiterarbeiten", "Änderungen verwerfen und schließen"],
      defaultId: 0,
      cancelId: 0,
      title: "Ungespeicherte Änderungen",
      message: "Die Abrechnung enthält ungespeicherte Eingaben.",
    });
    if (response === 1) event.preventDefault();
  });
  const rendererId = window.webContents.id;
  const devUrl = resolveDevelopmentUrl();
  registerTrustedRenderer(window.webContents, {
    role: "main-window",
    allowedOrigin: devUrl ? new URL(devUrl).origin : null,
    allowFileProtocol: !devUrl,
  });
  applyWindowNavigationGuards(window, { allowedOrigin: devUrl ? new URL(devUrl).origin : null });
  window.webContents.once("destroyed", () => unregisterTrustedRenderer(rendererId));

  if (devUrl) await window.loadURL(devUrl);
  else await window.loadFile(productionHtml);

  if (e2e) {
    const request = createIpcMessage({ route: "app.runtimeInfo" });
    const expected = {
      name: app.getName(),
      version: app.getVersion(),
      platform: process.platform,
      testProfile: Boolean(process.env.LOPSTA_SMOKE_DATA_DIR),
    };
    await window.webContents.executeJavaScript(
      `(${inspectRenderer.toString()})(${JSON.stringify(request)}, ${JSON.stringify(expected)})`,
    );
    const settingsRequest = createIpcMessage({ route: "app.loadSettings" });
    const settingsResponse = await window.webContents.executeJavaScript(
      "window.lopsta.ipc.invoke(" + JSON.stringify(settingsRequest) + ")",
    );
    if (
      settingsResponse?.META?.STATUS !== "OK" ||
      settingsResponse.PAYLOAD.error ||
      !Array.isArray(settingsResponse.PAYLOAD.fonts)
    )
      throw new Error("E2E: desktop settings IPC failed.");
    if (
      process.platform === "win32" &&
      (settingsResponse.PAYLOAD.fontError || !settingsResponse.PAYLOAD.fonts.length)
    )
      throw new Error("E2E: Windows font discovery failed.");
    console.log(
      "E2E: application UI, runtime IPC, desktop settings and " +
        settingsResponse.PAYLOAD.fonts.length +
        " installed fonts verified.",
    );
    app.exit(0);
  }
  return window;
}

function resolveDevelopmentUrl() {
  if (app.isPackaged || process.env.NODE_ENV !== "development") return null;
  const raw = process.env.LOPSTA_DEV_SERVER_URL;
  if (!raw) return null;
  const url = new URL(raw);
  if (url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname)) {
    throw new Error("LOPSTA_DEV_SERVER_URL must use loopback HTTP in development.");
  }
  return url.toString();
}
