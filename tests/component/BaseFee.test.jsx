import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import { BillingProvider } from "../../src/renderer/features/billing/state/BillingProvider.jsx";
import { useBilling } from "../../src/renderer/features/billing/state/BillingContext.js";
import { WorkspaceDialogs } from "../../src/renderer/features/billing/components/WorkspaceDialogs.jsx";
import { ComplexList } from "../../src/renderer/features/billing/components/ComplexList.jsx";
import { createLopstaTheme } from "../../src/renderer/theme/createLopstaTheme.js";
import { assertEntries, newEntry } from "../../src/renderer/features/billing/model/rvg.js";
import { workspaceDocument } from "../../src/shared/workspace.js";

afterEach(cleanup);

let current;
function Harness({ caseType, empty }) {
  current = useBilling();
  const { workspace, open, dialog, remove, setFilter } = current;
  return (
    <>
      <button
        onClick={() =>
          open({
            ...workspace,
            id: "without-base",
            path: "test.rvg.json",
            caseType,
            entries: empty ? [] : [newEntry(workspace.meta, "002", caseType)],
            excludedIds: [],
          })
        }
      >
        Ohne Grundgebühr öffnen
      </button>
      <button onClick={() => open(workspace)}>Erneut öffnen</button>
      <button
        onClick={() =>
          remove(workspace.entries.find((entry) => entry.META["type-of-data"] === "001").META.id)
        }
      >
        Grundgebühr löschen
      </button>
      <button onClick={() => setFilter({ query: "Verfahren" })}>Liste filtern</button>
      <ComplexList />
      <WorkspaceDialogs key={workspace.id + ":" + dialog} />
    </>
  );
}
function setup(caseType = "101", empty = false) {
  render(
    <MemoryRouter>
      <ThemeProvider theme={createLopstaTheme()}>
        <BillingProvider>
          <Harness caseType={caseType} empty={empty} />
        </BillingProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

it.each(["101", "102"])(
  "offers and inserts exactly one first base fee for case %s",
  async (caseType) => {
    setup(caseType);
    fireEvent.click(screen.getByText("Ohne Grundgebühr öffnen"));
    expect(screen.getByRole("dialog", { name: "Grundgebühr hinzufügen?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ja, Grundgebühr hinzufügen" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const bases = current.workspace.entries.filter((entry) => entry.META["type-of-data"] === "001");
    expect(bases).toHaveLength(1);
    expect(bases[0].META["type-of-case"]).toBe(caseType);
    expect(bases[0].meta).toEqual(current.workspace.meta);
    expect(bases[0].PAYLOAD.CORE.leistungszeit).toBeUndefined();
    expect(bases[0].PAYLOAD.CORE["context-ref"]).toBe(
      current.workspace.entries.find((entry) => entry.META["type-of-data"] === "002").META.id,
    );
    expect(current.activeId).toBe(bases[0].META.id);
    expect(current.dirty).toBe(true);
    expect(() => assertEntries(current.workspace.entries)).not.toThrow();
    expect(() => workspaceDocument(current.workspace)).not.toThrow();
    expect(within(screen.getByRole("list")).getAllByRole("button")[0]).toHaveTextContent(
      "Grundgebühr",
    );
    fireEvent.click(screen.getByText("Erneut öffnen"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  },
);

it("accepts no without changing the document or asking again on filtering, and asks on reopening", async () => {
  setup();
  fireEvent.click(screen.getByText("Ohne Grundgebühr öffnen"));
  const original = structuredClone(current.workspace);
  fireEvent.click(screen.getByRole("button", { name: "Nein", exact: true }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  fireEvent.click(screen.getByText("Liste filtern"));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(current.workspace).toEqual(original);
  expect(current.dirty).toBe(false);
  fireEvent.click(screen.getByText("Erneut öffnen"));
  expect(screen.getByRole("dialog", { name: "Grundgebühr hinzufügen?" })).toBeInTheDocument();
});

it("requires a procedure before adding a base fee to an empty document", async () => {
  setup("101", true);
  fireEvent.click(screen.getByText("Ohne Grundgebühr öffnen"));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Position hinzufügen" }));
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Position" }));
  fireEvent.click(screen.getByRole("option", { name: "Grundgebühr", exact: true }));
  expect(screen.getByRole("button", { name: "Position anlegen" })).toBeDisabled();
  expect(screen.getByText(/Bitte zuerst ein Verfahren anlegen/)).toBeInTheDocument();
});

it("offers the base fee again after deleting it", async () => {
  setup();
  fireEvent.click(screen.getByText("Ohne Grundgebühr öffnen"));
  fireEvent.click(screen.getByRole("button", { name: "Ja, Grundgebühr hinzufügen" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(current.workspace.entries).toHaveLength(2);
  fireEvent.click(screen.getByText("Grundgebühr löschen"));
  expect(screen.getByRole("dialog", { name: "Grundgebühr hinzufügen?" })).toBeInTheDocument();
  expect(current.workspace.entries).toHaveLength(1);
});
