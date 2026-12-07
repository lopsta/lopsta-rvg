export const contract = Object.freeze({
  API: "app",
  ACTION: "openWorkspace",
  VERSION: "v1",
  ROUTE: "app.openWorkspace",
  TYPE: "COMMAND",
  SCHEMAS: {
    REQUEST: "endpoints/app.openWorkspace/request.schema.json",
    RESPONSE: "endpoints/app.openWorkspace/response.ok.schema.json",
  },
});
