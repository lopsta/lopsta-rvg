export const contract = Object.freeze({
  API: "app",
  ACTION: "runtimeInfo",
  VERSION: "v1",
  ROUTE: "app.runtimeInfo",
  TYPE: "QUERY",
  SCHEMAS: {
    REQUEST: "endpoints/app.runtimeInfo/request.schema.json",
    RESPONSE: "endpoints/app.runtimeInfo/response.ok.schema.json",
  },
});
