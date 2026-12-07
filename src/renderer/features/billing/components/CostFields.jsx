import {
  Alert,
  Box,
  Button,
  Switch,
  FormControlLabel,
  Stack,
  Typography,
  Paper,
} from "@mui/material";
import { ElectronicDocuments } from "./ElectronicDocuments.jsx";
import { Field } from "../../../components/forms/Field.jsx";
import { RepeatingFields } from "./RepeatingFields.jsx";
import { formGrid } from "../model/formLayout.js";
import { isIsoMinuteDateTime } from "@lopsta/rvg";
import { absenceDateTime, absenceInput } from "../model/absenceTime.js";

const amount = { key: "betrag", label: "Tatsächlicher Betrag (€)", type: "number" };
const receipt = { key: "beleg", label: "Beleg / Referenz" };
const description = { key: "bezeichnung", label: "Bezeichnung" };

/** General expenses supported by procedure and single-activity contracts. */
export function ExpensesFields({ details, set }) {
  const expenses = details.auslagen || {};
  const repeat = (title, path, rows, empty, fields) => (
    <RepeatingFields
      title={title}
      rows={rows || []}
      onChange={(rows) => set("auslagen." + path, rows)}
      empty={empty}
      fields={fields}
    />
  );
  return (
    <Stack spacing={3}>
      {repeat(
        "Post & Telekommunikation",
        "post-telekommunikation",
        expenses["post-telekommunikation"],
        { art: "post", betrag: 0 },
        [
          {
            key: "art",
            label: "Art",
            options: { post: "Post", telekommunikation: "Telekommunikation" },
          },
          amount,
          receipt,
        ],
      )}
      <Typography variant="body2" color="text.secondary">
        Porto und Telekommunikationskosten einzeln mit Beleg erfassen. In der Gebührenberechnung
        wählen Sie für die Angelegenheit den Einzelnachweis oder die Pauschale.
      </Typography>
      {repeat(
        "Dokumentenpauschale",
        "dokumentenpauschale.kopien-ausdrucke",
        expenses.dokumentenpauschale?.["kopien-ausdrucke"],
        { alternative: "001", "schwarzweiss-seiten": 0, "farb-seiten": 0 },
        [
          {
            key: "alternative",
            label: "Verwendungszweck",
            options: {
              "001": "Aktenkopien",
              "002": "Zustellungen / Mitteilungen",
              "003": "Unterrichtung des Auftraggebers",
              "004": "Sonstige Kopien mit Einverständnis",
            },
          },
          { key: "schwarzweiss-seiten", label: "Seiten Schwarzweiß", type: "number", step: 1 },
          { key: "farb-seiten", label: "Seiten Farbe", type: "number", step: 1 },
          {
            key: "einverstaendnis-auftraggeber",
            label: "Einverständnis des Auftraggebers",
            type: "boolean",
            show: (row) => row.alternative === "004",
          },
          { key: "beschreibung", label: "Beschreibung" },
        ],
      )}
      <ElectronicDocuments
        rows={expenses.dokumentenpauschale?.["elektronische-ueberlassungen"] || []}
        onChange={(rows) => set("auslagen.dokumentenpauschale.elektronische-ueberlassungen", rows)}
      />
      {repeat("Aktenversendung", "aktenversendung", expenses.aktenversendung, { betrag: 0 }, [
        amount,
        receipt,
      ])}
      {repeat("Sonstige Auslagen", "sonstige", expenses.sonstige, { bezeichnung: "", betrag: 0 }, [
        description,
        amount,
        receipt,
      ])}
    </Stack>
  );
}

function PartialFields({ value, onChange, name }) {
  return (
    <Stack spacing={2}>
      <FormControlLabel
        label={"Nur anteilige " + name + " abrechnen"}
        control={
          <Switch
            checked={Boolean(value)}
            onChange={(e) =>
              onChange(e.target.checked ? { betrag: 0, beschreibung: "" } : undefined)
            }
          />
        }
      />
      {value && (
        <>
          <Alert severity="info">
            Der Anteilsbetrag ersetzt die gesamte Einzelberechnung in diesem Bereich. Bereits
            erfasste Einzelkosten bleiben gespeichert und werden nicht zusätzlich berechnet.
          </Alert>
          <Box sx={formGrid}>
            <Field
              label="Anteiliger Betrag (€)"
              type="number"
              value={value.betrag}
              onChange={(v) => onChange({ ...value, betrag: Number(v) })}
            />
            <Field
              label="Begründung / Aufteilung"
              value={value.beschreibung}
              onChange={(v) => onChange({ ...value, beschreibung: v })}
            />
          </Box>
        </>
      )}
    </Stack>
  );
}

/** Travel positions are grouped by cost type in the package contract. */
export function TravelFields({ details, set }) {
  const travel = {
    kfz: [],
    "andere-verkehrsmittel": [],
    parkkosten: [],
    "sonstige-auslagen-geschaeftsreise": [],
    ...details.fahrtkosten,
  };
  const change = (key, value) => {
    const next = { ...travel, [key]: value };
    if (value === undefined) delete next[key];
    set("fahrtkosten", next);
  };
  return (
    <Stack spacing={3}>
      {!travel.anteilig && (
        <>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack spacing={2}>
              <RepeatingFields
                title="Eigenes Fahrzeug"
                rows={travel.kfz}
                onChange={(rows) => change("kfz", rows)}
                empty={{ strecke: "", km: 0 }}
                fields={[
                  { key: "strecke", label: "Strecke / Reiseziel" },
                  { key: "km", label: "Kilometer", type: "number" },
                ]}
              />
              <RepeatingFields
                title="Andere Verkehrsmittel"
                rows={travel["andere-verkehrsmittel"]}
                onChange={(rows) => change("andere-verkehrsmittel", rows)}
                empty={{ bezeichnung: "Bahn", betrag: 0 }}
                fields={[description, { key: "strecke", label: "Strecke" }, amount, receipt]}
              />
            </Stack>
          </Paper>
          <RepeatingFields
            title="Parkkosten zum Kfz"
            rows={travel.parkkosten}
            empty={{ bezeichnung: "Parkkosten", betrag: 0 }}
            onChange={(rows) => change("parkkosten", rows)}
            fields={[description, { ...amount, label: "Parkkosten (€)" }, receipt]}
          />
          <RepeatingFields
            title="Weitere Geschäftsreiseauslagen / Übernachtung"
            rows={travel["sonstige-auslagen-geschaeftsreise"]}
            empty={{ bezeichnung: "", betrag: 0 }}
            onChange={(rows) => change("sonstige-auslagen-geschaeftsreise", rows)}
            fields={[description, amount, receipt]}
          />
        </>
      )}
      <PartialFields
        name="Fahrtkosten"
        value={travel.anteilig}
        onChange={(v) => change("anteilig", v)}
      />
    </Stack>
  );
}

/** Absence period and optional explicit partial allowance. */
export function AbsenceFields({ core, details, set }) {
  const absence = details.abwesenheit;
  const date = core.leistungszeit?.beginn?.slice(0, 10);
  return (
    <Stack spacing={2.5}>
      <Typography variant="h3">Tage- und Abwesenheitsgeld</Typography>
      {!absence?.anteilig && (
        <Typography variant="body2" color="text.secondary">
          Erfassen Sie die gesamte Abwesenheit von der Kanzlei, einschließlich der Reisezeit. Ohne
          Datumsangabe gilt das Datum des Termins. Für mehrtägige Abwesenheiten geben Sie Datum und
          Uhrzeit als TT.MM.JJJJTHH:MM ein.
        </Typography>
      )}
      {!absence ? (
        <Button
          variant="outlined"
          onClick={() =>
            set("abwesenheit", {
              von: absenceInput(core.leistungszeit.beginn, date),
              bis: absenceInput(core.leistungszeit.ende, date),
              ausland: false,
            })
          }
        >
          Abwesenheit erfassen
        </Button>
      ) : (
        <>
          {!absence.anteilig && (
            <>
              <Box sx={formGrid}>
                <Field
                  label="Abwesenheit von"
                  placeholder="HH:MM"
                  helperText="HH:MM oder TT.MM.JJJJTHH:MM"
                  error={
                    Boolean(absence.von) && !isIsoMinuteDateTime(absenceDateTime(absence.von, date))
                  }
                  value={absence.von}
                  onChange={(v) => set("abwesenheit.von", v)}
                />
                <Field
                  label="Abwesenheit bis"
                  placeholder="HH:MM"
                  helperText="HH:MM oder TT.MM.JJJJTHH:MM"
                  error={
                    Boolean(absence.bis) && !isIsoMinuteDateTime(absenceDateTime(absence.bis, date))
                  }
                  value={absence.bis}
                  onChange={(v) => set("abwesenheit.bis", v)}
                />
              </Box>
              <FormControlLabel
                label="Geschäftsreise ins Ausland"
                control={
                  <Switch
                    checked={absence.ausland || false}
                    onChange={(e) => set("abwesenheit.ausland", e.target.checked)}
                  />
                }
              />
            </>
          )}
          <PartialFields
            name="Tagegelder"
            value={absence.anteilig}
            onChange={(v) => set("abwesenheit.anteilig", v)}
          />
          <Button
            color="error"
            sx={{ alignSelf: "flex-start" }}
            onClick={() => set("abwesenheit", undefined)}
          >
            Abwesenheit entfernen
          </Button>
        </>
      )}
    </Stack>
  );
}
