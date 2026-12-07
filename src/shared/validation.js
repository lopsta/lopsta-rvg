import * as validators from "./generated/rvg-validators.js";
const details = {
  "001": validators.validate2,
  "101:002": validators.validate3,
  "102:002": validators.validate4,
  "101:003": validators.validate5,
  "102:003": validators.validate6,
  "101:004": validators.validate7,
  "102:004": validators.validate8,
};
/** Uses build-time compiled package schemas, compatible with the renderer's strict CSP. */
export function validateEntry(entry) {
  if (!validators.validate1(entry))
    throw new Error("Ungültiger Logeintrag: " + describe(validators.validate1.errors));
  const check =
    details[entry.META["type-of-case"] + ":" + entry.META["type-of-data"]] ||
    details[entry.META["type-of-data"]];
  if (!check(entry.PAYLOAD.DETAILS))
    throw new Error("Bitte Eingaben prüfen: " + describe(check.errors));
}
function describe(errors) {
  return errors.map((e) => (e.instancePath || "Eingabe") + " " + e.message).join("; ");
}
