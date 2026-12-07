export const contract = Object.freeze({
  API: "app",
  ACTION: "saveSettings",
  VERSION: "v1",
  ROUTE: "app.saveSettings",
  TYPE: "COMMAND",
  SCHEMAS: {
    REQUEST: "endpoints/app.saveSettings/request.schema.json",
    RESPONSE: "endpoints/app.saveSettings/response.ok.schema.json",
  },
});
