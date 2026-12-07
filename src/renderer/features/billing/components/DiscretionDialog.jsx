import scorePresets from "../model/scorePresets.json";
import { calculateDiscretionScore } from "@lopsta/rvg";
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Slider,
  FormControlLabel,
  Switch,
  Stack,
  Typography,
} from "@mui/material";
import { scoreFields } from "../model/formRules.js";

/** Persists exactly one of the package's two explicit discretion modes. */
export function DiscretionDialog({ value, onApply, onClose }) {
  const [scores, setScores] = useState(() => ({
    ...Object.fromEntries(Object.keys(scoreFields).map((key) => [key, 50])),
    "score-total": 50,
    modus: "unabhaengig",
    ...value,
  }));
  const independent = scores.modus === "unabhaengig";
  const valueForPackage = independent
    ? { modus: "unabhaengig", "score-total": scores["score-total"] }
    : {
        modus: "gewichtet",
        ...Object.fromEntries(Object.keys(scoreFields).map((key) => [key, scores[key]])),
      };
  const calculated = calculateDiscretionScore(valueForPackage).score;
  const slider = (key, label) => (
    <Box key={key}>
      <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
        <Typography id={key + "-label"} variant="subtitle2">
          {label}
        </Typography>
        <Typography variant="subtitle2" color="primary">
          {scores[key]} / 100
        </Typography>
      </Stack>
      <Slider
        aria-labelledby={key + "-label"}
        value={scores[key]}
        min={0}
        max={100}
        step={key === "score-total" ? 0.5 : null}
        valueLabelDisplay="auto"
        marks={scorePresets[key].map((preset) => ({ value: preset.score }))}
        getAriaValueText={(score) =>
          scorePresets[key].find((preset) => preset.score === score)?.label || String(score)
        }
        onChange={(_, score) => setScores((previous) => ({ ...previous, [key]: score }))}
      />
      <Typography variant="caption">
        {scorePresets[key].find((preset) => preset.score === scores[key])?.label ||
          "Individueller Zwischenwert"}
      </Typography>
    </Box>
  );
  return (
    <Dialog open fullWidth maxWidth="sm" onClose={onClose} aria-labelledby="discretion-title">
      <DialogTitle id="discretion-title">Wahlanwalt · Ermessen nach § 14 RVG</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3} sx={{ px: 1 }}>
          <Alert severity="info">
            Wählen Sie die gewichtete Bewertung der fünf Kriterien oder einen unabhängig
            festgelegten Gesamtscore. Die Gewichtung beträgt 40 / 30 / 10 / 10 / 10 %.
          </Alert>
          <FormControlLabel
            label="Gesamtscore unabhängig einstellen"
            control={
              <Switch
                checked={independent}
                onChange={(_, checked) =>
                  setScores((previous) => ({
                    ...previous,
                    modus: checked ? "unabhaengig" : "gewichtet",
                  }))
                }
              />
            }
          />
          {independent
            ? slider("score-total", "Gesamtscore der Ermessensausübung")
            : Object.entries(scoreFields).map(([key, label]) => slider(key, label))}
          <Divider />
          <Typography aria-live="polite">Gesamtscore: {calculated} / 100</Typography>
          <Typography variant="body2" color="text.secondary">
            0 = Rahmenminimum · 50 = Mittelgebühr · 100 = Rahmenmaximum. Noch nicht erfasste
            Kriterien starten mit 50 als bearbeitbarem Vorschlag.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Abbrechen</Button>
        <Button variant="contained" onClick={() => onApply(valueForPackage)}>
          Scores übernehmen
        </Button>
      </DialogActions>
    </Dialog>
  );
}
