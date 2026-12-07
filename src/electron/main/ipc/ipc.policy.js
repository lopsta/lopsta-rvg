const routePermissions = new Map([
  ["app.loadSettings", { types: new Set(["QUERY"]), roles: new Set(["main-window"]) }],
  ["app.saveSettings", { types: new Set(["COMMAND"]), roles: new Set(["main-window"]) }],
  ["app.saveWorkspace", { types: new Set(["COMMAND"]), roles: new Set(["main-window"]) }],
  ["app.openWorkspace", { types: new Set(["COMMAND"]), roles: new Set(["main-window"]) }],
  ["app.importCatalog", { types: new Set(["COMMAND"]), roles: new Set(["main-window"]) }],
  ["app.quit", { types: new Set(["COMMAND"]), roles: new Set(["main-window"]) }],
  ["app.runtimeInfo", { types: new Set(["QUERY"]), roles: new Set(["main-window"]) }],
]);

/** Authorizes route, message type and the already authenticated renderer role. */
export function assertIpcPermission({ route, type, rendererRole }) {
  const policy = routePermissions.get(route);
  if (!policy || !policy.types.has(type) || !policy.roles.has(rendererRole))
    throw new Error("IPC_ROUTE_NOT_ALLOWED");
}
