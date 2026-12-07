/** Creates the canonical JSON-safe Lopsta request envelope. */
export function createIpcMessage({ route, type = "QUERY", payload = null, options = {} }) {
  return {
    META: {
      VERSION: "v1",
      TYPE: type,
      STATUS: "PENDING",
      REQUEST_ID: crypto.randomUUID(),
      ENDPOINT: { ROUTE: route },
      SENDER: { KIND: "renderer" },
    },
    OPTIONS: options,
    PAYLOAD: payload,
  };
}
