import { Box, Switch, FormControlLabel, Stack, Typography } from "@mui/material";
import { Field } from "../../../components/forms/Field.jsx";
import { inputOptions } from "../model/rvg.js";
import { Completion4141 } from "./Completion4141.jsx";
import { adhesionParts } from "../model/formRules.js";
import { formGrid } from "../model/formLayout.js";

/** Additional fee facts and stage-specific details from the package contracts. */
export function SpecialFeeFields({ profile, details, set }) {
  const { owi, stage, type } = profile;
  const toggle = (key, label, defaults) => (
    <FormControlLabel
      label={label}
      control={
        <Switch
          checked={Boolean(details[key])}
          onChange={(e) => set(key, e.target.checked ? defaults : undefined)}
        />
      }
    />
  );
  const amount = (key, label = "Gegenstandswert (€)") => (
    <Field
      label={label}
      type="number"
      value={details[key]?.gegenstandswert}
      onChange={(v) => set(key + ".gegenstandswert", Number(v))}
    />
  );
  if (type === "004")
    return (
      <Stack spacing={2}>
        <Field
          label="Beschreibung der Einzeltätigkeit"
          value={details.beschreibung}
          multiline
          onChange={(v) => set("beschreibung", v || undefined)}
        />
        {!owi && details["type-of-single-activity"] === "501" && (
          <Box sx={formGrid}>
            <Field
              label="Vermögensrechtlicher Anspruch"
              value={details["vermoegensrechtlicher-anspruch"]?.art || ""}
              options={inputOptions["adhaesion-art__straf"]}
              onChange={(v) => set("vermoegensrechtlicher-anspruch.art", v)}
            />
            {amount("vermoegensrechtlicher-anspruch")}
          </Box>
        )}
      </Stack>
    );
  if (type !== "002") return null;
  if (!owi && ["005", "006"].includes(stage))
    return (
      <Field
        label={stage === "005" ? "Abschnitt der Wiederaufnahme" : "Art der Strafvollstreckung"}
        value={details[stage === "005" ? "wiederaufnahme" : "strafvollstreckung"]?.art || ""}
        options={
          inputOptions[
            stage === "005" ? "wiederaufnahme-art__straf" : "strafvollstreckung-art__straf"
          ]
        }
        onChange={(v) =>
          set((stage === "005" ? "wiederaufnahme" : "strafvollstreckung") + ".art", v)
        }
      />
    );
  if (owi && ["005", "006"].includes(stage)) return null;
  const owiCodes =
    stage === "001"
      ? ["001", "002", "003"]
      : stage === "003"
        ? ["001", "004"]
        : ["001", "004", "005"];
  const reasons = Object.fromEntries(
    owiCodes.map((code) => [code, inputOptions.erledigungsgrund__owi[code]]),
  );
  const row = (label, control, fields) => (
    <Box
      role="group"
      aria-label={label}
      sx={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
        gap: 2,
        alignItems: "center",
      }}
    >
      {control}
      <Box sx={{ minWidth: 0 }}>{fields}</Box>
    </Box>
  );
  const feeRow = (key, label, defaults, fields) =>
    row(label, toggle(key, label, defaults), details[key] && fields);
  const adhesion = adhesionParts(details.adhaesion);
  const claimArt = inputOptions["adhaesion-anspruch-je-stufe"][stage];
  function adhesionRow(key, label) {
    function updatePart(value) {
      const next = { ...adhesion };
      if (value) next[key] = value;
      else delete next[key];
      set("adhaesion", Object.keys(next).length ? next : undefined);
    }
    return row(
      label,
      <FormControlLabel
        label={label}
        control={
          <Switch
            checked={Boolean(adhesion[key])}
            onChange={(e) => updatePart(e.target.checked ? { gegenstandswert: 0 } : undefined)}
          />
        }
      />,
      adhesion[key] && (
        <Field
          label="Gegenstandswert (€)"
          type="number"
          value={adhesion[key].gegenstandswert}
          onChange={(v) => updatePart({ gegenstandswert: Number(v) })}
        />
      ),
    );
  }
  return (
    <Stack spacing={2}>
      <Typography variant="subtitle2">Zusätzliche Gebührentatbestände</Typography>
      {owi ? (
        feeRow(
          "erledigung",
          "Erledigung durch anwaltliche Mitwirkung",
          {},
          <Stack spacing={2}>
            <Field
              label="Erledigungsgrund"
              value={details.erledigung?.grund ?? ""}
              options={reasons}
              onChange={(v) => set("erledigung.grund", v)}
            />
            <Field
              label="Anwaltliche Mitwirkung"
              value={
                details.erledigung?.["anwaltliche-mitwirkung"] === undefined
                  ? ""
                  : String(details.erledigung["anwaltliche-mitwirkung"])
              }
              options={{ true: "Ja", false: "Nein" }}
              onChange={(v) => set("erledigung.anwaltliche-mitwirkung", v === "true")}
            />
            <Field
              label="Hauptverhandlung bestimmt"
              value={
                details.erledigung?.["hauptverhandlung-bestimmt"] === undefined
                  ? ""
                  : String(details.erledigung["hauptverhandlung-bestimmt"])
              }
              options={{ true: "Ja", false: "Nein" }}
              onChange={(v) => {
                const completion = {
                  ...details.erledigung,
                  "hauptverhandlung-bestimmt": v === "true",
                };
                if (v === "false") delete completion["hauptverhandlung-datum"];
                set("erledigung", completion);
              }}
            />
            {details.erledigung?.["hauptverhandlung-bestimmt"] === true && (
              <Field
                label="Datum der Hauptverhandlung"
                type="date"
                slotProps={{ inputLabel: { shrink: true } }}
                value={details.erledigung["hauptverhandlung-datum"] ?? ""}
                onChange={(v) => set("erledigung.hauptverhandlung-datum", v || undefined)}
              />
            )}
            <Field
              label="Erledigungsdatum"
              type="date"
              slotProps={{ inputLabel: { shrink: true } }}
              value={details.erledigung?.["erledigung-datum"] ?? ""}
              onChange={(v) => set("erledigung.erledigung-datum", v || undefined)}
            />
          </Stack>,
        )
      ) : (
        <Completion4141
          stage={stage}
          value={details.erledigung?.grund}
          onChange={(grund) => set("erledigung", grund ? { grund } : undefined)}
        />
      )}
      {feeRow(
        "einziehung",
        "Tätigkeit im Zusammenhang mit Einziehung",
        { gegenstandswert: 0 },
        amount("einziehung"),
      )}
      {!owi && (
        <>
          {claimArt &&
            adhesionRow(
              "anspruch",
              "Adhäsionsanspruch (Nr. " + (claimArt === "002" ? "4144" : "4143") + " VV RVG)",
            )}
          {adhesionRow("beschwerde", "Beschwerde nach § 406 Abs. 5 Satz 2 StPO (Nr. 4145 VV RVG)")}
          {feeRow("privatklage-einigung", "Einigung im Privatklageverfahren", { erfolgt: true })}
        </>
      )}
    </Stack>
  );
}
