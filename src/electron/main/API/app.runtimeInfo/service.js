import { app } from "electron";

/** Returns non-sensitive process-wide runtime metadata for renderer display. */
export function getRuntimeInfo() {
  return { name: app.getName(), version: app.getVersion(), platform: process.platform };
}
