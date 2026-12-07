import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { BillingProvider } from "../../src/renderer/features/billing/state/BillingProvider.jsx";
import { useBilling } from "../../src/renderer/features/billing/state/BillingContext.js";
import { WorkspaceDialogs } from "../../src/renderer/features/billing/components/WorkspaceDialogs.jsx";
import * as rvg from "../../src/renderer/features/billing/model/rvg.js";

function Harness() {
  const { setDialog, setShowGrandTotal } = useBilling();
  return (
    <>
      <button onClick={() => setDialog("export")}>Export öffnen</button>
      <button onClick={() => setShowGrandTotal(true)}>Gesamtrechnung einschalten</button>
      <WorkspaceDialogs />
    </>
  );
}
function setup() {
  render(
    <MemoryRouter>
      <BillingProvider>
        <Harness />
      </BillingProvider>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByText("Export öffnen"));
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Dateiformat" }));
  fireEvent.click(screen.getByRole("option", { name: "DOCX · Gebührenberechnung" }));
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("downloads a real Word file from the export dialog", async () => {
  const download = vi.spyOn(rvg, "download").mockImplementation(() => {});
  setup();
  expect(screen.getByRole("combobox", { name: "Spaltenfolge" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Datei herunterladen" }));
  await waitFor(() => expect(download).toHaveBeenCalledOnce());
  const [bytes, name, mime] = download.mock.calls[0];
  expect([...new Uint8Array(bytes).slice(0, 2)]).toEqual([80, 75]);
  expect(name).toBe("0248-26-berechnung.docx");
  expect(mime).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

it("shows asynchronous export failures and permits retrying", async () => {
  const download = vi.spyOn(rvg, "download").mockImplementation(() => {});
  vi.spyOn(rvg, "billingExport").mockRejectedValueOnce(new Error("DOCX-Testfehler"));
  setup();
  fireEvent.click(screen.getByRole("button", { name: "Datei herunterladen" }));
  expect(await screen.findByText("DOCX-Testfehler")).toBeInTheDocument();
  expect(download).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Datei herunterladen" })).toBeEnabled();
});

it("passes the preview's grand total selection to document export", async () => {
  vi.spyOn(rvg, "download").mockImplementation(() => {});
  const exportFile = vi.spyOn(rvg, "billingExport").mockResolvedValue(new ArrayBuffer(0));
  setup();
  fireEvent.click(screen.getByText("Gesamtrechnung einschalten"));
  fireEvent.click(screen.getByRole("button", { name: "Datei herunterladen" }));
  await waitFor(() => expect(exportFile).toHaveBeenCalledOnce());
  expect(exportFile.mock.calls[0][2]).toEqual(expect.objectContaining({ showGrandTotal: true }));
});
