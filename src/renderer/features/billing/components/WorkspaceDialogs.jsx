import { upgradeImportedEntries } from "../../../../shared/importEntries.js";
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useBilling } from "../state/BillingContext.js";
import { assertEntries, billingExport, download, newEntry, defaultTax } from "../model/rvg.js";
import { desktop, desktopAvailable } from "../model/desktop.js";
import { resolveCatalog } from "../../../../shared/settings.js";
import { clientName, mandateMeta, workspaceDocument } from "../../../../shared/workspace.js";
import { baseFeeProcedures, complexKinds } from "../model/formRules.js";
import { Completion4141 } from "./Completion4141.jsx";
import { inputOptions } from "../model/rvg.js";
import { Field } from "../../../components/forms/Field.jsx";
import { routePaths } from "../../../routes/routePaths.js";
import { BillingRows } from "./BillingRows.jsx";
import { TaxFields } from "./TaxFields.jsx";

/** Handles transactional metadata, new-file creation, import and package export dialogs. */
export function WorkspaceDialogs() {
  const {
    dialog,
    setDialog,
    workspace,
    dirty,
    open,
    commit,
    remove,
    activeEntry,
    result,
    showGrandTotal,
    settings,
    settingsReady,
    setSaved,
    setNotice,
    editMetadata,
    requestOpen,
    loadDocument,
  } = useBilling();
  const navigate = useNavigate();
  const type = typeof dialog === "string" ? dialog : dialog?.type;
  const [meta, setMeta] = useState(() => structuredClone(workspace.meta));
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [caseType, setCaseType] = useState("101");
  const [tax, setTax] = useState(() =>
    structuredClone(type === "new" ? defaultTax : workspace.tax),
  );
  const [kind, setKind] = useState("002");
  const procedures = baseFeeProcedures(workspace.entries, workspace.caseType);
  const [procedureId, setProcedureId] = useState(() =>
    procedures.length === 1 ? procedures[0].META.id : "",
  );
  const [error, setError] = useState("");
  const [choices, setChoices] = useState({});
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [format, setFormat] = useState("html");
  const [order, setOrder] = useState("text-first");
  const close = () => {
    if (!busy) {
      setDialog(null);
      setPending(null);
      setError("");
    }
  };
  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };
  async function createWorkspace(confirmed = false) {
    if (!name.trim() || !number.trim())
      throw new Error("Bitte Mandant und Registernummer eingeben.");
    resolveCatalog(settings, date);
    if (dirty && !confirmed) {
      setPending("new");
      return;
    }
    const next = {
      id: crypto.randomUUID(),
      title: (caseType === "101" ? "Strafsache · " : "Bußgeldsache · ") + name.trim(),
      caseType,
      meta: { mandant: { name: name.trim() }, "reg-nr": number.trim(), "auftrag-am": date },
      tax,
      postTelekommunikation: "pauschale",
      entries: [],
      excludedIds: [],
    };
    const response = await desktop("saveWorkspace", {
      workspace: workspaceDocument(next),
      saveAs: true,
    });
    if (response.canceled) {
      setPending(null);
      return;
    }
    if (response.recents) setSaved(response.recents);
    open({ ...next, path: response.path });
    navigate(routePaths.home);
  }
  async function importFiles(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    await run(async () => {
      if (files.some((file) => file.size > 5 * 1024 * 1024))
        throw new Error("Eine Datei darf höchstens 5 MB groß sein.");
      const reviews = [];
      const entries = assertEntries(
        upgradeImportedEntries(
          (await Promise.all(files.map(async (file) => JSON.parse(await file.text())))).flat(),
          reviews,
        ),
      );
      if (!entries.length) throw new Error("Keine Logeinträge gefunden.");
      const shared = mandateMeta(entries[0].meta);
      const next = {
        id: crypto.randomUUID(),
        title: clientName(shared) || "Importierte Abrechnung",
        caseType: entries[0].META["type-of-case"],
        meta: shared,
        tax: null,
        entries,
        excludedIds: [],
      };
      workspaceDocument(next);
      if (dirty) setPending({ next, reviews });
      else {
        open(next, reviews);
        navigate(routePaths.home);
      }
    });
  }
  function createComplex(entryKind = kind) {
    const entry = newEntry(workspace.meta, entryKind, workspace.caseType);
    if (entryKind === "001") entry.PAYLOAD.CORE["context-ref"] = procedureId;
    commit(entry);
    setDialog(null);
    navigate(routePaths.home);
  }
  async function exportFile() {
    const safeName = (workspace.meta["reg-nr"] || "rvg").replace(/[^a-zA-Z0-9_-]/g, "-");
    if (format === "log")
      download(JSON.stringify(workspace.entries, null, 2), safeName + "-logeintraege.json");
    else {
      if (!result.eintraege.length)
        throw new Error("Bitte mindestens eine Position zum Abrechnen auswählen.");
      download(
        await billingExport(result, format, {
          title: "Gebührenberechnung gem. § 10 RVG",
          columnOrder: order,
          showGrandTotal,
          fontFamily: settings.fontFamily,
          fontSize: settings.fontSize,
        }),
        safeName + "-berechnung." + format,
        {
          html: "text/html",
          json: "application/json",
          xml: "application/xml",
          docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        }[format],
      );
    }
    setNotice("Export zum Herunterladen bereitgestellt.");
    setDialog(null);
  }
  const titles = {
    "review-4141": "Gebühr Nr. 4141 aus früherer Abrechnung übernehmen",
    new: "Neue Abrechnung",
    open: "Abrechnung öffnen",
    metadata: "Metadaten der Abrechnung",
    "new-complex": "Position hinzufügen",
    "missing-base-fee": "Grundgebühr hinzufügen?",
    "delete-complex": "Position löschen?",
    export: "Abrechnung exportieren",
    preview: "Position als Abrechnung",
    "confirm-open": "Ungespeicherte Änderungen verwerfen?",
  };
  const hasBase = workspace.entries.some((entry) => entry.META["type-of-data"] === "001");
  return (
    <Dialog
      open={Boolean(dialog)}
      onClose={close}
      fullWidth
      maxWidth={type === "preview" ? "md" : "sm"}
      aria-labelledby="workspace-dialog-title"
    >
      <DialogTitle id="workspace-dialog-title">{titles[type] || "Abrechnung"}</DialogTitle>
      <DialogContent dividers>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {pending ? (
          <Alert severity="warning">
            Die aktuelle Abrechnung enthält ungespeicherte Änderungen. Beim Wechsel werden diese
            verworfen.
          </Alert>
        ) : (
          <>
            {type === "review-4141" && (
              <Stack spacing={2}>
                <Typography>
                  Bitte prüfen Sie für jede Position die bisherige Auswahl. Die übernommene
                  Abrechnung wird als neue Datei gespeichert.
                </Typography>
                {dialog.reviews.map(({ id, facts }) => {
                  const entry = dialog.next.entries.find((item) => item.META.id === id);
                  const stage = entry.PAYLOAD.CORE["type-of-stage"];
                  return (
                    <Stack key={id} spacing={1}>
                      <Typography variant="subtitle2">
                        {inputOptions["type-of-stage__straf"][stage]} ·{" "}
                        {entry.meta?.aktenzeichen || entry.PAYLOAD.CORE.leistungszeit?.beginn}
                      </Typography>
                      <Typography variant="body2">
                        Bisher: {inputOptions.erledigungsgrund__straf[facts.grund] || "Ohne Grund"}.
                        Mitwirkung: {facts["anwaltliche-mitwirkung"] ? "Ja" : "Nein"}. Erledigung:{" "}
                        {facts["erledigung-datum"] || "–"}. Hauptverhandlung:{" "}
                        {facts["hauptverhandlung-bestimmt"]
                          ? facts["hauptverhandlung-datum"] || "bestimmt"
                          : "nicht bestimmt"}
                        .
                      </Typography>
                      <Completion4141
                        stage={stage}
                        value={Object.hasOwn(choices, id) ? choices[id] : null}
                        onChange={(grund) => setChoices({ ...choices, [id]: grund })}
                      />
                    </Stack>
                  );
                })}
              </Stack>
            )}
            {type === "confirm-open" && (
              <Typography>
                Die aktuelle Abrechnung enthält ungespeicherte Eingaben. Beim Öffnen einer anderen
                Datei werden diese verworfen.
              </Typography>
            )}
            {type === "new" && (
              <Stack spacing={2} sx={{ pt: 1 }}>
                <Field label="Mandant" value={name} onChange={setName} required autoFocus />
                <Field label="Registernummer" value={number} onChange={setNumber} required />
                <Field
                  label="Auftrag am"
                  type="date"
                  value={date}
                  onChange={setDate}
                  slotProps={{ inputLabel: { shrink: true } }}
                  required
                />
                <Field
                  label="Fallart"
                  value={caseType}
                  options={{ 101: "Strafsache", 102: "Bußgeldsache" }}
                  onChange={setCaseType}
                />
                <Typography variant="body2">
                  Anschließend wählen Sie den Speicherordner und Dateinamen.
                </Typography>
                <TaxFields value={tax} onChange={setTax} />
                {!desktopAvailable() && (
                  <Alert severity="info">Bitte die Electron-App für die Dateiablage öffnen.</Alert>
                )}
              </Stack>
            )}
            {type === "metadata" && (
              <Stack spacing={2} sx={{ pt: 1 }}>
                <Field
                  label="Mandant"
                  value={clientName(meta)}
                  required
                  onChange={(v) =>
                    setMeta({
                      ...meta,
                      mandant: { ...meta.mandant, name: v },
                    })
                  }
                />
                <Field
                  label="Registernummer"
                  value={meta["reg-nr"]}
                  onChange={(v) => setMeta({ ...meta, "reg-nr": v })}
                  required
                />
                <Field
                  label="Auftrag am"
                  type="date"
                  value={meta["auftrag-am"]}
                  onChange={(v) => setMeta({ ...meta, "auftrag-am": v })}
                  slotProps={{ inputLabel: { shrink: true } }}
                  required
                />
                <Typography variant="body2">
                  Das Auftragsdatum bestimmt den Gebührenkatalog. Änderungen werden für alle
                  Positionen dieser Abrechnung übernommen.
                </Typography>
                <TaxFields value={tax} onChange={setTax} />
              </Stack>
            )}
            {type === "open" && (
              <Stack spacing={2}>
                <Button variant="contained" onClick={() => requestOpen()}>
                  Abrechnungsdatei auswählen
                </Button>
                <Typography variant="subtitle2">Bestehende RVG-Logeinträge importieren</Typography>
                <Button component="label" variant="outlined">
                  JSON-Logeinträge auswählen
                  <Box
                    component="input"
                    type="file"
                    accept=".json,application/json"
                    multiple
                    hidden
                    onChange={importFiles}
                  />
                </Button>
              </Stack>
            )}
            {type === "new-complex" && (
              <Stack spacing={2}>
                <Field
                  label="Position"
                  value={kind}
                  options={Object.fromEntries(
                    Object.entries(complexKinds).filter(([key]) => key !== "001" || !hasBase),
                  )}
                  onChange={setKind}
                />
                {hasBase && (
                  <Alert severity="info">
                    Die Grundgebühr ist bereits vorhanden und kann nur einmal angelegt werden.
                  </Alert>
                )}
                {!hasBase && !procedures.length && (
                  <Alert severity="info">
                    Bitte zuerst ein Verfahren anlegen, dem die Grundgebühr zugeordnet wird.
                  </Alert>
                )}
              </Stack>
            )}
            {type === "delete-complex" && (
              <Typography>Die ausgewählte Position und ihre Eingaben löschen?</Typography>
            )}
            {type === "missing-base-fee" && (
              <Typography>
                Diese Abrechnung enthält noch keine Grundgebühr. Soll die Grundgebühr hinzugefügt
                werden?
              </Typography>
            )}
            {(type === "missing-base-fee" || (type === "new-complex" && kind === "001")) && (
              <Field
                label="Zugeordnetes Verfahren für Grundgebühr"
                value={procedureId || "none"}
                options={{
                  none: "Bitte Verfahren wählen",
                  ...Object.fromEntries(
                    procedures.map((entry) => [
                      entry.META.id,
                      `Verfahren · ${entry.meta?.aktenzeichen || entry.PAYLOAD.CORE.leistungszeit.beginn}`,
                    ]),
                  ),
                }}
                onChange={(id) => setProcedureId(id === "none" ? "" : id)}
              />
            )}
            {type === "export" && (
              <Stack spacing={2}>
                <Field
                  label="Dateiformat"
                  value={format}
                  options={{
                    html: "HTML · Gebührenberechnung",
                    json: "JSON · Berechnungsdaten",
                    xml: "XML · Berechnungsdaten",
                    log: "JSON · alle bearbeitbaren Logeinträge",
                    pdf: "PDF · noch nicht verfügbar",
                    docx: "DOCX · Gebührenberechnung",
                  }}
                  onChange={setFormat}
                />
                {["html", "docx"].includes(format) && (
                  <Field
                    label="Spaltenfolge"
                    value={order}
                    options={{
                      "text-first": "Text · Satz/Anzahl · VV RVG · Betrag",
                      "vv-first": "VV RVG · Text · Satz/Anzahl · Betrag",
                    }}
                    onChange={setOrder}
                  />
                )}
                <Alert severity="info">
                  HTML und DOCX verwenden das A4-Layout mit Summen und der Schrift aus den
                  Einstellungen.
                </Alert>
                <Typography variant="body2">
                  Der Export verwendet die ausgewählten Positionen. Der Logexport enthält alle
                  Eingaben. Die bearbeitbare Abrechnungsdatei wird über „Speichern“ abgelegt.
                </Typography>
              </Stack>
            )}
            {type === "preview" && <BillingRows result={result} sourceId={activeEntry?.META.id} />}
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button disabled={busy} onClick={close}>
          {type === "missing-base-fee" ? "Nein" : type === "preview" ? "Schließen" : "Abbrechen"}
        </Button>
        {pending ? (
          <Button
            disabled={busy}
            color="warning"
            onClick={() =>
              run(async () => {
                if (pending === "new") await createWorkspace(true);
                else {
                  open(pending.next, pending.reviews);
                  navigate(routePaths.home);
                }
              })
            }
          >
            Verwerfen und fortfahren
          </Button>
        ) : (
          <>
            {type === "review-4141" && (
              <Button
                disabled={dialog.reviews.some(({ id }) => !Object.hasOwn(choices, id))}
                variant="contained"
                onClick={() =>
                  run(() => {
                    const next = structuredClone(dialog.next);
                    for (const entry of next.entries) {
                      const grund = choices[entry.META.id];
                      if (grund) entry.PAYLOAD.DETAILS.erledigung = { grund };
                    }
                    workspaceDocument(next);
                    open(next);
                    navigate(routePaths.home);
                  })
                }
              >
                Auswahl übernehmen
              </Button>
            )}
            {type === "confirm-open" && (
              <Button
                color="warning"
                disabled={busy}
                onClick={() => run(() => loadDocument(dialog.path))}
              >
                Verwerfen und öffnen
              </Button>
            )}
            {type === "new" && (
              <Button
                disabled={busy || !settingsReady || !desktopAvailable()}
                variant="contained"
                onClick={() => run(() => createWorkspace())}
              >
                Abrechnung anlegen
              </Button>
            )}
            {type === "metadata" && (
              <Button
                variant="contained"
                disabled={busy || !settingsReady}
                onClick={() =>
                  run(() => {
                    if (!clientName(meta).trim() || !meta["reg-nr"]?.trim())
                      throw new Error("Bitte Mandant und Registernummer eingeben.");
                    resolveCatalog(settings, meta["auftrag-am"]);
                    editMetadata(
                      {
                        ...meta,
                        mandant: { ...meta.mandant, name: clientName(meta).trim() },
                        "reg-nr": meta["reg-nr"].trim(),
                      },
                      tax,
                    );
                  })
                }
              >
                Metadaten übernehmen
              </Button>
            )}
            {type === "new-complex" && (
              <Button
                variant="contained"
                disabled={kind === "001" && !procedureId}
                onClick={() => run(() => createComplex())}
              >
                Position anlegen
              </Button>
            )}
            {type === "missing-base-fee" && (
              <Button
                variant="contained"
                disabled={busy || hasBase || !procedureId}
                onClick={() => run(() => createComplex("001"))}
              >
                Ja, Grundgebühr hinzufügen
              </Button>
            )}
            {type === "delete-complex" && (
              <Button variant="contained" color="error" onClick={() => remove(activeEntry.META.id)}>
                Position löschen
              </Button>
            )}
            {type === "export" && (
              <Button
                variant="contained"
                disabled={busy || format === "pdf"}
                onClick={() => run(exportFile)}
              >
                Datei herunterladen
              </Button>
            )}
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
