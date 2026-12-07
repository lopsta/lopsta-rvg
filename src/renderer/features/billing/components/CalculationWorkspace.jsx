import { useId, useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useBilling } from "../state/BillingContext.js";
import { entryTitle, dateLabel, defaultTax } from "../model/rvg.js";
import { complexKinds } from "../model/formRules.js";
import { BillingRows } from "./BillingRows.jsx";
import { Field } from "../../../components/forms/Field.jsx";
import { ExportFileIcon, EditIcon, FilterIcon } from "../../../icons/index.js";
import { routePaths } from "../../../routes/routePaths.js";
import { filterBillingEntries } from "../model/selection.js";

/** Coordinates persisted billing selection, list filters and package result previews. */
export function CalculationWorkspace() {
  const {
    workspace,
    result,
    settings,
    calculationError,
    setDialog,
    setActiveId,
    setIncluded,
    setTax,
    setPostTelekommunikation,
    showGrandTotal,
    setShowGrandTotal,
    graphView,
  } = useBilling();
  const [mode, setMode] = useState("structured");
  const [filter, setFilter] = useState({ kind: "all", from: "", to: "" });
  const [filtersVisible, setFiltersVisible] = useState(true);
  const filterPanelId = useId();
  const navigate = useNavigate();
  const entries = filterBillingEntries(workspace.entries, filter);
  const invalidDates = filter.from && filter.to && filter.from > filter.to;
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: filtersVisible
          ? { xs: "220px minmax(0, 1fr) 240px", lg: "280px minmax(0, 1fr) 280px" }
          : { xs: "220px minmax(0, 1fr)", lg: "280px minmax(0, 1fr)" },
        gridTemplateRows: "auto minmax(0, 1fr)",
        minHeight: 0,
        flex: 1,
      }}
    >
      <Box
        component="aside"
        aria-label="Berechnungsumfang"
        sx={{
          gridRow: "1 / 3",
          bgcolor: "background.paper",
          borderRight: 1,
          borderColor: "divider",
          p: 2,
          overflow: "auto",
        }}
      >
        <Typography variant="h3" sx={{ mb: 2 }}>
          Berechnungsumfang
        </Typography>
        <Stack spacing={2} sx={{ mb: 2 }}>
          <Field
            label="Post und Telekommunikation"
            value={workspace.postTelekommunikation}
            options={{
              pauschale: "Pauschale (Nr. 7002)",
              einzelnachweis: "Einzelnachweis (Nr. 7001)",
            }}
            onChange={setPostTelekommunikation}
          />
          <Typography variant="caption">Die Auswahl gilt für eine Angelegenheit.</Typography>
          <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap" }}>
            <Button
              size="small"
              onClick={() =>
                setIncluded(
                  workspace.entries.map((entry) => entry.META.id),
                  true,
                )
              }
            >
              Alle auswählen
            </Button>
            <Button
              size="small"
              onClick={() =>
                setIncluded(
                  workspace.entries.map((entry) => entry.META.id),
                  false,
                )
              }
            >
              Alle abwählen
            </Button>
          </Stack>
          <Typography variant="caption">
            {entries.length} von {workspace.entries.length} sichtbar. Filter ändern die Auswahl
            nicht. „Alle“ gilt für die gesamte Abrechnung.
          </Typography>
        </Stack>
        {entries.map((entry) => (
          <Paper key={entry.META.id} variant="outlined" sx={{ p: 1.5, mb: 1 }}>
            <Stack
              direction="row"
              sx={{ alignItems: "flex-start", justifyContent: "space-between" }}
            >
              <Box>
                <Typography variant="subtitle2">{entryTitle(entry)}</Typography>
                <Typography variant="caption" component="p">
                  {dateLabel(graphView.graph.getNode(entry.META.id)?.normalized.start)}
                </Typography>
              </Box>
              <IconButton
                aria-label={entryTitle(entry) + " Eingaben bearbeiten"}
                onClick={() => {
                  setActiveId(entry.META.id);
                  navigate(routePaths.home);
                }}
              >
                <EditIcon size={18} />
              </IconButton>
            </Stack>
            <FormControlLabel
              label="Abrechnen"
              control={
                <Switch
                  checked={!workspace.excludedIds.includes(entry.META.id)}
                  onChange={(_, included) => setIncluded([entry.META.id], included)}
                />
              }
            />
          </Paper>
        ))}
        {!entries.length && (
          <Typography color="text.secondary">Keine Positionen für diesen Filter.</Typography>
        )}
      </Box>
      <Stack
        direction="row"
        spacing={1}
        useFlexGap
        sx={{
          gridColumn: "2 / -1",
          minWidth: 0,
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          px: { xs: 2, lg: 3 },
          py: 2,
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Box>
          <Typography variant="h2">Gebührenberechnung</Typography>
          <Typography variant="caption">
            {workspace.entries.length - workspace.excludedIds.length} Position ausgewählt ·{" "}
            {workspace.meta["reg-nr"]}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Button
            variant={mode === "structured" ? "outlined" : "text"}
            onClick={() => setMode("structured")}
          >
            Positionen
          </Button>
          <Button
            variant={mode === "document" ? "outlined" : "text"}
            onClick={() => setMode("document")}
          >
            Dokument
          </Button>
          <Button
            aria-expanded={filtersVisible}
            aria-controls={filterPanelId}
            startIcon={<FilterIcon size={18} />}
            onClick={() => setFiltersVisible((visible) => !visible)}
          >
            Filter {filtersVisible ? "ausblenden" : "einblenden"}
          </Button>
          <Button
            variant="contained"
            disabled={!result.eintraege.length}
            startIcon={<ExportFileIcon size={18} />}
            onClick={() => setDialog("export")}
          >
            Exportieren
          </Button>
        </Stack>
      </Stack>
      <Box sx={{ gridColumn: 2, gridRow: 2, minWidth: 0, overflow: "auto", p: { xs: 2, lg: 3 } }}>
        {calculationError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {calculationError}
          </Alert>
        )}
        <BillingRows
          result={result}
          document={mode === "document"}
          settings={settings}
          showGrandTotal={showGrandTotal}
        />
        {result.diagnosen.map((diagnostic, index) => (
          <Alert key={index} severity="warning" sx={{ mt: 1 }}>
            {diagnostic.message || diagnostic.code}
          </Alert>
        ))}
      </Box>
      <Box
        component="aside"
        id={filterPanelId}
        aria-label="Filter"
        hidden={!filtersVisible}
        sx={{
          display: filtersVisible ? "block" : "none",
          gridColumn: 3,
          gridRow: 2,
          bgcolor: "background.paper",
          borderLeft: 1,
          borderColor: "divider",
          p: 2,
          overflow: "auto",
        }}
      >
        <Typography variant="h3" sx={{ mb: 2 }}>
          Filter
        </Typography>
        <Stack spacing={2}>
          <Field
            label="Gebührenart filtern"
            value={filter.kind}
            options={{ all: "Alle Gebührenarten", ...complexKinds }}
            onChange={(kind) => setFilter({ ...filter, kind })}
          />
          <Field
            label="Zeitraum von"
            type="date"
            value={filter.from}
            onChange={(from) => setFilter({ ...filter, from })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <Field
            label="Zeitraum bis"
            type="date"
            value={filter.to}
            onChange={(to) => setFilter({ ...filter, to })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {invalidDates && <Alert severity="error">Das Ende liegt vor dem Beginn.</Alert>}
          <FormControlLabel
            label="ohne Umsatzsteuer"
            control={
              <Switch
                checked={workspace.tax?.modus === "steuerfrei"}
                onChange={(_, withoutTax) =>
                  setTax(
                    withoutTax
                      ? { modus: "steuerfrei", grund: "Ohne Umsatzsteuer" }
                      : { ...defaultTax },
                  )
                }
              />
            }
          />
          <FormControlLabel
            label="Gesamtsumme anzeigen"
            control={
              <Switch
                checked={showGrandTotal}
                onChange={(_, checked) => setShowGrandTotal(checked)}
              />
            }
          />
          <Typography variant="caption" color="text.secondary">
            Die Gesamtrechnung erscheint auf einem zusätzlichen Blatt.
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
}
