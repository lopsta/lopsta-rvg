import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import { describe, expect, it } from "vitest";
import { BillingProvider } from "../../src/renderer/features/billing/state/BillingProvider.jsx";
import { useBilling } from "../../src/renderer/features/billing/state/BillingContext.js";
import { ComplexEditor } from "../../src/renderer/features/billing/components/ComplexEditor.jsx";
import { createLopstaTheme } from "../../src/renderer/theme/createLopstaTheme.js";

function Harness() {
  const { activeEntry } = useBilling();
  return (
    <ComplexEditor
      key={activeEntry.META.id + activeEntry.META.changed.length}
      entry={activeEntry}
    />
  );
}
describe("structured complex editor", () => {
  it("commits valid cost changes and rejects a negative cost while retaining the draft", async () => {
    render(
      <ThemeProvider theme={createLopstaTheme()}>
        <BillingProvider>
          <Harness />
        </BillingProvider>
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Auslagen" }));
    fireEvent.change(screen.getByLabelText("Tatsächlicher Betrag (€)"), {
      target: { value: "-5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Bitte Eingaben prüfen");
    fireEvent.change(screen.getByLabelText("Tatsächlicher Betrag (€)"), {
      target: { value: "9.25" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Übernehmen" })).toBeDisabled());
    fireEvent.click(screen.getByRole("tab", { name: "Auslagen" }));
    expect(screen.getByLabelText("Tatsächlicher Betrag (€)")).toHaveValue(9.25);
    expect(screen.getByLabelText("Seiten Schwarzweiß")).toHaveValue(82);
  });
});
