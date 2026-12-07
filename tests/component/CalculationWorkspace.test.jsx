import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { billingHtml } from "../../src/renderer/features/billing/model/presentation.js";
import { CalculationWorkspace } from "../../src/renderer/features/billing/components/CalculationWorkspace.jsx";
import { BillingProvider } from "../../src/renderer/features/billing/state/BillingProvider.jsx";
import { useBilling } from "../../src/renderer/features/billing/state/BillingContext.js";
import { workspaceDocument } from "../../src/shared/workspace.js";

let billing;
function Probe() {
  billing = useBilling();
  return null;
}
function setup() {
  render(
    <MemoryRouter>
      <BillingProvider>
        <Probe />
        <CalculationWorkspace />
      </BillingProvider>
    </MemoryRouter>,
  );
}
afterEach(cleanup);

it("switches the postal method for the entire selection and restores it on reopen", () => {
  setup();
  const initial = structuredClone(billing.workspace.entries);
  const select = screen.getByRole("combobox", { name: "Post und Telekommunikation" });
  expect(
    screen.getByRole("table", { name: "Einzelnachweis für Post und Telekommunikation" }),
  ).toBeInTheDocument();
  fireEvent.mouseDown(select);
  fireEvent.click(screen.getByRole("option", { name: "Pauschale (Nr. 7002)" }));
  const postal = billing.result.eintraege
    .flatMap((entry) => entry.auslagen ?? [])
    .filter((row) => ["7001", "7002"].includes(row.vvFundstelle));
  expect(postal.map((row) => row.vvFundstelle)).toEqual(["7002"]);
  expect(screen.queryByText("Anlage zu Nr. 7001 VV RVG")).not.toBeInTheDocument();
  const saved = workspaceDocument(billing.workspace);
  expect(saved.postTelekommunikation).toBe("pauschale");
  expect(saved.entries).toEqual(initial);
  act(() => billing.open(saved));
  expect(select).toHaveTextContent("Pauschale");
  delete saved.postTelekommunikation;
  act(() => billing.open(saved));
  expect(select).toHaveTextContent("Einzelnachweis");
});

it("applies the sidebar tax switch to positions, the document and persisted billing", () => {
  setup();
  const toggle = within(screen.getByRole("complementary", { name: "Filter" })).getByRole("switch", {
    name: "ohne Umsatzsteuer",
  });
  const originalSums = structuredClone(billing.result.summen);
  fireEvent.click(screen.getByRole("switch", { name: "Gesamtsumme anzeigen" }));
  expect(toggle).not.toBeChecked();
  expect(originalSums.umsatzsteuer).toBeGreaterThan(0);
  expect(screen.queryByLabelText("Steuerbehandlung")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Umsatzsteuersatz (%)")).not.toBeInTheDocument();

  fireEvent.click(toggle);
  expect(toggle).toBeChecked();
  expect(billing.result.summen.umsatzsteuer).toBe(0);
  expect(billing.result.summen.netto).toBe(originalSums.netto);
  expect(billing.result.summen.brutto).toBe(originalSums.netto);
  expect(billing.dirty).toBe(true);
  expect(
    document.querySelectorAll('[data-total="netto"], [data-total="umsatzsteuer"]'),
  ).toHaveLength(0);
  expect(
    within(screen.getByRole("table", { name: "Gesamtrechnung" })).getByText("Gesamtsumme"),
  ).toBeInTheDocument();
  expect(screen.queryByText(/^(Netto:|Brutto:|Umsatzsteuer)/)).not.toBeInTheDocument();
  const saved = JSON.parse(JSON.stringify(workspaceDocument(billing.workspace)));
  expect(saved.tax.modus).toBe("steuerfrei");

  fireEvent.click(screen.getByRole("button", { name: "Dokument", exact: true }));
  expect(screen.queryByLabelText("Steuerbehandlung")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Umsatzsteuersatz (%)")).not.toBeInTheDocument();
  const documentHtml = () => screen.getByTitle("A4-Dokumentvorschau").getAttribute("srcdoc");
  expect(documentHtml()).toBe(
    billingHtml(billing.result, {
      layout: "a4-complex",
      showGrandTotal: true,
      fontFamily: billing.settings.fontFamily,
      fontSize: billing.settings.fontSize,
    }),
  );
  const withoutTaxHtml = documentHtml();
  const netDocument = new DOMParser().parseFromString(withoutTaxHtml, "text/html");
  expect(
    netDocument.querySelectorAll(".complex-total.netto, .complex-total.umsatzsteuer"),
  ).toHaveLength(0);
  expect(netDocument.querySelectorAll(".invoice-totals > div")).toHaveLength(1);
  expect(netDocument.querySelector(".invoice-totals strong").textContent).toBe("Gesamtsumme");
  expect(netDocument.body.textContent).not.toMatch(/Umsatzsteuer|Summe \(netto\)/);
  fireEvent.click(toggle);
  expect(toggle).not.toBeChecked();
  expect(billing.result.summen).toEqual(originalSums);
  expect(documentHtml()).not.toBe(withoutTaxHtml);
  const taxableDocument = new DOMParser().parseFromString(documentHtml(), "text/html");
  expect(taxableDocument.querySelectorAll(".complex-total.umsatzsteuer").length).toBeGreaterThan(0);
  expect(taxableDocument.querySelectorAll(".invoice-totals > div")).toHaveLength(3);

  act(() => billing.open(saved));
  expect(toggle).toBeChecked();
  expect(billing.result.summen.umsatzsteuer).toBe(0);
  expect(screen.getByRole("switch", { name: "Gesamtsumme anzeigen" })).not.toBeChecked();
  const reopenedDocument = new DOMParser().parseFromString(documentHtml(), "text/html");
  expect(reopenedDocument.querySelector(".invoice-summary")).toBeNull();
  expect(reopenedDocument.querySelectorAll(".complex-total.umsatzsteuer")).toHaveLength(0);
});

it("keeps selection on the left and retains filter values when the right column is hidden", () => {
  setup();
  const selection = screen.getByRole("complementary", { name: "Berechnungsumfang" });
  const filters = screen.getByRole("complementary", { name: "Filter" });
  const collapse = screen.getByRole("button", { name: "Filter ausblenden" });
  const initialSelection = [...billing.workspace.excludedIds];
  const initialSums = structuredClone(billing.result.summen);
  expect(collapse).toHaveAttribute("aria-expanded", "true");
  expect(collapse).toHaveAttribute("aria-controls", filters.id);
  expect(within(selection).queryByLabelText("Gebührenart filtern")).not.toBeInTheDocument();
  expect(within(filters).queryByRole("button", { name: "Alle auswählen" })).not.toBeInTheDocument();
  expect(within(selection).getByRole("button", { name: "Alle auswählen" })).toBeInTheDocument();

  fireEvent.mouseDown(within(filters).getByRole("combobox", { name: "Gebührenart filtern" }));
  fireEvent.click(screen.getByRole("option", { name: "Verfahren", exact: true }));
  fireEvent.change(within(filters).getByLabelText("Zeitraum von"), {
    target: { value: "2026-09-01" },
  });
  fireEvent.change(within(filters).getByLabelText("Zeitraum bis"), {
    target: { value: "2026-09-30" },
  });
  expect(within(selection).getAllByRole("switch", { name: "Abrechnen" })).toHaveLength(2);
  expect(billing.workspace.excludedIds).toEqual(initialSelection);
  expect(billing.result.summen).toEqual(initialSums);
  fireEvent.click(within(filters).getByRole("switch", { name: "ohne Umsatzsteuer" }));
  fireEvent.click(within(filters).getByRole("switch", { name: "Gesamtsumme anzeigen" }));

  fireEvent.click(collapse);
  expect(filters).not.toBeVisible();
  expect(screen.queryByRole("complementary", { name: "Filter" })).not.toBeInTheDocument();
  const expand = screen.getByRole("button", { name: "Filter einblenden" });
  expect(expand).toHaveAttribute("aria-expanded", "false");
  expect(expand).toHaveAttribute("aria-controls", filters.id);
  expect(billing.showGrandTotal).toBe(true);
  expect(billing.workspace.tax.modus).toBe("steuerfrei");
  expect(within(selection).getAllByRole("switch", { name: "Abrechnen" })).toHaveLength(2);

  fireEvent.click(expand);
  expect(filters).toBeVisible();
  expect(within(filters).getByRole("combobox", { name: "Gebührenart filtern" })).toHaveTextContent(
    "Verfahren",
  );
  expect(within(filters).getByLabelText("Zeitraum von")).toHaveValue("2026-09-01");
  expect(within(filters).getByLabelText("Zeitraum bis")).toHaveValue("2026-09-30");
  expect(within(filters).getByRole("switch", { name: "ohne Umsatzsteuer" })).toBeChecked();
  expect(within(filters).getByRole("switch", { name: "Gesamtsumme anzeigen" })).toBeChecked();
  expect(billing.workspace.excludedIds).toEqual(initialSelection);
});

it("shows an additional invoice sheet only when the grand total filter is selected", () => {
  setup();
  const toggle = screen.getByRole("switch", { name: "Gesamtsumme anzeigen" });
  const initialResult = billing.result;
  expect(toggle).not.toBeChecked();
  expect(screen.queryByLabelText("Abrechnungssummen")).not.toBeInTheDocument();
  fireEvent.click(toggle);
  expect(screen.getByLabelText("Abrechnungssummen")).toBeInTheDocument();
  expect(billing.result).toBe(initialResult);

  fireEvent.click(screen.getByRole("button", { name: "Dokument", exact: true }));
  const documentHtml = () => screen.getByTitle("A4-Dokumentvorschau").getAttribute("srcdoc");
  const withTotal = new DOMParser().parseFromString(documentHtml(), "text/html");
  expect(withTotal.querySelectorAll("section.invoice-summary")).toHaveLength(1);
  expect(withTotal.querySelector("section.complex .invoice-totals")).toBeNull();
  const complexSheets = [...withTotal.querySelectorAll("section.complex")].map(
    (section) => section.outerHTML,
  );

  fireEvent.click(toggle);
  const withoutTotal = new DOMParser().parseFromString(documentHtml(), "text/html");
  expect(withoutTotal.querySelector(".invoice-summary")).toBeNull();
  expect(
    [...withoutTotal.querySelectorAll("section.complex")].map((section) => section.outerHTML),
  ).toEqual(complexSheets);
  expect(billing.result).toBe(initialResult);
  expect(billing.dirty).toBe(false);
});
