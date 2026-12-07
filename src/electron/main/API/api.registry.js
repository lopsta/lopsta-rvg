import { endpoint as loadSettings } from "./app.loadSettings/endpoint.js";
import { endpoint as saveSettings } from "./app.saveSettings/endpoint.js";
import { endpoint as saveWorkspace } from "./app.saveWorkspace/endpoint.js";
import { endpoint as openWorkspace } from "./app.openWorkspace/endpoint.js";
import { endpoint as importCatalog } from "./app.importCatalog/endpoint.js";
import { endpoint as quit } from "./app.quit/endpoint.js";
import { endpoint as runtimeInfo } from "./app.runtimeInfo/endpoint.js";

const apiRegistry = new Map(
  [runtimeInfo, loadSettings, saveSettings, saveWorkspace, openWorkspace, importCatalog, quit].map(
    (endpoint) => [endpoint.route, endpoint],
  ),
);

/** Returns only explicitly registered endpoints. */
export function getApiEndpoint(route) {
  return apiRegistry.get(route) ?? null;
}
