import { Field } from "../../../components/forms/Field.jsx";
import { inputOptions } from "../model/rvg.js";

/** Uses the alternatives allowed by the installed package for this stage. */
export function Completion4141({ stage, value, onChange }) {
  const alternatives = inputOptions["4141-je-stufe"][stage] ?? [];
  return (
    <Field
      label="Zusätzliche Gebühr Nr. 4141 VV RVG"
      value={value === null ? "" : value || "none"}
      options={{
        none: "Keine Gebühr",
        ...Object.fromEntries(
          alternatives.map((code) => [
            code,
            "Alternative " + Number(code) + " · " + inputOptions.erledigungsgrund__straf[code],
          ]),
        ),
      }}
      onChange={(code) => onChange(code === "none" ? undefined : code)}
    />
  );
}
