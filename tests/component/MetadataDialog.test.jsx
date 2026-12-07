import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import { BillingProvider } from "../../src/renderer/features/billing/state/BillingProvider.jsx";
import { useBilling } from "../../src/renderer/features/billing/state/BillingContext.js";
import { WorkspaceDialogs } from "../../src/renderer/features/billing/components/WorkspaceDialogs.jsx";
import { workspaceDocument } from "../../src/shared/workspace.js";

let billing;
function Harness() {
  billing = useBilling();
  return <WorkspaceDialogs key={billing.workspace.id + ":" + billing.dialog} />;
}
function setup() {
  render(
    <MemoryRouter>
      <BillingProvider>
        <Harness />
      </BillingProvider>
    </MemoryRouter>,
  );
}
function selectTax(name) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Steuerbehandlung" }));
  fireEvent.click(screen.getByRole("option", { name, exact: true }));
}
async function apply() {
  fireEvent.click(screen.getByRole("button", { name: "Metadaten übernehmen" }));
  await waitFor(() => expect(billing.dialog).toBeNull());
}
afterEach(cleanup);

it("updates tax and mandate together, recalculates and preserves hidden metadata through reopening", async () => {
  setup();
  const original = structuredClone(billing.workspace);
  const mandant = {
    ...original.meta.mandant,
    vorname: "Max",
    nachname: "Mustermann",
    firma: "Musterfirma",
    anschrift: { strasse: "Teststraße", hausnummer: "1", plz: "53111", ort: "Bonn", land: "DE" },
  };
  act(() =>
    billing.open({ ...original, meta: { ...original.meta, mandant }, path: "test.rvg.json" }),
  );
  const oldSums = structuredClone(billing.result.summen);
  act(() => billing.setDialog("metadata"));
  for (const label of [
    "Vorname",
    "Nachname",
    "Firma",
    "Straße",
    "Hausnummer",
    "PLZ",
    "Ort",
    "Land",
  ])
    expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
  expect(screen.getByLabelText("Umsatzsteuersatz (%)")).toHaveValue(19);
  fireEvent.change(screen.getByLabelText(/^Mandant/), { target: { value: " Neuer Mandant " } });
  fireEvent.change(screen.getByLabelText(/^Registernummer/), { target: { value: " NEU/26 " } });
  fireEvent.change(screen.getByLabelText("Umsatzsteuersatz (%)"), { target: { value: "7" } });
  expect(billing.dirty).toBe(false);
  await apply();
  expect(billing.workspace.tax).toEqual({ modus: "steuerpflichtig", satz: 7 });
  expect(billing.workspace.meta.mandant).toEqual({ ...mandant, name: "Neuer Mandant" });
  expect(billing.dirty).toBe(true);
  expect(billing.calculationError).toBe("");
  expect(billing.result.summen.netto).toBe(oldSums.netto);
  expect(billing.result.summen.umsatzsteuer).toBeGreaterThan(0);
  expect(billing.result.summen.umsatzsteuer).toBeLessThan(oldSums.umsatzsteuer);
  billing.workspace.entries.forEach((entry, index) => {
    expect(entry.meta.mandant).toEqual({ ...mandant, name: "Neuer Mandant" });
    expect(entry.meta["reg-nr"]).toBe("NEU/26");
    for (const key of ["stelle", "aktenzeichen", "rubrum"])
      expect(entry.meta[key]).toEqual(original.entries[index].meta[key]);
  });
  const saved = JSON.parse(JSON.stringify(workspaceDocument(billing.workspace)));
  act(() => billing.open(saved));
  act(() => billing.setDialog("metadata"));
  expect(screen.getByLabelText("Umsatzsteuersatz (%)")).toHaveValue(7);
  expect(billing.workspace.meta.mandant.anschrift).toEqual(mandant.anschrift);
});

it("changes between tax exemption and taxable billing without populating unused metadata", async () => {
  setup();
  act(() =>
    billing.open({
      ...billing.workspace,
      meta: { ...billing.workspace.meta, mandant: { name: "Testmandant" } },
    }),
  );
  act(() => billing.setDialog("metadata"));
  selectTax("Steuerfrei");
  expect(screen.queryByLabelText("Umsatzsteuersatz (%)")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Grund der Steuerbefreiung"), {
    target: { value: "Testgrund" },
  });
  await apply();
  expect(workspaceDocument(billing.workspace).tax).toEqual({
    modus: "steuerfrei",
    grund: "Testgrund",
  });
  expect(billing.result.summen.umsatzsteuer).toBe(0);
  act(() => billing.setDialog("metadata"));
  expect(screen.getByLabelText("Grund der Steuerbefreiung")).toHaveValue("Testgrund");
  selectTax("Umsatzsteuerpflichtig");
  fireEvent.change(screen.getByLabelText("Umsatzsteuersatz (%)"), { target: { value: "16" } });
  await apply();
  expect(billing.workspace.tax).toEqual({ modus: "steuerpflichtig", satz: 16 });
  expect(billing.result.summen.umsatzsteuer).toBeGreaterThan(0);
  expect(billing.workspace.meta.mandant).toEqual({ name: "Testmandant" });
});

it("discards both metadata and tax edits when canceled", async () => {
  setup();
  const original = structuredClone(billing.workspace);
  act(() => billing.setDialog("metadata"));
  fireEvent.change(screen.getByLabelText(/^Mandant/), { target: { value: "Verworfen" } });
  selectTax("Steuerfrei");
  fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
  await waitFor(() => expect(billing.dialog).toBeNull());
  expect(billing.workspace).toEqual(original);
  expect(billing.dirty).toBe(false);
  act(() => billing.setDialog("metadata"));
  expect(screen.getByLabelText(/^Mandant/)).toHaveValue(original.meta.mandant.name);
  expect(screen.getByLabelText("Umsatzsteuersatz (%)")).toHaveValue(original.tax.satz);
});

it.each(["0", "-1", "101", ""])(
  "rejects invalid tax rate %s without applying metadata",
  async (satz) => {
    setup();
    const original = structuredClone(billing.workspace);
    act(() => billing.setDialog("metadata"));
    fireEvent.change(screen.getByLabelText(/^Mandant/), { target: { value: "Nicht übernehmen" } });
    fireEvent.change(screen.getByLabelText("Umsatzsteuersatz (%)"), { target: { value: satz } });
    fireEvent.click(screen.getByRole("button", { name: "Metadaten übernehmen" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("gültigen Umsatzsteuersatz");
    expect(billing.workspace).toEqual(original);
    expect(billing.dirty).toBe(false);
  },
);

it("requires an exemption reason and allows correcting it before applying", async () => {
  setup();
  const original = structuredClone(billing.workspace);
  act(() => billing.setDialog("metadata"));
  selectTax("Steuerfrei");
  fireEvent.change(screen.getByLabelText("Grund der Steuerbefreiung"), { target: { value: " " } });
  fireEvent.click(screen.getByRole("button", { name: "Metadaten übernehmen" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Grund für die Steuerbefreiung");
  expect(billing.workspace).toEqual(original);
  fireEvent.change(screen.getByLabelText("Grund der Steuerbefreiung"), {
    target: { value: "Testgrund" },
  });
  await apply();
  expect(billing.workspace.tax.modus).toBe("steuerfrei");
});

it("keeps an undecided imported tax configuration until explicitly selected", async () => {
  setup();
  act(() => billing.open({ ...billing.workspace, tax: null }));
  act(() => billing.setDialog("metadata"));
  expect(screen.getByRole("combobox", { name: "Steuerbehandlung" })).toHaveTextContent(
    "Bitte auswählen",
  );
  await apply();
  expect(billing.workspace.tax).toBeNull();
  act(() => billing.setDialog("metadata"));
  selectTax("Umsatzsteuerpflichtig");
  await apply();
  expect(billing.workspace.tax).toEqual({ modus: "steuerpflichtig", satz: 19 });
});

it("requires a decision for imported 4141 facts before replacing the open workspace", async () => {
  setup();
  const next = structuredClone(billing.workspace);
  const position = next.entries.find(
    (entry) =>
      entry.META["type-of-data"] === "002" && entry.PAYLOAD.CORE["type-of-stage"] === "002",
  );
  next.id = "import";
  act(() =>
    billing.open(next, [
      {
        id: position.META.id,
        facts: {
          grund: "002",
          "anwaltliche-mitwirkung": false,
          "hauptverhandlung-bestimmt": false,
          "erledigung-datum": "2026-09-10",
        },
      },
    ]),
  );
  expect(billing.workspace.id).not.toBe("import");
  const confirm = screen.getByRole("button", { name: "Auswahl übernehmen" });
  expect(confirm).toBeDisabled();
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Zusätzliche Gebühr Nr. 4141 VV RVG" }));
  fireEvent.click(
    screen.getByRole("option", { name: "Alternative 2 · Nichteröffnung des Hauptverfahrens" }),
  );
  fireEvent.click(confirm);
  await waitFor(() => expect(billing.workspace.id).toBe("import"));
  expect(
    billing.workspace.entries.find((e) => e.META.id === position.META.id).PAYLOAD.DETAILS
      .erledigung,
  ).toEqual({ grund: "002" });
  expect(billing.dirty).toBe(true);
});
