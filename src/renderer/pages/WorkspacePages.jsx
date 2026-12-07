import { Box, Button, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { ComplexList } from "../features/billing/components/ComplexList.jsx";
import { ComplexEditor } from "../features/billing/components/ComplexEditor.jsx";
import { LivePreview } from "../features/billing/components/LivePreview.jsx";
import { CalculationWorkspace } from "../features/billing/components/CalculationWorkspace.jsx";
import { useBilling } from "../features/billing/state/BillingContext.js";
import { CreateIcon } from "../icons/index.js";
import { routePaths } from "../routes/routePaths.js";
/** Master/detail input workbench with a package result preview. */
export function EditorPage() {
  const { activeEntry, setDialog } = useBilling();
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "220px minmax(0, 1fr)",
          lg: "240px minmax(0, 1fr) 300px",
          xl: "260px minmax(0, 1fr) 330px",
        },
        minHeight: 0,
        flex: 1,
      }}
    >
      <ComplexList />
      {activeEntry ? (
        <ComplexEditor
          key={activeEntry.META.id + ":" + activeEntry.META.changed?.length}
          entry={activeEntry}
        />
      ) : (
        <Stack
          spacing={2}
          sx={[
            {
              justifyContent: "center",
              alignItems: "center",
            },
            {
              bgcolor: "background.paper",
              p: 3,
            },
          ]}
        >
          <Typography variant="h2">Ihre Abrechnung beginnt hier</Typography>
          <Typography color="text.secondary" align="center">
            Fügen Sie den ersten Verfahrensabschnitt, eine Grundgebühr oder einen Termin hinzu.
          </Typography>
          <Button
            variant="contained"
            startIcon={<CreateIcon size={18} />}
            onClick={() => setDialog("new-complex")}
          >
            Erstes Blatt hinzufügen
          </Button>
        </Stack>
      )}
      <Box
        sx={{
          display: {
            xs: "none",
            lg: "flex",
          },
          minHeight: 0,
          "& > *": {
            width: "100%",
          },
        }}
      >
        <LivePreview />
      </Box>
    </Box>
  );
}
/** Package billing and document view. */
export function CalculationPage() {
  return <CalculationWorkspace />;
}
/** Recoverable unknown-route state. */
export function NotFoundPage() {
  return (
    <Stack
      spacing={2}
      sx={{
        p: 4,
      }}
    >
      <Typography variant="h2">Ansicht nicht gefunden</Typography>
      <Button component={RouterLink} to={routePaths.home}>
        Zur Abrechnung
      </Button>
    </Stack>
  );
}
