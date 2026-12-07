import { createIpcMessage } from "../../../../shared/ipc/message/createIpcMessage.js";
/** Detects the sandboxed desktop bridge without adding a browser fallback. */
export const desktopAvailable = () => Boolean(globalThis.lopsta?.ipc);
/** Invokes a registered desktop endpoint using the canonical IPC envelope. */
export async function desktop(action, payload = null) {
  if (!desktopAvailable())
    throw new Error("Dateiablage und App-Einstellungen sind in der Electron-App verfügbar.");
  const response = await globalThis.lopsta.ipc.invoke(
    createIpcMessage({
      route: "app." + action,
      type: action === "loadSettings" ? "QUERY" : "COMMAND",
      payload,
    }),
  );
  if (response.META.STATUS !== "OK") throw new Error("Die Desktop-Anfrage wurde abgewiesen.");
  if (response.PAYLOAD.error) throw new Error(response.PAYLOAD.error);
  return response.PAYLOAD;
}
