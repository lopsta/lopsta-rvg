import fs from "node:fs";
import Ajv from "ajv";

const ajv = new Ajv({ allErrors: true, strict: true });
const compiledSchemas = new Map();
let validateEnvelope = null;

/** Compiles the canonical request envelope schema before the first window is created. */
export function initIpcValidation() {
  validateEnvelope = compileSchema("message.schema.json");
}

/** Rejects IPC messages that do not match the canonical envelope. */
export function validateIncomingIpcMessage(message) {
  if (!validateEnvelope) throw new Error("IPC_VALIDATION_NOT_INITIALIZED");
  if (!validateEnvelope(message)) throw new Error("IPC_MESSAGE_INVALID");
}

/** Validates one route payload against the schema declared by its registered contract. */
export function validateEndpointRequest(contract, payload) {
  const validate = compileSchema(contract.SCHEMAS.REQUEST);
  if (!validate(payload)) throw new Error("IPC_PAYLOAD_INVALID");
}

/** Validates successful endpoint output before it crosses back into the renderer. */
export function validateEndpointResponse(contract, response) {
  if (response?.META?.STATUS !== "OK") return;
  const validate = compileSchema(contract.SCHEMAS.RESPONSE);
  if (!validate(response.PAYLOAD)) throw new Error("IPC_RESPONSE_INVALID");
}

function compileSchema(relativePath) {
  if (compiledSchemas.has(relativePath)) return compiledSchemas.get(relativePath);
  const file = new URL(relativePath, new URL("../../../shared/ipc/schemas/", import.meta.url));
  const schema = JSON.parse(fs.readFileSync(file, "utf8"));
  const validate = ajv.compile(schema);
  compiledSchemas.set(relativePath, validate);
  return validate;
}
