import { Stack } from "@mui/material";
import { Field } from "../../../components/forms/Field.jsx";

/** Explicit billing-wide tax configuration, passed unchanged to the RVG package. */
export function TaxFields({ value, onChange }) {
  return (
    <Stack spacing={2}>
      <Field
        label="Steuerbehandlung"
        value={value?.modus || "unset"}
        options={{
          unset: "Bitte auswählen",
          steuerpflichtig: "Umsatzsteuerpflichtig",
          steuerfrei: "Steuerfrei",
        }}
        onChange={(modus) =>
          onChange(
            modus === "steuerpflichtig"
              ? { modus, satz: 19 }
              : modus === "steuerfrei"
                ? { modus, grund: "" }
                : null,
          )
        }
      />
      {value?.modus === "steuerpflichtig" && (
        <Field
          label="Umsatzsteuersatz (%)"
          type="number"
          value={value.satz}
          onChange={(satz) => onChange({ ...value, satz: Number(satz) })}
        />
      )}
      {value?.modus === "steuerfrei" && (
        <Field
          label="Grund der Steuerbefreiung"
          value={value.grund}
          onChange={(grund) => onChange({ ...value, grund })}
        />
      )}
    </Stack>
  );
}
