import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { Field } from "../../../components/forms/Field.jsx";
import { CreateIcon, DeleteIcon } from "../../../icons/index.js";
/** Edits repeatable package detail arrays, preserving every field not edited by the user. */
export function RepeatingFields({ title, rows, onChange, empty, fields, renderRowFooter }) {
  return (
    <Box>
      <Stack
        direction="row"
        sx={[
          {
            justifyContent: "space-between",
            alignItems: "center",
          },
          {
            mb: 1.5,
          },
        ]}
      >
        <Typography variant="h3">{title}</Typography>
        <Button
          size="small"
          startIcon={<CreateIcon size={16} />}
          onClick={() => onChange([...rows, structuredClone(empty)])}
        >
          Hinzufügen
        </Button>
      </Stack>
      {!rows.length && (
        <Paper
          variant="outlined"
          sx={{
            p: 2,
            bgcolor: "action.hover",
          }}
        >
          <Typography variant="body2" color="text.secondary">
            Noch keine Einträge erfasst.
          </Typography>
        </Paper>
      )}
      <Stack spacing={1.5}>
        {rows.map((row, i) => (
          <Paper
            key={i}
            variant="outlined"
            sx={{
              p: 2,
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "flex-start",
              }}
            >
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    md: "1fr 1fr",
                  },
                  gap: 2,
                  flex: 1,
                }}
              >
                {fields
                  .filter((field) => !field.show || field.show(row))
                  .map((field) =>
                    field.type === "boolean" ? (
                      <FormControlLabel
                        key={field.key}
                        label={field.label}
                        control={
                          <Checkbox
                            checked={row[field.key] || false}
                            onChange={(e) =>
                              onChange(
                                rows.map((item, index) =>
                                  index === i ? { ...item, [field.key]: e.target.checked } : item,
                                ),
                              )
                            }
                          />
                        }
                      />
                    ) : (
                      <Field
                        key={field.key}
                        label={field.label}
                        value={row[field.key] ?? ""}
                        type={field.type || "text"}
                        helperText={field.helperText}
                        options={field.options}
                        onChange={(value) =>
                          onChange(
                            rows.map((item, index) =>
                              index === i
                                ? {
                                    ...item,
                                    [field.key]: field.type === "number" ? Number(value) : value,
                                  }
                                : item,
                            ),
                          )
                        }
                        slotProps={
                          field.type === "number"
                            ? {
                                htmlInput: {
                                  min: field.min ?? 0,
                                  step: field.step ?? "any",
                                },
                              }
                            : field.type === "time"
                              ? { inputLabel: { shrink: true } }
                              : undefined
                        }
                      />
                    ),
                  )}
              </Box>
              <IconButton
                aria-label={title + " Eintrag " + (i + 1) + " entfernen"}
                size="small"
                onClick={() => onChange(rows.filter((_, index) => index !== i))}
              >
                <DeleteIcon size={18} />
              </IconButton>
            </Stack>
            {renderRowFooter?.(row, i)}
          </Paper>
        ))}
      </Stack>
    </Box>
  );
}
