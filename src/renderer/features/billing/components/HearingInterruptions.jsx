import { Alert } from "@mui/material";
import { RepeatingFields } from "./RepeatingFields.jsx";
import {
  dateInterruptions,
  interruptionMinutes,
  interruptionTime,
} from "../model/hearingInterruptions.js";

/** Edits interruption times and their explicitly chosen attribution flags. */
export function HearingInterruptions({ rows, date, onChange }) {
  return (
    <RepeatingFields
      title="Unterbrechungen der Hauptverhandlung"
      rows={rows.map((row) => ({
        ...row,
        von: interruptionTime(row.von),
        bis: interruptionTime(row.bis),
      }))}
      onChange={(next) => onChange(dateInterruptions(next, date))}
      empty={{
        von: "",
        bis: "",
        "vom-rechtsanwalt-zu-vertreten": false,
        "angeordnet-mit-konkreter-dauer-oder-fortsetzungszeitpunkt": true,
      }}
      fields={[
        { key: "von", label: "Unterbrechung von", type: "time" },
        { key: "bis", label: "Unterbrechung bis", type: "time" },
      ]}
      renderRowFooter={(row) => {
        const minutes = interruptionMinutes(row);
        return minutes > 0 && minutes < 60 ? (
          <Alert severity="info" sx={{ mt: 1.5 }}>
            Die Unterbrechung dauert {minutes} Minuten und damit weniger als 60 Minuten.
          </Alert>
        ) : null;
      }}
    />
  );
}
