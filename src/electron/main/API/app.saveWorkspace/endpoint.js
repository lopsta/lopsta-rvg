import { contract } from "./contract.js";
import { handle } from "./ipc.js";
export const endpoint = Object.freeze({ route: contract.ROUTE, contract, handle });
