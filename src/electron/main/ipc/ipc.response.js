/** Creates a protocol-conformant successful response. */
export function createOkResponse(request, payload) {
  return {
    META: { ...request.META, TYPE: "RESPONSE", STATUS: "OK" },
    OPTIONS: {},
    PAYLOAD: payload,
  };
}

/** Creates a sanitized protocol-conformant failure response. */
export function createRejectedResponse(request, code = "IPC_REJECTED") {
  return {
    META: {
      VERSION: request?.META?.VERSION ?? "v1",
      TYPE: "RESPONSE",
      STATUS: "REJECTED",
      REQUEST_ID: request?.META?.REQUEST_ID ?? "unknown",
      ENDPOINT: { ROUTE: request?.META?.ENDPOINT?.ROUTE ?? "unknown" },
      SENDER: { KIND: "main" },
      ERROR: { CODE: code, MESSAGE: "The request was rejected." },
    },
    OPTIONS: {},
    PAYLOAD: null,
  };
}
