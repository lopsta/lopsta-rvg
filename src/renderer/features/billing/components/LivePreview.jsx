import { Alert, Box, Button, Divider, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useBilling } from "../state/BillingContext.js";

import { BillingRows } from "./BillingRows.jsx";
import { ReportIcon, ForwardIcon } from "../../../icons/index.js";
import { routePaths } from "../../../routes/routePaths.js";
/** Read-only preview of package-calculated positions for the active record. */
export function LivePreview() {
  const { result, activeId, calculationError, formDirty } = useBilling();
  const navigate = useNavigate();
  return (
    <Box
      component="aside"
      aria-label="Gebührenvorschau"
      sx={{
        bgcolor: "background.paper",
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        borderLeft: 1,
        borderColor: "divider",
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={[
          {
            alignItems: "center",
          },
          {
            p: 2,
            borderBottom: 1,
            borderColor: "divider",
          },
        ]}
      >
        <ReportIcon size={20} />
        <Typography variant="subtitle2">Vorschau</Typography>
      </Stack>
      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          p: 2,
        }}
      >
        {formDirty && (
          <Alert
            icon={false}
            severity="info"
            sx={{
              mb: 2,
            }}
          >
            Vorschau des übernommenen Stands.
          </Alert>
        )}
        {calculationError && <Alert severity="error">{calculationError}</Alert>}
        <BillingRows result={result} sourceId={activeId} compact />
        {result.diagnosen.map((d, i) => (
          <Alert
            key={i}
            severity="warning"
            icon={false}
            sx={{
              mt: 1,
            }}
          >
            {d.message || d.code}
          </Alert>
        ))}
      </Box>
      <Divider />
      <Box
        sx={{
          p: 2,
        }}
      >
        <Typography
          variant="caption"
          color="text.secondary"
          component="p"
          sx={{
            mb: 1,
          }}
        >
          Vollständiger ausgewählte Abrechnungspositionen.
          <br />
          Die Übersicht aller Positionen finden Sie in der gesamten Abrechnung.
        </Typography>
        <Button
          size="small"
          fullWidth
          endIcon={<ForwardIcon size={16} />}
          disabled={formDirty}
          onClick={() => {
            navigate(routePaths.calculation);
          }}
        >
          Gesamte Abrechnung ansehen
        </Button>
      </Box>
    </Box>
  );
}
