export const contract = Object.freeze({
  API: "app",
  ACTION: "quit",
  VERSION: "v1",
  ROUTE: "app.quit",
  TYPE: "COMMAND",
  SCHEMAS: {
    REQUEST: "endpoints/app.quit/request.schema.json",
    RESPONSE: "endpoints/app.quit/response.ok.schema.json",
  },
});
