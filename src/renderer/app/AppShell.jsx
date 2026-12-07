import { desktop, desktopAvailable } from "../features/billing/model/desktop.js";
import { useEffect } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { Outlet, useBlocker, useLocation, useNavigate } from "react-router-dom";
import { useBilling } from "../features/billing/state/BillingContext.js";
import { WorkspaceDialogs } from "../features/billing/components/WorkspaceDialogs.jsx";
import {
  MenuIcon,
  SettingsIcon,
  PowerOffIcon,
  EditIcon,
  DocumentListIcon,
  ReportIcon,
  HelpIcon,
  CreateIcon,
  OpenFileIcon,
  SaveIcon,
  ExportFileIcon,
} from "../icons/index.js";
import { routePaths } from "../routes/routePaths.js";
const views = [
  { path: routePaths.dashboard, label: "Dashboard", Icon: MenuIcon },
  {
    path: routePaths.home,
    label: "Erfassung",
    Icon: DocumentListIcon,
  },
  {
    path: routePaths.calculation,
    label: "Gebührenberechnung",
    Icon: ReportIcon,
  },
];
/** Persistent Lopsta navigation, document toolbar and controlled panel workbench. */
export function AppShell() {
  const {
    workspace,
    busy,
    dirty,
    formDirty,
    setFormDirty,
    save,
    setDialog,
    dialog,
    notice,
    setNotice,
    activeEntry,
  } = useBilling();
  const location = useLocation();
  const isSettingsPage = location.pathname === routePaths.settings;
  const isHelpPage = location.pathname === routePaths.help;
  const navigate = useNavigate();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      formDirty && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    const onUnload = (event) => {
      if (dirty || formDirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!formDirty) save();
      }
    };
    globalThis.addEventListener("beforeunload", onUnload);
    globalThis.addEventListener("keydown", onKey);
    return () => {
      globalThis.removeEventListener("beforeunload", onUnload);
      globalThis.removeEventListener("keydown", onKey);
    };
  }, [dirty, formDirty, save]);
  return (
    <Box
      sx={{
        height: "100vh",
        minWidth: 768,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <Dialog open={blocker.state === "blocked"} onClose={() => blocker.reset?.()}>
        <DialogTitle>Formularänderungen verwerfen?</DialogTitle>
        <DialogContent>
          Diese Position enthält noch nicht übernommene Eingaben. Bleiben Sie hier, um sie zu
          übernehmen, oder verwerfen Sie den Formularentwurf.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => blocker.reset?.()}>Hier bleiben</Button>
          <Button
            color="warning"
            onClick={() => {
              setFormDirty(false);
              blocker.proceed?.();
            }}
          >
            Verwerfen und wechseln
          </Button>
        </DialogActions>
      </Dialog>
      <Stack
        component="header"
        direction="row"
        sx={[
          {
            justifyContent: "space-between",
            alignItems: "center",
          },
          (theme) => ({
            height: theme.lopsta.layout.chrome.titlebarHeight,
            px: 2,
            flexShrink: 0,
            bgcolor: theme.lopsta.palette.neutral.paper,
            borderBottom: 1,
            borderColor: "divider",
          }),
        ]}
      >
        <Typography
          variant="caption"
          sx={{
            fontWeight: 650,
          }}
        >
          lopsta / RVG
        </Typography>
        <Typography variant="caption" color="text.secondary">
          UI-Prototyp · v0-0-4
        </Typography>
      </Stack>
      <Box
        sx={{
          display: "flex",
          flex: 1,
          minHeight: 0,
        }}
      >
        <Box
          component="nav"
          aria-label="Lopsta Hauptnavigation"
          sx={(theme) => ({
            width: theme.lopsta.layout.chrome.menuWidth,
            flexShrink: 0,
            bgcolor: "primary.main",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          })}
        >
          {views.map(({ path, label, Icon }) => (
            <Tooltip title={label} placement="right" key={path}>
              <Box>
                <IconButton
                  aria-label={label + " öffnen"}
                  aria-current={location.pathname === path ? "page" : undefined}
                  disabled={formDirty && location.pathname !== path}
                  onClick={() => navigate(path)}
                  sx={(theme) => ({
                    width: theme.lopsta.layout.chrome.menuButtonHeight,
                    height: theme.lopsta.layout.chrome.menuButtonHeight,
                    borderRadius: 0,
                    color: "common.white",
                    "&[aria-current=page]": {
                      bgcolor: theme.lopsta.palette.brand.redDark,
                    },
                  })}
                >
                  <Icon size={25} />
                </IconButton>
              </Box>
            </Tooltip>
          ))}
          <Stack spacing={1} sx={{ mt: 3 }}>
            {[
              ["Speichern", SaveIcon, save],
              ["Öffnen", OpenFileIcon, () => setDialog("open")],
              ["Hinzufügen", CreateIcon, () => setDialog("new")],
            ].map(([label, Icon, action]) => (
              <Tooltip key={label} title={label} placement="right">
                <Box component="span">
                  <IconButton
                    aria-label={label}
                    disabled={formDirty || busy}
                    onClick={action}
                    sx={{ color: "common.white" }}
                  >
                    <Icon size={24} />
                  </IconButton>
                </Box>
              </Tooltip>
            ))}
          </Stack>
          <Box sx={{ flex: 1 }} />
          <Tooltip title="Einstellungen" placement="right">
            <IconButton
              aria-label="Einstellungen öffnen"
              disabled={formDirty || busy}
              onClick={() => navigate(routePaths.settings)}
              sx={{ color: "common.white" }}
            >
              <SettingsIcon size={24} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Hilfe" placement="right">
            <IconButton
              aria-label="Hilfe öffnen"
              aria-current={isHelpPage ? "page" : undefined}
              onClick={() => navigate(routePaths.help)}
              sx={{
                color: "common.white",
                mb: 1,
                "&[aria-current=page]": { bgcolor: (theme) => theme.lopsta.palette.brand.redDark },
              }}
            >
              <HelpIcon size={24} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Anwendung beenden" placement="right">
            <Box component="span">
              <IconButton
                aria-label="Anwendung beenden"
                disabled={!desktopAvailable() || busy}
                onClick={() => desktop("quit").catch((error) => setNotice(error.message))}
                sx={{ color: "common.white", mb: 1 }}
              >
                <PowerOffIcon size={24} />
              </IconButton>
            </Box>
          </Tooltip>
        </Box>
        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {!isSettingsPage && !isHelpPage && (
            <>
              <Stack
                direction="row"
                spacing={2}
                sx={[
                  {
                    justifyContent: "space-between",
                    alignItems: "center",
                  },
                  {
                    px: 2.5,
                    py: 2,
                    bgcolor: "background.paper",
                  },
                ]}
              >
                <Box
                  sx={{
                    minWidth: 0,
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="overline" color="text.secondary">
                      Abrechnung {workspace.meta["reg-nr"] || "Neu"}
                    </Typography>
                    <Chip
                      size="small"
                      variant="outlined"
                      color={dirty || formDirty ? "warning" : "default"}
                      label={
                        dirty || formDirty
                          ? "Ungespeichert"
                          : workspace.path
                            ? "Gespeichert"
                            : "Beispiel"
                      }
                    />
                  </Stack>
                  <Typography
                    variant="h1"
                    noWrap
                    sx={{
                      mt: 0.5,
                    }}
                  >
                    {workspace.title}
                  </Typography>
                </Box>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{
                    flexShrink: 0,
                  }}
                >
                  <Button
                    disabled={formDirty || busy}
                    startIcon={<EditIcon size={18} />}
                    onClick={() => setDialog("metadata")}
                  >
                    Metadaten
                  </Button>
                  <Button
                    color="inherit"
                    startIcon={<CreateIcon size={18} />}
                    disabled={formDirty || busy}
                    onClick={() => setDialog("new")}
                  >
                    Neu
                  </Button>
                  <Button
                    color="inherit"
                    startIcon={<OpenFileIcon size={18} />}
                    disabled={formDirty || busy}
                    onClick={() => setDialog("open")}
                  >
                    Öffnen
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<SaveIcon size={18} />}
                    disabled={formDirty || busy}
                    onClick={save}
                  >
                    Speichern
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<ExportFileIcon size={18} />}
                    disabled={!workspace.entries.length || formDirty}
                    onClick={() => setDialog("export")}
                  >
                    Exportieren
                  </Button>
                </Stack>
              </Stack>
              <Stack
                direction="row"
                sx={[
                  {
                    justifyContent: "space-between",
                    alignItems: "center",
                  },
                  {
                    bgcolor: "background.paper",
                    borderBottom: 1,
                    borderColor: "divider",
                    px: 2,
                  },
                ]}
              >
                <Tabs
                  value={
                    views.some((v) => v.path === location.pathname) ? location.pathname : false
                  }
                  onChange={(_, path) => navigate(path)}
                  aria-label="Arbeitsansichten"
                >
                  {views.map(({ path, label }) => (
                    <Tab
                      key={path}
                      value={path}
                      label={label}
                      disabled={formDirty && path !== location.pathname}
                    />
                  ))}
                </Tabs>
                <Button
                  size="small"
                  sx={{
                    display: {
                      xs: "inline-flex",
                      lg: "none",
                    },
                  }}
                  disabled={!activeEntry || formDirty}
                  onClick={() => setDialog("preview")}
                >
                  Vorschau Positionen
                </Button>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    display: {
                      xs: "none",
                      xl: "block",
                    },
                  }}
                >
                  Eingaben → Gebührenberechnung
                </Typography>
              </Stack>
            </>
          )}
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              minHeight: 0,
              p: 1.5,
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
                flex: 1,
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
                overflow: "hidden",
              }}
            >
              <Outlet />
            </Box>
          </Box>
          <Stack
            component="footer"
            direction="row"
            sx={[
              {
                justifyContent: "space-between",
              },
              {
                px: 2,
                pb: 0.8,
                flexShrink: 0,
              },
            ]}
          >
            <Typography variant="caption" noWrap sx={{ maxWidth: "70%" }}>
              {workspace.path || "Noch keine Abrechnungsdatei gespeichert"}
            </Typography>
            <Typography variant="caption">RVG 0.1.6 · Cosmos 4.0.0</Typography>
          </Stack>
        </Box>
      </Box>
      <WorkspaceDialogs
        key={workspace.id + ":" + (typeof dialog === "string" ? dialog : dialog?.type)}
      />
      <Snackbar open={Boolean(notice)} autoHideDuration={6500} onClose={() => setNotice("")}>
        <Alert severity="info" variant="filled" onClose={() => setNotice("")}>
          {notice}
        </Alert>
      </Snackbar>
    </Box>
  );
}
