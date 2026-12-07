import { useState } from "react";
import { calculateDiscretionScore } from "@lopsta/rvg";
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  FormControlLabel,
  Switch,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { Field } from "../../../components/forms/Field.jsx";
import { GermanDateTimeField } from "../../../components/forms/GermanDateTimeField.jsx";
import { ConfirmIcon, DocumentDeleteIcon } from "../../../icons/index.js";
import { useBilling } from "../state/BillingContext.js";
import { entryTitle, inputOptions } from "../model/rvg.js";
import {
  changeStage,
  compatibleProcedures,
  formProfile,
  validateForm,
  baseFeeDraft,
  baseFeeProcedures,
} from "../model/formRules.js";
import { DiscretionDialog } from "./DiscretionDialog.jsx";
import { AbsenceFields, ExpensesFields, TravelFields } from "./CostFields.jsx";
import { formGrid } from "../model/formLayout.js";
import { SpecialFeeFields } from "./SpecialFeeFields.jsx";
import { HearingInterruptions } from "./HearingInterruptions.jsx";
import { dateInterruptions } from "../model/hearingInterruptions.js";
import { absenceDraft, resolveAbsence } from "../model/absenceTime.js";

function hearingInputs(entry) {
  const { beginn = "", ende = "" } = entry.PAYLOAD.CORE.leistungszeit || {};
  return {
    date: beginn.slice(0, 10) === ende.slice(0, 10) ? beginn.slice(0, 10) : "",
    start: beginn.slice(11, 16),
    end: ende.slice(11, 16),
  };
}

function hearingPeriod({ date, start, end }) {
  return {
    beginn: date && start ? `${date}T${start}` : "",
    ende: date && end ? `${date}T${end}` : "",
  };
}

/** Local transactional editor, with separate forms for each package fee family. */
export function ComplexEditor({ entry }) {
  const { workspace, commit, setDialog, formDirty, setFormDirty } = useBilling();
  const [draft, setDraft] = useState(() => absenceDraft(entry));
  const [hearingTime, setHearingTime] = useState(() => hearingInputs(entry));
  const [selectedTab, setTab] = useState("fees");
  const [error, setError] = useState("");
  const [scoresOpen, setScoresOpen] = useState(false);
  const core = draft.PAYLOAD.CORE;
  const details = draft.PAYLOAD.DETAILS;
  const profile = formProfile(draft);
  const tab = profile.tabs.some(([key]) => key === selectedTab) ? selectedTab : "fees";
  function replace(next) {
    setDraft(next);
    setFormDirty(true);
    setError("");
  }
  function update(path, value) {
    const next = structuredClone(draft);
    const keys = path.split(".");
    let object = next;
    for (const key of keys.slice(0, -1)) {
      object[key] ??= {};
      object = object[key];
    }
    if (value === undefined) delete object[keys.at(-1)];
    else object[keys.at(-1)] = value;
    replace(next);
  }
  const setCore = (path, value) => update("PAYLOAD.CORE." + path, value);
  const setDetail = (path, value) => update("PAYLOAD.DETAILS." + path, value);
  function updateHearingTime(key, value) {
    const next = { ...hearingTime, [key]: value };
    setHearingTime(next);
    const nextDraft = structuredClone(draft);
    nextDraft.PAYLOAD.CORE.leistungszeit = hearingPeriod(next);
    if (nextDraft.PAYLOAD.DETAILS.unterbrechungen)
      nextDraft.PAYLOAD.DETAILS.unterbrechungen = dateInterruptions(
        nextDraft.PAYLOAD.DETAILS.unterbrechungen,
        next.date,
      );
    replace(nextDraft);
  }
  const period = profile.hearing ? (
    <Stack spacing={2}>
      {core.leistungszeit?.beginn &&
        core.leistungszeit?.ende &&
        core.leistungszeit.beginn.slice(0, 10) !== core.leistungszeit.ende.slice(0, 10) && (
          <Alert severity="warning">
            Der gespeicherte Termin umfasst mehrere Tage. Bitte ein Datum für diesen
            Hauptverhandlungstermin wählen.
          </Alert>
        )}
      <Box sx={{ ...formGrid, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" } }}>
        <Field
          label="Datum"
          type="date"
          required
          slotProps={{ inputLabel: { shrink: true } }}
          value={hearingTime.date}
          onChange={(v) => updateHearingTime("date", v)}
        />
        <Field
          label="Beginn"
          type="time"
          required
          slotProps={{ inputLabel: { shrink: true } }}
          value={hearingTime.start}
          onChange={(v) => updateHearingTime("start", v)}
        />
        <Field
          label="Ende"
          type="time"
          required
          slotProps={{ inputLabel: { shrink: true } }}
          value={hearingTime.end}
          onChange={(v) => updateHearingTime("end", v)}
        />
      </Box>
    </Stack>
  ) : (
    <Box sx={formGrid}>
      <GermanDateTimeField
        label={profile.type === "003" ? "Terminbeginn" : "Leistungsbeginn"}
        defaultTime={profile.type === "002" ? "00:00" : undefined}
        value={core.leistungszeit?.beginn || ""}
        onChange={(v) => setCore("leistungszeit.beginn", v)}
      />
      <GermanDateTimeField
        label={profile.type === "003" ? "Terminende" : "Leistungsende"}
        defaultTime={profile.type === "002" ? "23:59" : undefined}
        value={core.leistungszeit?.ende || ""}
        onChange={(v) =>
          setCore("leistungszeit.ende", profile.type === "002" && v === "" ? undefined : v)
        }
        helperText={
          profile.type === "002" ? "Optional · bei laufendem Verfahren offen lassen" : undefined
        }
      />
    </Box>
  );
  function apply() {
    try {
      const next = baseFeeDraft(draft);
      if (profile.hearing) {
        if (!hearingTime.date || !hearingTime.start || !hearingTime.end)
          throw new Error("Bitte Datum, Beginn und Ende des Hauptverhandlungstermins eingeben.");
        next.PAYLOAD.CORE.leistungszeit = hearingPeriod(hearingTime);
        if (next.PAYLOAD.DETAILS.unterbrechungen)
          next.PAYLOAD.DETAILS.unterbrechungen = dateInterruptions(
            next.PAYLOAD.DETAILS.unterbrechungen,
            hearingTime.date,
          );
      }
      if (next.PAYLOAD.DETAILS.abwesenheit)
        next.PAYLOAD.DETAILS.abwesenheit = resolveAbsence(
          next.PAYLOAD.DETAILS.abwesenheit,
          next.PAYLOAD.CORE.leistungszeit?.beginn?.slice(0, 10),
        );
      validateForm(next, workspace.entries);
      commit(next);
      setError("");
    } catch (failure) {
      setError(failure.message);
    }
  }
  return (
    <Box
      sx={{
        minWidth: 0,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.paper",
      }}
    >
      <Box sx={{ p: 2.5, pb: 2 }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Box>
            <Typography variant="overline" color="text.secondary">
              Gebühren bearbeiten
            </Typography>
            <Typography variant="h2">{entryTitle(draft)}</Typography>
          </Box>
          <Chip
            size="small"
            variant="outlined"
            label={formDirty ? "Nicht übernommen" : "Erfasst"}
            color={formDirty ? "warning" : "default"}
          />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {profile.type === "001"
            ? "Einmalige Einarbeitung · dem Verfahren zugeordnet"
            : `${draft.meta?.stelle?.bezeichnung || "Neue Tätigkeit"} · ${draft.meta?.aktenzeichen || "Ohne Aktenzeichen"}`}
        </Typography>
      </Box>
      <Tabs
        value={tab}
        onChange={(_, value) => setTab(value)}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="Eingabebereiche"
        sx={{ px: 1, borderBottom: 1, borderColor: "divider" }}
      >
        {profile.tabs.map(([key, label]) => (
          <Tab
            key={key}
            value={key}
            label={label}
            id={"category-" + key}
            aria-controls={"panel-" + key}
          />
        ))}
      </Tabs>
      <Box
        role="tabpanel"
        id={"panel-" + tab}
        aria-labelledby={"category-" + tab}
        sx={{ flex: 1, overflowY: "auto", p: 2.5 }}
      >
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {tab === "fees" && (
          <Stack spacing={2.5}>
            {profile.type === "001" && (
              <Field
                label="Zugeordnetes Verfahren für Grundgebühr"
                value={core["context-ref"] || "none"}
                options={{
                  none: "Bitte Verfahren wählen",
                  ...Object.fromEntries(
                    baseFeeProcedures(workspace.entries, draft.META["type-of-case"]).map((item) => [
                      item.META.id,
                      `${entryTitle(item)} · ${item.meta?.aktenzeichen || item.PAYLOAD.CORE.leistungszeit.beginn}`,
                    ]),
                  ),
                }}
                onChange={(id) => setCore("context-ref", id === "none" ? undefined : id)}
              />
            )}
            {profile.hasStage && (
              <>
                <Typography variant="subtitle2">
                  {profile.hearing
                    ? "Hauptverhandlung & Rechtszug"
                    : "Verfahren & Gebührenzuordnung"}
                </Typography>
                <Box sx={formGrid}>
                  <Field
                    label="Verfahrensstufe"
                    value={core["type-of-stage"] || ""}
                    options={profile.stageOptions}
                    onChange={(v) => replace(changeStage(draft, v))}
                  />
                  {profile.hasForum && (
                    <Field
                      label={
                        profile.stage === "005"
                          ? "Gerichtsgruppe des ersten Rechtszugs"
                          : "Gerichtsgruppe"
                      }
                      value={core.forum || ""}
                      options={inputOptions.forum__straf}
                      onChange={(v) => {
                        const next = structuredClone(draft);
                        next.PAYLOAD.CORE.forum = v;
                        delete next.PAYLOAD.CORE["context-ref"];
                        replace(next);
                      }}
                    />
                  )}
                </Box>
                {!profile.owi && profile.stage === "003" && (
                  <Typography variant="body2" color="text.secondary">
                    Berufung vor dem Landgericht · einheitliche Gebühren ohne Spruchkörperauswahl.
                  </Typography>
                )}
                {!profile.owi && profile.stage === "004" && (
                  <Typography variant="body2" color="text.secondary">
                    Revision vor OLG oder BGH · dieselbe Gebührenfamilie. Das konkrete Gericht
                    erfassen Sie unter Metadaten.
                  </Typography>
                )}
                {profile.type === "003" && (
                  <Field
                    label="Zugeordnete Verfahrensposition"
                    value={core["context-ref"] || "automatic"}
                    options={{
                      automatic: "Automatische Zuordnung",
                      ...Object.fromEntries(
                        compatibleProcedures(draft, workspace.entries).map((item) => [
                          item.META.id,
                          `${entryTitle(item)} · ${item.meta?.aktenzeichen || item.PAYLOAD.CORE.leistungszeit.beginn}`,
                        ]),
                      ),
                    }}
                    onChange={(v) => setCore("context-ref", v === "automatic" ? undefined : v)}
                  />
                )}
                {profile.type === "003" && !profile.hearing && !profile.special && (
                  <Field
                    label="Art des Termins außerhalb der Hauptverhandlung"
                    value={details["type-of-appointment"]}
                    options={profile.appointmentOptions}
                    onChange={(v) => setDetail("type-of-appointment", v)}
                  />
                )}
                {profile.special && (
                  <Alert severity="info">
                    {profile.stage === "006"
                      ? "Die Gebühr dieses Termins richtet sich nach der Art des zugeordneten Strafvollstreckungsverfahrens."
                      : "Dieser Termin gehört zum Wiederaufnahmeverfahren und wird nach dessen eigener Gebührenregel behandelt."}
                  </Alert>
                )}
                {profile.type === "003" && !profile.owi && !profile.hearing && !profile.special && (
                  <Typography variant="body2" color="text.secondary">
                    Nr. 4102/4103: mehrere Termine an einem Tag zählen als ein Termin; die Gebühr
                    entsteht je Verfahrensabschnitt für bis zu drei Termine einmal. Bei Haftterminen
                    muss über Anordnung oder Fortdauer verhandelt worden sein.
                  </Typography>
                )}
                <Divider />
              </>
            )}
            {profile.type !== "001" && period}
            <Typography variant="subtitle2">Gebührenmerkmale</Typography>
            <Box sx={formGrid}>
              {profile.hasCustody && (
                <FormControlLabel
                  label="Haft · mit Zuschlag"
                  control={
                    <Switch
                      checked={Boolean(core.haft)}
                      onChange={(_, value) => setCore("haft", value)}
                    />
                  }
                />
              )}
              <FormControlLabel
                label="Pflichtverteidigung"
                control={
                  <Switch
                    checked={Boolean(core.pflichtverteidigung)}
                    onChange={(_, value) => setCore("pflichtverteidigung", value)}
                  />
                }
              />
              <Typography variant="caption" color="text.secondary">
                {core.pflichtverteidigung
                  ? "Gebühren für bestellte / beigeordnete Verteidigung"
                  : "Wahlanwaltsgebühren"}
              </Typography>
            </Box>
            {!core.pflichtverteidigung &&
              !(profile.type === "004" && details["type-of-single-activity"] === "501") && (
                <Stack
                  direction="row"
                  spacing={2}
                  sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}
                >
                  <Box>
                    <Typography variant="subtitle2">Ermessen des Wahlanwalts</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {core.wahlanwalt?.ermessen
                        ? `Gesamtscore ${calculateDiscretionScore(core.wahlanwalt.ermessen).score} / 100 · 50 = Mittelgebühr`
                        : "Bitte Scores festlegen."}
                    </Typography>
                  </Box>
                  <Button variant="outlined" onClick={() => setScoresOpen(true)}>
                    Scores anpassen
                  </Button>
                </Stack>
              )}
            {profile.hasFine && (
              <Box sx={formGrid}>
                <Field
                  label="Maßgebliche Geldbuße (€)"
                  type="number"
                  value={details.geldbusse?.bemessungsbetrag ?? ""}
                  onChange={(v) =>
                    setDetail("geldbusse", {
                      ...details.geldbusse,
                      bemessungsbetrag: Number(v),
                      grundlage: details.geldbusse?.grundlage || "001",
                    })
                  }
                />
                <Field
                  label="Grundlage der Geldbuße"
                  value={details.geldbusse?.grundlage || "001"}
                  options={Object.fromEntries(
                    Object.entries(inputOptions["geldbusse-grundlage__owi"]).filter(
                      ([key]) => profile.stage === "001" || key === "001",
                    ),
                  )}
                  onChange={(v) => setDetail("geldbusse.grundlage", v)}
                />
              </Box>
            )}
            {profile.type === "004" && (
              <Field
                label="Einzeltätigkeit"
                value={details["type-of-single-activity"]}
                options={
                  inputOptions[profile.owi ? "einzeltaetigkeit__owi" : "einzeltaetigkeit__straf"]
                }
                onChange={(v) => {
                  const next = structuredClone(draft);
                  const d = next.PAYLOAD.DETAILS;
                  d["type-of-single-activity"] = v;
                  if (v === "501")
                    d["vermoegensrechtlicher-anspruch"] ??= { art: "001", gegenstandswert: 0 };
                  else delete d["vermoegensrechtlicher-anspruch"];
                  replace(next);
                }}
              />
            )}
            <SpecialFeeFields profile={profile} details={details} core={core} set={setDetail} />
            {profile.hearing && !profile.owi && core.pflichtverteidigung && (
              <>
                <Divider />
                <Typography variant="body2" color="text.secondary">
                  Für Längenzuschläge sind Terminbeginn, Terminende und anrechenbare Unterbrechungen
                  maßgeblich.
                </Typography>
                <HearingInterruptions
                  rows={details.unterbrechungen || []}
                  date={hearingTime.date}
                  onChange={(rows) => setDetail("unterbrechungen", rows)}
                />
              </>
            )}
          </Stack>
        )}
        {tab === "expenses" && <ExpensesFields details={details} set={setDetail} />}
        {tab === "travel" && <TravelFields details={details} set={setDetail} />}
        {tab === "absence" && <AbsenceFields core={core} details={details} set={setDetail} />}
        {tab === "metadata" && (
          <Stack spacing={2.5}>
            <Typography variant="subtitle2">Metadaten der Position</Typography>
            <Box sx={formGrid}>
              {!profile.hearing && (
                <Field
                  label="Art der Stelle"
                  value={draft.meta?.stelle?.art || "gericht"}
                  options={{
                    gericht: "Gericht",
                    staatsanwaltschaft: "Staatsanwaltschaft",
                    bussgeldbehoerde: "Bußgeldbehörde",
                    vollstreckungsbehoerde: "Vollstreckungsbehörde",
                    sonstige: "Sonstige",
                  }}
                  onChange={(v) =>
                    update("meta.stelle", {
                      ...draft.meta?.stelle,
                      art: v,
                      bezeichnung: draft.meta?.stelle?.bezeichnung || "",
                    })
                  }
                />
              )}
              <Field
                label="Stelle / Gericht"
                value={draft.meta?.stelle?.bezeichnung}
                onChange={(v) =>
                  update(
                    "meta.stelle",
                    v
                      ? {
                          ...draft.meta?.stelle,
                          art: profile.hearing ? "gericht" : draft.meta?.stelle?.art || "gericht",
                          bezeichnung: v,
                        }
                      : undefined,
                  )
                }
              />
              <Field
                label="Aktenzeichen"
                value={draft.meta?.aktenzeichen}
                onChange={(v) => update("meta.aktenzeichen", v || undefined)}
              />
              <Field
                label="Rubrum"
                value={draft.meta?.rubrum}
                onChange={(v) => update("meta.rubrum", v || undefined)}
              />
            </Box>
            <Divider />
            <Typography variant="caption" color="text.secondary">
              Position-ID: {draft.META.id} · Angelegt: {draft.META.created}
            </Typography>
          </Stack>
        )}
      </Box>
      <Stack
        direction="row"
        spacing={1}
        sx={{
          justifyContent: "space-between",
          alignItems: "center",
          px: 2.5,
          py: 1.5,
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        <Button
          size="small"
          color="inherit"
          startIcon={<DocumentDeleteIcon size={18} />}
          disabled={formDirty}
          onClick={() => setDialog("delete-complex")}
        >
          Löschen
        </Button>
        <Stack direction="row" spacing={1}>
          <Button
            disabled={!formDirty}
            onClick={() => {
              setDraft(absenceDraft(entry));
              setHearingTime(hearingInputs(entry));
              setFormDirty(false);
              setError("");
            }}
          >
            Verwerfen
          </Button>
          <Button
            variant="contained"
            disabled={!formDirty}
            startIcon={<ConfirmIcon size={18} />}
            onClick={apply}
          >
            Übernehmen
          </Button>
        </Stack>
      </Stack>
      {scoresOpen && (
        <DiscretionDialog
          value={core.wahlanwalt?.ermessen}
          onClose={() => setScoresOpen(false)}
          onApply={(value) => {
            setCore("wahlanwalt.ermessen", value);
            setScoresOpen(false);
          }}
        />
      )}
    </Box>
  );
}
