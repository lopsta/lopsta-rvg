import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { NoticeGate, LicenseSettings } from "../../src/renderer/pages/LicenseNotice.jsx";
import { BillingContext } from "../../src/renderer/features/billing/state/BillingContext.js";
import { defaultSettings } from "../../src/shared/settings.js";
function launch(settings = defaultSettings, setSettings = vi.fn()) {
  return render(
    <BillingContext.Provider value={{ settings, settingsReady: true, setSettings }}>
      <NoticeGate>
        <div>Arbeitsansicht</div>
        <LicenseSettings />
      </NoticeGate>
    </BillingContext.Provider>,
  );
}
afterEach(() => {
  cleanup();
  localStorage.clear();
  delete globalThis.lopsta;
  vi.restoreAllMocks();
});
it("remembers acceptance until revoked, closes the browser app and prompts on relaunch", () => {
  const close = vi.spyOn(window, "close").mockImplementation(() => {});
  launch();
  const button = screen.getByRole("button", { name: "Lizenz annehmen und fortfahren" });
  expect(button).toBeDisabled();
  expect(screen.queryByText("Arbeitsansicht")).toBeNull();
  expect(screen.getByText(/THE SOFTWARE IS PROVIDED "AS IS"/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(button);
  expect(screen.getByText("Arbeitsansicht")).toBeInTheDocument();
  cleanup();
  launch();
  expect(screen.getByText("Arbeitsansicht")).toBeInTheDocument();
  expect(screen.queryByText("MIT-Lizenz")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Lizenz widerrufen/ }));
  expect(close).toHaveBeenCalledOnce();
  expect(screen.queryByText("Arbeitsansicht")).not.toBeInTheDocument();
  cleanup();
  launch();
  expect(screen.getByRole("button", { name: /Lizenz annehmen/ })).toBeDisabled();
});
it("keeps the notice visible when saving fails and unlocks the next desktop launch only with a saved receipt", async () => {
  const invoke = vi
    .fn()
    .mockRejectedValueOnce(new Error("Disk full"))
    .mockImplementation(async (message) => ({
      META: { STATUS: "OK" },
      PAYLOAD: { settings: message.PAYLOAD.settings },
    }));
  globalThis.lopsta = { ipc: { invoke } };
  const update = vi.fn();
  launch({ ...defaultSettings, acknowledgedNotice: "old" }, update);
  fireEvent.click(screen.getByRole("checkbox"));
  const confirm = screen.getByRole("button", { name: "Lizenz annehmen und fortfahren" });
  fireEvent.click(confirm);
  expect(await screen.findByText(/Bestätigung konnte nicht gespeichert/)).toBeInTheDocument();
  expect(update).not.toHaveBeenCalled();
  fireEvent.click(confirm);
  await vi.waitFor(() => expect(update).toHaveBeenCalledOnce());
  cleanup();
  launch(update.mock.calls[0][0]);
  expect(screen.getByText("Arbeitsansicht")).toBeInTheDocument();
  invoke
    .mockResolvedValueOnce({
      META: { STATUS: "OK" },
      PAYLOAD: { settings: defaultSettings },
    })
    .mockResolvedValueOnce({ META: { STATUS: "OK" }, PAYLOAD: {} });
  fireEvent.click(screen.getByRole("button", { name: /Lizenz widerrufen/ }));
  await vi.waitFor(() => expect(invoke.mock.lastCall[0].META.ENDPOINT.ROUTE).toBe("app.quit"));
  expect(invoke.mock.calls.at(-2)[0].PAYLOAD.settings.acknowledgedNotice).toBeNull();
});
it("quits immediately when the initial license is declined", async () => {
  const invoke = vi.fn().mockResolvedValue({ META: { STATUS: "OK" }, PAYLOAD: {} });
  globalThis.lopsta = { ipc: { invoke } };
  launch();
  fireEvent.click(screen.getByRole("button", { name: /Lizenz ablehnen/ }));
  expect(invoke).toHaveBeenCalledOnce();
  expect(invoke.mock.lastCall[0].META.ENDPOINT.ROUTE).toBe("app.quit");
  expect(screen.queryByText("Arbeitsansicht")).not.toBeInTheDocument();
});
