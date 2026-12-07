import { Box, Button, FormControlLabel, Paper, Stack, Switch, Typography } from "@mui/material";
import { Field } from "../../../components/forms/Field.jsx";
import { formGrid } from "../model/formLayout.js";

/** Each row is one identified electronic delivery; quantities stay in the package contract. */
export function ElectronicDocuments({ rows, onChange }) {
  const update = (index, value) => onChange(rows.map((row, i) => (i === index ? value : row)));
  return (
    <Stack spacing={2}>
      <Typography variant="h3">Elektronische Überlassungen</Typography>
      <Button
        onClick={() =>
          onChange([
            ...rows,
            { "arbeitsgang-id": crypto.randomUUID(), medium: "dateien", "dateien-anzahl": 1 },
          ])
        }
      >
        Arbeitsgang hinzufügen
      </Button>
      {rows.map((row, index) => (
        <Paper variant="outlined" sx={{ p: 2 }} key={row["arbeitsgang-id"]}>
          <Stack spacing={2}>
            <Typography variant="subtitle2">Arbeitsgang {index + 1}</Typography>
            <Box sx={formGrid}>
              <Field
                label="Medium"
                value={row.medium}
                options={{ dateien: "Dateien", datentraeger: "Datenträger" }}
                onChange={(medium) => {
                  const next = { ...row, medium };
                  delete next.datentraeger;
                  delete next["dateien-anzahl"];
                  if (medium === "dateien") next["dateien-anzahl"] = 1;
                  else
                    next.datentraeger = {
                      art: "USB-Stick",
                      anzahl: 1,
                      "dateien-je-datentraeger": 1,
                    };
                  update(index, next);
                }}
              />
              {row.medium === "dateien" ? (
                <Field
                  label="Anzahl Dateien"
                  type="number"
                  value={row["dateien-anzahl"]}
                  onChange={(value) => update(index, { ...row, "dateien-anzahl": Number(value) })}
                />
              ) : (
                <>
                  <Field
                    label="Art des Datenträgers"
                    value={row.datentraeger.art}
                    onChange={(art) =>
                      update(index, { ...row, datentraeger: { ...row.datentraeger, art } })
                    }
                  />
                  <Field
                    label="Anzahl Datenträger"
                    type="number"
                    value={row.datentraeger.anzahl}
                    onChange={(value) =>
                      update(index, {
                        ...row,
                        datentraeger: { ...row.datentraeger, anzahl: Number(value) },
                      })
                    }
                  />
                  <Field
                    label="Dateien je Datenträger"
                    type="number"
                    value={row.datentraeger["dateien-je-datentraeger"]}
                    onChange={(value) =>
                      update(index, {
                        ...row,
                        datentraeger: {
                          ...row.datentraeger,
                          "dateien-je-datentraeger": Number(value),
                        },
                      })
                    }
                  />
                </>
              )}
              <Field
                label="Beschreibung des Arbeitsgangs"
                value={row.beschreibung || ""}
                onChange={(beschreibung) => update(index, { ...row, beschreibung })}
              />
            </Box>
            <FormControlLabel
              label="Papierdigitalisierung mit Einverständnis des Auftraggebers"
              control={
                <Switch
                  checked={Boolean(row["papier-zu-elektronisch"])}
                  onChange={(_, checked) => {
                    const next = { ...row };
                    if (checked)
                      next["papier-zu-elektronisch"] = {
                        "schwarzweiss-seiten": 0,
                        "farb-seiten": 0,
                        "einverstaendnis-auftraggeber": true,
                      };
                    else delete next["papier-zu-elektronisch"];
                    update(index, next);
                  }}
                />
              }
            />
            {row["papier-zu-elektronisch"] && (
              <Box sx={formGrid}>
                {[
                  ["schwarzweiss-seiten", "Digitalisierte Seiten Schwarzweiß"],
                  ["farb-seiten", "Digitalisierte Seiten Farbe"],
                ].map(([key, label]) => (
                  <Field
                    key={key}
                    label={label}
                    type="number"
                    value={row["papier-zu-elektronisch"][key]}
                    onChange={(value) =>
                      update(index, {
                        ...row,
                        "papier-zu-elektronisch": {
                          ...row["papier-zu-elektronisch"],
                          [key]: Number(value),
                        },
                      })
                    }
                  />
                ))}
              </Box>
            )}
            <Button color="error" onClick={() => onChange(rows.filter((_, i) => i !== index))}>
              Arbeitsgang {index + 1} entfernen
            </Button>
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}
