import { Fragment } from "react";
import {
  Alert,
  Box,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { billingPresentation, billingHtml } from "../model/presentation.js";
import { dateLabel, money } from "../model/rvg.js";
import { DocumentPreview } from "./DocumentPreview.jsx";

/** Draws the package's single net/tax/gross block, with no additional totals. */
function SummaryRows({ summary, compact }) {
  return (
    <>
      {summary.rows.length === 1 && (
        <TableRow aria-hidden="true">
          <TableCell
            colSpan={compact ? 2 : 4}
            sx={{ "&&": { height: "1.5em", p: 0, border: 0 } }}
          />
        </TableRow>
      )}
      {summary.rows.map((row) => (
        <TableRow
          key={row.id}
          data-total={row.id}
          sx={{
            "&& > *": {
              pt: row.id === "netto" ? 2.5 : undefined,
              borderTop: row.id === "brutto" ? "1px solid" : undefined,
              borderColor: "divider",
              fontWeight: row.id === "brutto" ? 700 : undefined,
            },
          }}
        >
          <TableCell component="th" scope="row">
            {row.label}
            {compact && (row.satzAnzahl || row.vv) && (
              <Typography variant="caption" component="div">
                {[row.satzAnzahl, row.vv && `VV ${row.vv}`].filter(Boolean).join(" · ")}
              </Typography>
            )}
          </TableCell>
          {!compact && (
            <>
              <TableCell align="right">{row.satzAnzahl}</TableCell>
              <TableCell>{row.vv}</TableCell>
            </>
          )}
          <TableCell
            align="right"
            sx={{
              whiteSpace: "nowrap",
              textDecoration: row.id === "brutto" ? "underline double" : undefined,
            }}
          >
            {row.betragText}
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

/** Displays complete package complexes; sourceId selects a complex without splitting its totals. */
export function BillingRows({
  result,
  sourceId,
  compact = false,
  document = false,
  settings = {},
  showGrandTotal = false,
}) {
  if (
    !result?.eintraege?.length ||
    (sourceId && !result.eintraege.some((entry) => entry["source-id"] === sourceId))
  )
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="text.secondary">Keine Positionen zur Abrechnung ausgewählt.</Typography>
      </Box>
    );
  if (document)
    return (
      <DocumentPreview
        html={billingHtml(result, {
          layout: "a4-complex",
          fontFamily: settings.fontFamily,
          fontSize: settings.fontSize,
          showGrandTotal,
        })}
      />
    );
  const model = billingPresentation(result);
  const complexes = sourceId
    ? model.komplexe.filter((complex) =>
        complex.sections.some((section) => section.sourceId === sourceId),
      )
    : model.komplexe;
  const postalRows = (model.postEinzelnachweis ?? []).filter(
    (row) =>
      !sourceId ||
      complexes.some((complex) =>
        complex.sections.some((section) => section.sourceId === row.sourceId),
      ),
  );
  return (
    <Stack spacing={3}>
      {model.status === "unvollstaendig" && (
        <Alert severity="warning">
          Die Berechnung ist unvollständig. Bitte die Hinweise zur Gebührenzuordnung prüfen.
        </Alert>
      )}
      {complexes.map((complex) => (
        <Paper
          key={complex.id}
          variant="outlined"
          component="section"
          data-complex-id={complex.id}
          sx={{ p: compact ? 1 : 2, border: compact ? 0 : undefined }}
        >
          <Typography variant="subtitle2">{complex.heading}</Typography>
          <Typography variant="caption" component="p">
            {complex.meta?.stelle?.bezeichnung} {complex.meta?.aktenzeichen}
          </Typography>
          {complex.leistungszeit && (
            <Typography variant="caption" component="p" sx={{ mb: 1 }}>
              Leistungszeit: {dateLabel(complex.leistungszeit.beginn)} bis{" "}
              {dateLabel(complex.leistungszeit.ende)}
            </Typography>
          )}
          <Table
            size="small"
            aria-label={complex.heading + " Positionen"}
            sx={{
              tableLayout: "fixed",
              width: "100%",
              "& th, & td": {
                borderBottom: 0,
                overflowWrap: "anywhere",
                verticalAlign: "top",
                px: compact ? 0.5 : 1,
              },
              "& td:last-child": { whiteSpace: "nowrap" },
            }}
          >
            <colgroup>
              {(compact ? [70, 30] : [60, 15, 15, 10]).map((width, index) => (
                <col key={index} style={{ width: `${width}%` }} />
              ))}
            </colgroup>
            <TableHead>
              <TableRow
                sx={{
                  "& th": { color: "text.secondary", fontStyle: "italic", fontSize: "0.75rem" },
                }}
              >
                <TableCell>Beschreibung der Gebühr</TableCell>
                {!compact && (
                  <>
                    <TableCell align="right">Satz/Anzahl</TableCell>
                    <TableCell>Nr. VV RVG</TableCell>
                  </>
                )}
                <TableCell align="right">Betrag</TableCell>
              </TableRow>
            </TableHead>
            {complex.groups.map((group) => (
              <TableBody key={group.id} aria-label={group.heading} data-category={group.id}>
                <TableRow>
                  <TableCell
                    colSpan={compact ? 2 : 4}
                    component="th"
                    scope="rowgroup"
                    sx={{ pt: 2, fontWeight: 700 }}
                  >
                    {group.heading}
                  </TableCell>
                </TableRow>
                {group.rows.map((row, index) => (
                  <TableRow key={index} data-source-id={row.sourceId}>
                    <TableCell>
                      {row.bezeichnung}
                      {row.gegenstandswertText && (
                        <Typography variant="caption" component="div">
                          {row.gegenstandswertText}
                        </Typography>
                      )}
                      {row.berechnung && (
                        <Typography variant="caption" component="div">
                          {row.berechnung}
                        </Typography>
                      )}
                      {compact && (
                        <Typography variant="caption" component="div">
                          {[row.vv && `VV ${row.vv}`, row.satzAnzahl].filter(Boolean).join(" · ")}
                        </Typography>
                      )}
                    </TableCell>
                    {!compact && (
                      <Fragment>
                        <TableCell align="right">{row.satzAnzahl}</TableCell>
                        <TableCell>{row.vv}</TableCell>
                      </Fragment>
                    )}
                    <TableCell align="right">{row.betragText}</TableCell>
                  </TableRow>
                ))}
                <TableRow
                  data-subtotal={group.id}
                  sx={{
                    "&& > *": {
                      borderTop: "1px solid",
                      borderColor: "divider",
                      color: "text.secondary",
                      fontStyle: "italic",
                      fontSize: "0.75rem",
                    },
                  }}
                >
                  <TableCell component="th" scope="row" colSpan={compact ? 1 : 3}>
                    {group.subtotal.label}
                  </TableCell>
                  <TableCell align="right" sx={{ textDecoration: "underline" }}>
                    {group.subtotal.betragText}
                  </TableCell>
                </TableRow>
              </TableBody>
            ))}
            <TableBody aria-label={complex.summary.heading} data-summary-scope="complex">
              <SummaryRows summary={complex.summary} compact={compact} />
            </TableBody>
          </Table>
        </Paper>
      ))}
      {!sourceId && showGrandTotal && (
        <Paper
          component="section"
          variant="outlined"
          sx={{ p: 2 }}
          aria-label="Abrechnungssummen"
          data-summary-scope="invoice"
        >
          <Typography variant="h3">{model.invoiceSummary.heading}</Typography>
          <Table size="small" aria-label="Summen je Position" sx={{ mb: 2 }}>
            <TableHead>
              <TableRow>
                <TableCell>Position</TableCell>
                {model.invoiceSummary.rows.map((row) => (
                  <TableCell key={row.id} align="right">
                    {row.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {complexes.map((complex) => (
                <TableRow key={complex.id}>
                  <TableCell component="th" scope="row">
                    {complex.heading}
                  </TableCell>
                  {complex.summary.rows.map((row) => (
                    <TableCell key={row.id} align="right" sx={{ whiteSpace: "nowrap" }}>
                      {row.betragText}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Table size="small" aria-label="Gesamtrechnung">
            <TableBody>
              <SummaryRows summary={model.invoiceSummary} compact />
            </TableBody>
          </Table>
        </Paper>
      )}
      {postalRows.length > 0 && (
        <Paper component="section" variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h3">Anlage zu Nr. 7001 VV RVG</Typography>
          <Table size="small" aria-label="Einzelnachweis für Post und Telekommunikation">
            <TableHead>
              <TableRow>
                <TableCell>Art</TableCell>
                <TableCell>Beleg / Referenz</TableCell>
                <TableCell align="right">Betrag</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {postalRows.map((row, index) => (
                <TableRow key={index}>
                  <TableCell>
                    {row.art === "post"
                      ? "Porto"
                      : row.art === "telekommunikation"
                        ? "Telekommunikation"
                        : row.art}
                  </TableCell>
                  <TableCell>{row.beleg}</TableCell>
                  <TableCell align="right">{money(row.betrag)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}
    </Stack>
  );
}
