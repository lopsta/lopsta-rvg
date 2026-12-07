import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

// Keep every presentation/export consumer on the same corrected package headings.
const require = createRequire(import.meta.url);
const root = path.dirname(path.dirname(require.resolve("@lopsta/rvg")));
const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
if (version !== "0.1.6") {
  throw new Error("Review the single-activity heading patch for the new @lopsta/rvg version.");
}
const file = path.join(root, "src/export/index.js");
let source = fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n");
for (const [before, after] of [
  ['return stage ? `Einzeltätigkeit – ${stage}` : "Einzeltätigkeit";', 'return "Einzeltätigkeit";'],
  [
    "heading: appointment\n",
    'heading: entries.every((entry) => entry["type-of-data"] === "004")\n' +
      '                    ? (entries.length === 1 ? "Einzeltätigkeit" : "Einzeltätigkeiten")\n' +
      "                    : appointment\n",
  ],
]) {
  if (!source.includes(before) && !source.includes(after)) {
    throw new Error("Unexpected @lopsta/rvg presentation; heading patch was not applied.");
  }
  source = source.replace(before, after);
}
fs.writeFileSync(file, source);
