import { openWorkspace } from "./service.js";
import { createOkResponse } from "../../ipc/ipc.response.js";
/** Adapts the desktop service response and controlled failures to the IPC contract. */
export async function handle({ message, event }) {
  try {
    return createOkResponse(message, await openWorkspace(message.PAYLOAD, event));
  } catch (error) {
    return createOkResponse(message, {
      error: error.code ? "Dateizugriff fehlgeschlagen (" + error.code + ")." : error.message,
    });
  }
}
