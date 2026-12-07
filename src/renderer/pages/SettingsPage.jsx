import { LicenseSettings } from "./LicenseNotice.jsx";
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Switch,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { useBilling } from "../features/billing/state/BillingContext.js";
import { catalogList, bundledCatalogs, validateSettings } from "../../shared/settings.js";
import { desktop, desktopAvailable } from "../features/billing/model/desktop.js";
import { Field } from "../components/forms/Field.jsx";
import { DeleteIcon } from "../icons/index.js";

/** Manages user catalogs, document typography and the application license. */
export function SettingsPage() {
  const { settings, setSettings, systemInfo, setNotice, settingsReady, settingsError } =
    useBilling();
  const [tab, setTab] = useState("fees");
  const [error, setError] = useState("");
  const [saving, setBusy] = useState(false);
  const busy = saving || !settingsReady;
  const [deleting, setDeleting] = useState(null);
  async function persist(next) {
    setBusy(true);
    setError("");
    try {
      validateSettings(next);
      const response = await desktop("saveSettings", { settings: next });
      setSettings(response.settings);
      setNotice("Einstellungen gespeichert.");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function importCatalog() {
    setBusy(true);
    setError("");
    try {
      const response = await desktop("importCatalog");
      if (!response.canceled) {
        setSettings(response.settings);
        setNotice("Katalog importiert und gespeichert.");
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Box sx={{ p: 3, overflow: "auto", bgcolor: "background.paper", flex: 1 }}>
      <Typography variant="h1">Einstellungen</Typography>
      <Tabs
        value={tab}
        onChange={(_, value) => setTab(value)}
        aria-label="Einstellungen"
        sx={{ mb: 3 }}
      >
        <Tab value="fees" label="RVG Gebühren" />
        <Tab value="appearance" label="Darstellung" />
        <Tab value="license" label="Lizenz" />
      </Tabs>
      {settingsError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {settingsError}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {!desktopAvailable() && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Dauerhafte Einstellungen und installierte Systemschriften stehen in der Electron-App zur
          Verfügung.
        </Alert>
      )}
      {tab === "fees" && (
        <Stack spacing={2}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="h2">Gebührenkataloge</Typography>
            <Button
              disabled={busy || !desktopAvailable()}
              variant="contained"
              onClick={importCatalog}
            >
              Katalog importieren
            </Button>
          </Stack>
          <Typography variant="body2">
            Importieren Sie eine Katalogdatei im RVG-JSON-Format. Ausgesonderte Kataloge bleiben
            gespeichert, werden aber nicht mehr für die Berechnung verwendet. Das kann bestehende
            Abrechnungen beeinflussen.
          </Typography>
          {catalogList(settings)
            .sort((a, b) => b.META["gueltig-ab"].localeCompare(a.META["gueltig-ab"]))
            .map((catalog) => {
              const id = catalog.META["katalog-id"],
                bundled = bundledCatalogs.some((item) => item.META["katalog-id"] === id);
              return (
                <Paper variant="outlined" key={id} sx={{ p: 2 }}>
                  <Stack
                    direction="row"
                    spacing={2}
                    sx={{ alignItems: "center", justifyContent: "space-between" }}
                  >
                    <Box>
                      <Typography variant="subtitle2">{catalog.META.bezeichnung}</Typography>
                      <Typography variant="caption">
                        Ab {catalog.META["gueltig-ab"]} · {bundled ? "Mitgeliefert" : "Importiert"}{" "}
                        · {id}
                      </Typography>
                    </Box>
                    <FormControlLabel
                      label="Aktiv"
                      control={
                        <Switch
                          disabled={busy || !desktopAvailable()}
                          checked={!settings.retiredCatalogIds.includes(id)}
                          onChange={(_, checked) =>
                            persist({
                              ...settings,
                              retiredCatalogIds: checked
                                ? settings.retiredCatalogIds.filter((value) => value !== id)
                                : [...settings.retiredCatalogIds, id],
                            })
                          }
                        />
                      }
                    />
                    <IconButton
                      aria-label={catalog.META.bezeichnung + " löschen"}
                      disabled={bundled || busy || !desktopAvailable()}
                      onClick={() => setDeleting(id)}
                    >
                      <DeleteIcon size={20} />
                    </IconButton>
                  </Stack>
                </Paper>
              );
            })}
          <Typography variant="caption">
            Mitgelieferte Paketkataloge können ausgesondert werden. Importierte Kataloge können
            zusätzlich gelöscht werden.
          </Typography>
        </Stack>
      )}
      {tab === "appearance" && (
        <Appearance
          key={settings.fontFamily + settings.fontSize}
          settings={settings}
          systemInfo={systemInfo}
          busy={busy}
          persist={persist}
        />
      )}
      {tab === "license" && <LicenseSettings />}
      <Typography variant="caption" component="p" sx={{ mt: 3, overflowWrap: "anywhere" }}>
        {systemInfo.settingsPath}
      </Typography>
      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
        <DialogTitle>Katalog endgültig löschen?</DialogTitle>
        <DialogContent>
          Der importierte Katalog wird aus den App-Einstellungen gelöscht. Abrechnungsdateien
          bleiben erhalten; zur erneuten Berechnung kann ein Wiederimport erforderlich sein.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleting(null)}>Abbrechen</Button>
          <Button
            color="error"
            onClick={async () => {
              await persist({
                ...settings,
                removedCatalogs: [
                  ...settings.removedCatalogs,
                  settings.catalogs.find((catalog) => catalog.META["katalog-id"] === deleting).META,
                ],
                catalogs: settings.catalogs.filter(
                  (catalog) => catalog.META["katalog-id"] !== deleting,
                ),
                retiredCatalogIds: settings.retiredCatalogIds.filter((id) => id !== deleting),
              });
              setDeleting(null);
            }}
          >
            Katalog löschen
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
function Appearance({ settings, systemInfo, busy, persist }) {
  const [fontFamily, setFontFamily] = useState(settings.fontFamily);
  const [fontSize, setFontSize] = useState(settings.fontSize);
  const options = Object.fromEntries(
    [...new Set([settings.fontFamily, ...systemInfo.fonts])].map((font) => [font, font]),
  );
  return (
    <Stack spacing={3} sx={{ maxWidth: 700 }}>
      <Typography variant="h2">Dokumentendarstellung</Typography>
      {systemInfo.fontError && <Alert severity="warning">{systemInfo.fontError}</Alert>}
      <Field label="Schriftart" value={fontFamily} options={options} onChange={setFontFamily} />
      <Field
        label="Standardschriftgröße (pt)"
        type="number"
        value={fontSize}
        onChange={(value) => setFontSize(Number(value))}
        slotProps={{ htmlInput: { min: 6, max: 24, step: 0.5 } }}
      />
      <Paper variant="outlined" sx={{ p: 3, fontFamily, fontSize: fontSize + "pt" }}>
        Gebührenberechnung · Schriftvorschau
        <br />
        Mandant · Registernummer · Betrag
      </Paper>
      <Button
        variant="contained"
        disabled={busy || !desktopAvailable()}
        onClick={() => persist({ ...settings, fontFamily, fontSize })}
      >
        Darstellung speichern
      </Button>
    </Stack>
  );
}
