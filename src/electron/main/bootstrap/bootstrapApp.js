import { app, Menu, session } from "electron";
import { initIpcValidation } from "../ipc/ipc.validation.js";
import { registerIpcMainHandler } from "../ipc/ipc.main-handler.js";
import { createMainWindow } from "../windows/createMainWindow.js";

/** Initializes all security and contract infrastructure before the main window is shown. */
export async function bootstrapApp() {
  initIpcValidation();
  registerIpcMainHandler();
  Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) =>
    callback(false),
  );
  await createMainWindow();
  app.on("window-all-closed", () => app.quit());
}
