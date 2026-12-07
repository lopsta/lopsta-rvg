export const contract = Object.freeze({
  API: "app",
  ACTION: "saveWorkspace",
  VERSION: "v1",
  ROUTE: "app.saveWorkspace",
  TYPE: "COMMAND",
  SCHEMAS: {
    REQUEST: "endpoints/app.saveWorkspace/request.schema.json",
    RESPONSE: "endpoints/app.saveWorkspace/response.ok.schema.json",
  },
});
