import { contract } from "./contract.js";
import { handleRuntimeInfo } from "./ipc.js";

export const endpoint = Object.freeze({
  route: contract.ROUTE,
  contract,
  handle: handleRuntimeInfo,
});
