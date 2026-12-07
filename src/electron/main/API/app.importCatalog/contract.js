export const contract = Object.freeze({
  API: "app",
  ACTION: "importCatalog",
  VERSION: "v1",
  ROUTE: "app.importCatalog",
  TYPE: "COMMAND",
  SCHEMAS: {
    REQUEST: "endpoints/app.importCatalog/request.schema.json",
    RESPONSE: "endpoints/app.importCatalog/response.ok.schema.json",
  },
});
