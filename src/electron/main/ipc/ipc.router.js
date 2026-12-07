import { getApiEndpoint } from "../API/api.registry.js";
import { validateEndpointRequest, validateEndpointResponse } from "./ipc.validation.js";

/** Dispatches an already envelope-validated and authorized message to its registered endpoint. */
export async function dispatchIpcMessage({ event, message }) {
  const endpoint = getApiEndpoint(message.META.ENDPOINT.ROUTE);
  if (!endpoint) throw new Error("IPC_ROUTE_NOT_REGISTERED");
  validateEndpointRequest(endpoint.contract, message.PAYLOAD);
  const response = await endpoint.handle({ event, message });
  validateEndpointResponse(endpoint.contract, response);
  return response;
}
