import "./patch-rvg-single-activity-travel.js";
import "./patch-rvg-single-activity-headings.js";
import fs from "node:fs";
import { format, resolveConfig } from "prettier";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import standaloneCode from "ajv/dist/standalone/index.js";
const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));
const packageRoot = path.dirname(path.dirname(require.resolve("@lopsta/rvg")));
const names = [
  "meta",
  "log-entry",
  "details__grundgebuehr",
  "details__verfahren__straf",
  "details__verfahren__owi",
  "details__termin__straf",
  "details__termin__owi",
  "details__einzeltaetigkeit__straf",
  "details__einzeltaetigkeit__owi",
  "catalog-package",
];
const ajv = new Ajv2020({ allErrors: true, strict: false, code: { source: true, esm: true } });
const validators = {};
for (const file of fs.readdirSync(path.join(packageRoot, "schemas"))) {
  if (!file.endsWith(".json") || names.some((name) => file === `schema__${name}.json`)) continue;
  ajv.addSchema(JSON.parse(fs.readFileSync(path.join(packageRoot, "schemas", file), "utf8")), file);
}
for (const [i, name] of names.entries()) {
  const file = `schema__${name}.json`;
  const schema = JSON.parse(
    fs.readFileSync(require.resolve(`@lopsta/rvg/schemas/${file}`), "utf8"),
  );
  ajv.addSchema(schema, file);
  validators[`validate${i}`] = file;
}
const billingOptions = "schema__billing-options.json";
validators.validateBillingOptions = billingOptions;
const output = path.join(root, "src/shared/generated");
fs.mkdirSync(output, { recursive: true });
const generated = standaloneCode(ajv, validators).replaceAll(
  'require("ajv/dist/runtime/ucs2length").default',
  "(ucs2lengthModule.default || ucs2lengthModule)",
);
fs.writeFileSync(
  path.join(output, "rvg-validators.js"),
  '// Generated from @lopsta/rvg schemas; regenerate with npm run generate:contracts.\nimport ucs2lengthModule from "ajv/dist/runtime/ucs2length.js";\n' +
    generated,
);
const codelists = {};
for (const name of [
  "type-of-data",
  "type-of-stage__straf",
  "type-of-stage__owi",
  "forum__straf",
  "type-of-appointment__straf",
  "type-of-appointment__owi",
  "einzeltaetigkeit__straf",
  "einzeltaetigkeit__owi",
  "wiederaufnahme-art__straf",
  "strafvollstreckung-art__straf",
  "adhaesion-art__straf",
  "erledigungsgrund__straf",
  "erledigungsgrund__owi",
  "geldbusse-grundlage__owi",
]) {
  const source = JSON.parse(
    fs.readFileSync(path.join(packageRoot, "codelists", `codelist__${name}.json`), "utf8"),
  );
  codelists[name] = Object.fromEntries(
    Object.entries(source.PAYLOAD).map(([code, item]) => [code, item.label]),
  );
}
const strafRules = JSON.parse(
  fs.readFileSync(path.join(packageRoot, "rules/rules__mapping__teil-4.json"), "utf8"),
);
codelists["adhaesion-anspruch-je-stufe"] = strafRules.PAYLOAD.adhaesion["anspruch-art-je-stufe"];
codelists["4141-je-stufe"] = strafRules.PAYLOAD["zusatz-erledigung"]["gruende-je-stufe"];
fs.writeFileSync(
  path.join(root, "src/renderer/features/billing/model/codelists.json"),
  await format(JSON.stringify(codelists), { ...(await resolveConfig(root)), parser: "json" }),
);
console.log("Package contracts and UI labels generated without runtime code compilation.");

const scorePresets = {};
for (const name of [
  "umfang",
  "schwierigkeit",
  "bedeutung",
  "einkommen",
  "haftungsrisiko",
  "total",
]) {
  const source = JSON.parse(
    fs.readFileSync(
      path.join(packageRoot, "codelists", "codelist__wahlanwalt__score__" + name + ".json"),
      "utf8",
    ),
  );
  scorePresets["score-" + name] = Object.values(source.PAYLOAD);
}
fs.writeFileSync(
  path.join(root, "src/renderer/features/billing/model/scorePresets.json"),
  JSON.stringify(scorePresets, null, 2) + "\n",
);
