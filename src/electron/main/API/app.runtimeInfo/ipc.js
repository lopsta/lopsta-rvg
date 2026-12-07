import { createOkResponse } from "../../ipc/ipc.response.js";
import { getRuntimeInfo } from "./service.js";

/** Adapts the runtime-info service result to the canonical IPC response. */
export async function handleRuntimeInfo({ message }) {
  return createOkResponse(message, getRuntimeInfo());
}
