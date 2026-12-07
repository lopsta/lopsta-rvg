import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

// Local compatibility patch until @lopsta/rvg includes single-activity travel.
// Reuse its travel schema and calculator; never synthesize an appointment fee.
const require = createRequire(import.meta.url);
const root = path.dirname(path.dirname(require.resolve("@lopsta/rvg")));
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
if (readJson("package.json").version !== "0.1.6") {
  throw new Error("Review the single-activity travel patch for the new @lopsta/rvg version.");
}

const contractFile = path.join(root, "src/shared/contract.js");
const contract = fs.readFileSync(contractFile, "utf8");
const before = '"004": Object.freeze(["gebuehren", "auslagen"])';
const after = '"004": Object.freeze(["gebuehren", "auslagen", "fahrtkosten"])';
if (!contract.includes(before) && !contract.includes(after)) {
  throw new Error("Unexpected @lopsta/rvg category contract; travel patch was not applied.");
}
const schemaFile = "schemas/schema__details__einzeltaetigkeit__straf.json";
const schema = readJson(schemaFile);
schema.properties.fahrtkosten = readJson(
  "schemas/schema__details__termin__straf.json",
).properties.fahrtkosten;
fs.writeFileSync(path.join(root, schemaFile), JSON.stringify(schema, null, 4) + "\n");
fs.writeFileSync(contractFile, contract.replace(before, after));
