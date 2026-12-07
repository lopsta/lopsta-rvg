export const contract = Object.freeze({
  API: "app",
  ACTION: "loadSettings",
  VERSION: "v1",
  ROUTE: "app.loadSettings",
  TYPE: "QUERY",
  SCHEMAS: {
    REQUEST: "endpoints/app.loadSettings/request.schema.json",
    RESPONSE: "endpoints/app.loadSettings/response.ok.schema.json",
  },
});
