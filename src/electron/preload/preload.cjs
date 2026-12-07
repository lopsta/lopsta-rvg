"use strict";
const contextBridge = require("electron").contextBridge;
const ipcRenderer = require("electron").ipcRenderer;
const { IPC_CHANNEL } = require("../../shared/ipc/channels.cjs");

function assertMinimalMessageShape(message) {
  if (
    !message ||
    typeof message !== "object" ||
    typeof message.META?.ENDPOINT?.ROUTE !== "string"
  ) {
    throw new TypeError("Invalid Lopsta IPC message.");
  }
}

contextBridge.exposeInMainWorld("lopsta", {
  ipc: Object.freeze({
    invoke(message) {
      assertMinimalMessageShape(message);
      return ipcRenderer.invoke(IPC_CHANNEL, message);
    },
  }),
});
