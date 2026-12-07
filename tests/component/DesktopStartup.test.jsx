import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BillingProvider } from "../../src/renderer/features/billing/state/BillingProvider.jsx";
import { useBilling } from "../../src/renderer/features/billing/state/BillingContext.js";
import { defaultSettings, bundledCatalogs } from "../../src/shared/settings.js";
function Probe() {
  const { result, calculationError } = useBilling();
  return <div>{result.eintraege.length ? "Berechnung verfügbar" : calculationError}</div>;
}
afterEach(() => {
  cleanup();
  delete globalThis.lopsta;
});
it("waits for persisted catalogs and does not expose default fees during desktop startup", async () => {
  let resolve;
  globalThis.lopsta = {
    ipc: {
      invoke: vi.fn(
        () =>
          new Promise((done) => {
            resolve = done;
          }),
      ),
    },
  };
  render(
    <BillingProvider>
      <Probe />
    </BillingProvider>,
  );
  expect(screen.getByText("Einstellungen werden geladen …")).toBeInTheDocument();
  expect(screen.queryByText("Berechnung verfügbar")).not.toBeInTheDocument();
  await act(async () =>
    resolve({
      META: { STATUS: "OK" },
      PAYLOAD: {
        settings: {
          ...defaultSettings,
          retiredCatalogIds: [bundledCatalogs[0].META["katalog-id"]],
        },
        recents: [],
        fonts: ["Arial"],
      },
    }),
  );
  expect(screen.getByText(/Katalog ist ausgesondert/)).toBeInTheDocument();
  expect(screen.queryByText("Berechnung verfügbar")).not.toBeInTheDocument();
});
