import { createRequire } from "node:module";
import { ipcMain } from "electron";
import { validateIncomingIpcMessage } from "./ipc.validation.js";
import { assertTrustedRendererRequest } from "../security/trusted-renderer.js";
import { assertIpcPermission } from "./ipc.policy.js";
import { dispatchIpcMessage } from "./ipc.router.js";
import { createRejectedResponse } from "./ipc.response.js";

const require = createRequire(import.meta.url);
const { IPC_CHANNEL } = require("../../../shared/ipc/channels.cjs");
let registered = false;

/** Registers the single canonical Lopsta request/response IPC handler. */
export function registerIpcMainHandler() {
  if (registered) return;
  registered = true;
  ipcMain.handle(IPC_CHANNEL, async (event, message) => {
    try {
      validateIncomingIpcMessage(message);
      const trusted = assertTrustedRendererRequest(event);
      assertIpcPermission({
        route: message.META.ENDPOINT.ROUTE,
        type: message.META.TYPE,
        rendererRole: trusted.role,
      });
      return await dispatchIpcMessage({ event, message });
    } catch (error) {
      const code =
        typeof error?.message === "string" && error.message.startsWith("IPC_")
          ? error.message
          : "IPC_REJECTED";
      return createRejectedResponse(message, code);
    }
  });
}
