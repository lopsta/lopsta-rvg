import { createContext, useContext, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import licenseText from "../../../LICENSE?raw";
import { useBilling } from "../features/billing/state/BillingContext.js";
import { desktop, desktopAvailable } from "../features/billing/model/desktop.js";

const receipt = "v0-0-4:hinweise-1";
const storageKey = "lopsta-rvg.acknowledgedNotice";
const RevokeContext = createContext(null);
const declaration =
  "Ich habe die Hinweise gelesen und verstanden, dass es sich um eine unfertige und ungetestete Software handelt, die Mängel und Fehler enthalten und unsicher sein kann.";

export function LicenseSettings() {
  const revoke = useContext(RevokeContext);
  return (
    <Stack spacing={2} alignItems="flex-start">
      <Typography>Sie haben die Lizenz angenommen.</Typography>
      <Button variant="outlined" color="error" onClick={revoke}>
        Lizenz widerrufen und App schließen
      </Button>
    </Stack>
  );
}

function LicenseNotice({ children }) {
  return (
    <Stack spacing={3} sx={{ maxWidth: "72ch" }}>
      <Box>
        <Typography variant="h2">Lizenz und Hinweise</Typography>
        <Typography variant="body2" color="text.secondary">
          Lopsta RVG · Prototyp v0-0-4
        </Typography>
      </Box>
      <Alert severity="warning">
        <Typography variant="subtitle2">Hinweis zum Entwicklungsstand</Typography>
        Diese Software befindet sich in Entwicklung. Sie kann fehlerhafte Gebühren berechnen und
        Sicherheitsmängel enthalten. Prüfen Sie die Ergebnisse vor der Verwendung.
      </Alert>
      <Paper variant="outlined" component="section" sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
          MIT-Lizenz
        </Typography>
        <Stack spacing={2} lang="en">
          {licenseText
            .trim()
            .split(/\r?\n\s*\r?\n/)
            .slice(1)
            .map((paragraph) => (
              <Typography variant="body2" key={paragraph} sx={{ lineHeight: 1.65 }}>
                {paragraph.replace(/\s+/g, " ")}
              </Typography>
            ))}
        </Stack>
      </Paper>
      {children}
    </Stack>
  );
}

/** Requires an explicit, locally persisted receipt before mounting the workbench. */
export function NoticeGate({ children }) {
  const { settings, settingsReady, settingsError, setSettings } = useBilling();
  const isDesktop = desktopAvailable();
  const [browserReceipt, setBrowserReceipt] = useState(() => {
    if (isDesktop) return null;
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  });
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [closing, setClosing] = useState(false);
  const accepted = (isDesktop ? settings.acknowledgedNotice : browserReceipt) === receipt;
  async function closeApp() {
    setClosing(true);
    setError("");
    try {
      if (accepted) {
        if (isDesktop) {
          const result = await desktop("saveSettings", {
            settings: { ...settings, acknowledgedNotice: null },
          });
          setSettings(result.settings);
        } else {
          localStorage.removeItem(storageKey);
          setBrowserReceipt(null);
        }
      }
      if (isDesktop) await desktop("quit");
      else window.close();
    } catch (failure) {
      setError(failure.message);
    }
  }
  async function confirm() {
    if (!checked || saving) return;
    setSaving(true);
    setError("");
    try {
      if (isDesktop) {
        const result = await desktop("saveSettings", {
          settings: { ...settings, acknowledgedNotice: receipt },
        });
        setSettings(result.settings);
      } else {
        localStorage.setItem(storageKey, receipt);
        setBrowserReceipt(receipt);
      }
    } catch {
      setError("Die Bestätigung konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.");
    } finally {
      setSaving(false);
    }
  }
  if (closing)
    return (
      <Stack spacing={2} sx={{ p: 3 }} alignItems="flex-start">
        {error ? (
          <>
            <Alert severity="error">{error}</Alert>
            <Button onClick={closeApp}>Erneut versuchen</Button>
          </>
        ) : (
          <Typography>
            {isDesktop ? "App wird geschlossen …" : "Sie können diesen Tab schließen."}
          </Typography>
        )}
      </Stack>
    );
  if (!settingsReady && !settingsError) return null;
  if (settingsReady && accepted)
    return <RevokeContext.Provider value={closeApp}>{children}</RevokeContext.Provider>;
  return (
    <Box
      component="main"
      sx={{ height: "100dvh", overflow: "auto", bgcolor: "background.paper", px: 3, py: 4 }}
    >
      <Box sx={{ maxWidth: "72ch", mx: "auto" }}>
        <LicenseNotice>
          <Stack spacing={2}>
            <FormControlLabel
              label={declaration}
              control={
                <Checkbox
                  checked={checked}
                  disabled={saving || !settingsReady}
                  onChange={(_, value) => setChecked(value)}
                />
              }
            />
            {settingsError && <Alert severity="error">{settingsError}</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
            <Button
              variant="contained"
              sx={{ alignSelf: "start" }}
              disabled={!checked || saving || !settingsReady}
              onClick={confirm}
            >
              Lizenz annehmen und fortfahren
            </Button>
            <Button sx={{ alignSelf: "start" }} disabled={saving} onClick={closeApp}>
              Lizenz ablehnen und App schließen
            </Button>
          </Stack>
        </LicenseNotice>
      </Box>
    </Box>
  );
}
