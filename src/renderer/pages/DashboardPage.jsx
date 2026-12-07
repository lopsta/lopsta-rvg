import {
  Alert,
  Box,
  Button,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useBilling } from "../features/billing/state/BillingContext.js";
import { desktopAvailable } from "../features/billing/model/desktop.js";
import { CreateIcon, OpenFileIcon } from "../icons/index.js";
import { routePaths } from "../routes/routePaths.js";
/** Offers document workflows and chronologically ordered recent saves. */
export function DashboardPage() {
  const { saved, setDialog, requestOpen } = useBilling();
  const navigate = useNavigate();
  return (
    <Box sx={{ p: 3, overflow: "auto", flex: 1 }}>
      <Typography variant="h1" sx={{ mb: 3 }}>
        Dashboard
      </Typography>
      {!desktopAvailable() && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Browser-Vorschau: Für Speichern, Öffnen und App-Einstellungen starten Sie die
          Electron-App.
        </Alert>
      )}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "minmax(240px, 1fr) minmax(320px, 2fr)",
          gap: 3,
        }}
      >
        <Stack spacing={2}>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h2" sx={{ mb: 2 }}>
              Neue Abrechnung
            </Typography>
            <Typography sx={{ mb: 2 }}>Mandat anlegen und einen Speicherort wählen.</Typography>
            <Button
              startIcon={<CreateIcon size={20} />}
              variant="contained"
              onClick={() => setDialog("new")}
            >
              Abrechnung hinzufügen
            </Button>
          </Paper>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h2" sx={{ mb: 2 }}>
              Abrechnung öffnen
            </Typography>
            <Typography sx={{ mb: 2 }}>Eine gespeicherte Abrechnung weiterbearbeiten.</Typography>
            <Button
              startIcon={<OpenFileIcon size={20} />}
              variant="outlined"
              onClick={() => setDialog("open")}
            >
              Datei öffnen
            </Button>
          </Paper>
        </Stack>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h2">Zuletzt gespeichert</Typography>
          {!saved.length && (
            <Typography color="text.secondary" sx={{ mt: 2 }}>
              Noch keine Abrechnungen als Datei gespeichert.
            </Typography>
          )}
          <List>
            {saved.map((item) => (
              <ListItemButton
                key={item.path}
                onClick={async () => {
                  await requestOpen(item.path);
                  navigate(routePaths.home);
                }}
              >
                <ListItemText
                  primary={(item.register || "Ohne Registernummer") + " · " + item.title}
                  secondary={
                    <>
                      <Typography
                        component="span"
                        variant="caption"
                        sx={{ display: "block", overflowWrap: "anywhere" }}
                      >
                        {item.path}
                      </Typography>
                      <Typography component="span" variant="caption">
                        {new Date(item.savedAt).toLocaleString("de-DE")}
                      </Typography>
                    </>
                  }
                />
              </ListItemButton>
            ))}
          </List>
        </Paper>
      </Box>
    </Box>
  );
}
