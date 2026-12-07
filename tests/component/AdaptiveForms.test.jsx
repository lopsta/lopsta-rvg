import { useState } from "react";
import { calculateEffectiveHearingMinutes } from "@lopsta/rvg";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BillingContext } from "../../src/renderer/features/billing/state/BillingContext.js";
import { ComplexEditor } from "../../src/renderer/features/billing/components/ComplexEditor.jsx";
import { createLopstaTheme } from "../../src/renderer/theme/createLopstaTheme.js";
import { assertEntries, bill, newEntry } from "../../src/renderer/features/billing/model/rvg.js";
import { BillingRows } from "../../src/renderer/features/billing/components/BillingRows.jsx";
import codelists from "../../src/renderer/features/billing/model/codelists.json";
import samples from "../../src/renderer/features/billing/model/samples.json";
afterEach(cleanup);

function Harness({ entry, saved, related = [] }) {
  const [formDirty, setFormDirty] = useState(false);
  return (
    <ThemeProvider theme={createLopstaTheme()}>
      <BillingContext.Provider
        value={{
          workspace: { entries: [entry, ...related] },
          formDirty,
          setFormDirty,
          setDialog: vi.fn(),
          commit: (value) => {
            assertEntries([value, ...related]);
            saved(value);
            setFormDirty(false);
          },
        }}
      >
        <ComplexEditor entry={entry} />
      </BillingContext.Provider>
    </ThemeProvider>
  );
}
function setup(kind, caseType = "101") {
  const entry = newEntry(
    { aktenzeichen: "Test 123", stelle: { art: "gericht", bezeichnung: "Testgericht" } },
    kind,
    caseType,
  );
  const saved = vi.fn();
  const related = kind === "001" ? [newEntry({}, "002", caseType)] : [];
  if (kind === "001") entry.PAYLOAD.CORE["context-ref"] = related[0].META.id;
  render(<Harness entry={entry} saved={saved} related={related} />);
  return { entry, saved, related };
}
const select = (label, option) => {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
  fireEvent.click(screen.getByRole("option", { name: option, exact: true }));
};
describe("adaptive editor interactions", () => {
  it.each(["hearing", "outside"])("saves clock-only absence with the %s date", (kind) => {
    const { entry, saved } = setup(kind);
    const date = entry.PAYLOAD.CORE.leistungszeit.beginn.slice(0, 10);
    fireEvent.click(screen.getByRole("tab", { name: "Tagegelder" }));
    fireEvent.click(screen.getByRole("button", { name: "Abwesenheit erfassen" }));
    expect(screen.getByLabelText("Abwesenheit von")).toHaveValue(
      entry.PAYLOAD.CORE.leistungszeit.beginn.slice(11),
    );
    fireEvent.change(screen.getByLabelText("Abwesenheit von"), { target: { value: "08:30" } });
    fireEvent.change(screen.getByLabelText("Abwesenheit bis"), { target: { value: "18:45" } });
    fireEvent.click(screen.getByRole("tab", { name: "Gebühren" }));
    fireEvent.click(screen.getByRole("tab", { name: "Tagegelder" }));
    expect(screen.getByLabelText("Abwesenheit von")).toHaveValue("08:30");
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.DETAILS.abwesenheit).toEqual({
      von: `${date}T08:30`,
      bis: `${date}T18:45`,
      ausland: false,
    });
    expect(entry.PAYLOAD.DETAILS.abwesenheit).toBeUndefined();
  });
  it("hides regular absence fields for a partial allowance and restores their values", () => {
    setup("hearing");
    fireEvent.click(screen.getByRole("tab", { name: "Tagegelder" }));
    fireEvent.click(screen.getByRole("button", { name: "Abwesenheit erfassen" }));
    fireEvent.change(screen.getByLabelText("Abwesenheit von"), { target: { value: "08:30" } });
    fireEvent.change(screen.getByLabelText("Abwesenheit bis"), { target: { value: "18:45" } });
    fireEvent.click(screen.getByRole("switch", { name: "Geschäftsreise ins Ausland" }));
    const share = screen.getByRole("switch", { name: "Nur anteilige Tagegelder abrechnen" });
    fireEvent.click(share);
    expect(screen.getByLabelText("Anteiliger Betrag (€)")).toBeVisible();
    expect(screen.queryByLabelText("Abwesenheit von")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Abwesenheit bis")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Geschäftsreise ins Ausland")).not.toBeInTheDocument();
    fireEvent.click(share);
    expect(screen.getByLabelText("Abwesenheit von")).toHaveValue("08:30");
    expect(screen.getByLabelText("Abwesenheit bis")).toHaveValue("18:45");
    expect(screen.getByLabelText("Geschäftsreise ins Ausland")).toBeChecked();
  });
  it("uses a changed appointment date only for absence inputs without an explicit date", () => {
    const { saved } = setup("hearing");
    fireEvent.click(screen.getByRole("tab", { name: "Tagegelder" }));
    fireEvent.click(screen.getByRole("button", { name: "Abwesenheit erfassen" }));
    fireEvent.change(screen.getByLabelText("Abwesenheit von"), { target: { value: "08:30" } });
    fireEvent.change(screen.getByLabelText("Abwesenheit bis"), {
      target: { value: "30.09.2026T18:45" },
    });
    fireEvent.click(screen.getByRole("tab", { name: "Gebühren" }));
    fireEvent.change(screen.getByLabelText(/^Datum/), { target: { value: "2026-09-28" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.DETAILS.abwesenheit).toMatchObject({
      von: "2026-09-28T08:30",
      bis: "2026-09-30T18:45",
    });
  });
  it("displays stored multi-day absence and saves explicit German dates", () => {
    const entry = newEntry({}, "hearing");
    entry.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-28T09:00", ende: "2026-09-28T12:00" };
    entry.PAYLOAD.DETAILS.abwesenheit = {
      von: "2026-09-27T18:00",
      bis: "2026-09-29T08:00",
      ausland: true,
    };
    const saved = vi.fn();
    render(<Harness entry={entry} saved={saved} />);
    fireEvent.click(screen.getByRole("tab", { name: "Tagegelder" }));
    expect(screen.getByLabelText("Abwesenheit von")).toHaveValue("27.09.2026T18:00");
    expect(screen.getByLabelText("Abwesenheit bis")).toHaveValue("29.09.2026T08:00");
    fireEvent.change(screen.getByLabelText("Abwesenheit von"), {
      target: { value: "26.09.2026T17:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verwerfen" }));
    expect(screen.getByLabelText("Abwesenheit von")).toHaveValue("27.09.2026T18:00");
    fireEvent.change(screen.getByLabelText("Abwesenheit von"), {
      target: { value: "26.09.2026T17:00" },
    });
    fireEvent.change(screen.getByLabelText("Abwesenheit bis"), {
      target: { value: "29.09.2026T19:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.DETAILS.abwesenheit).toEqual({
      von: "2026-09-26T17:00",
      bis: "2026-09-29T19:00",
      ausland: true,
    });
  });
  it.each(["24:00", "12:60", "31.02.2026T12:00", "29.02.2026T12:00", "28.09.2026", ""])(
    "rejects invalid absence input %s",
    (value) => {
      const { saved } = setup("hearing");
      fireEvent.click(screen.getByRole("tab", { name: "Tagegelder" }));
      fireEvent.click(screen.getByRole("button", { name: "Abwesenheit erfassen" }));
      fireEvent.change(screen.getByLabelText("Abwesenheit von"), { target: { value } });
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent("gültigen Abwesenheitszeitraum");
      expect(screen.getByLabelText("Abwesenheit von")).toHaveValue(value);
    },
  );
  it("rejects a reversed absence without assuming the following day", () => {
    const { saved } = setup("hearing");
    fireEvent.click(screen.getByRole("tab", { name: "Tagegelder" }));
    fireEvent.click(screen.getByRole("button", { name: "Abwesenheit erfassen" }));
    fireEvent.change(screen.getByLabelText("Abwesenheit von"), { target: { value: "18:00" } });
    fireEvent.change(screen.getByLabelText("Abwesenheit bis"), { target: { value: "08:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Bis darf nicht vor Von liegen");
  });
  it.each(["101", "102"])("combines native hearing date and times for case %s", (caseType) => {
    const { entry, saved } = setup("hearing", caseType);
    const initial = entry.PAYLOAD.CORE.leistungszeit;
    expect(screen.getByLabelText(/^Datum/)).toHaveAttribute("type", "date");
    expect(screen.getByLabelText(/^Datum/)).toHaveValue(initial.beginn.slice(0, 10));
    expect(screen.getByLabelText(/^Beginn/)).toHaveAttribute("type", "time");
    expect(screen.getByLabelText(/^Beginn/)).toHaveValue(initial.beginn.slice(11, 16));
    expect(screen.getByLabelText(/^Ende/)).toHaveAttribute("type", "time");
    expect(screen.getByLabelText(/^Ende/)).toHaveValue(initial.ende.slice(11, 16));
    expect(screen.queryByLabelText("Terminbeginn")).not.toBeInTheDocument();
    if (caseType === "102")
      fireEvent.change(screen.getByLabelText("Maßgebliche Geldbuße (€)"), {
        target: { value: "100" },
      });
    for (const [label, value] of [
      [/^Datum/, "2026-09-20"],
      [/^Beginn/, "09:00"],
      [/^Ende/, "13:15"],
    ])
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fireEvent.click(screen.getByRole("tab", { name: "Metadaten" }));
    fireEvent.click(screen.getByRole("tab", { name: "Gebühren" }));
    expect(screen.getByLabelText(/^Datum/)).toHaveValue("2026-09-20");
    expect(screen.getByLabelText(/^Beginn/)).toHaveValue("09:00");
    expect(screen.getByLabelText(/^Ende/)).toHaveValue("13:15");
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.CORE.leistungszeit).toEqual({
      beginn: "2026-09-20T09:00",
      ende: "2026-09-20T13:15",
    });
    expect(entry.PAYLOAD.CORE.leistungszeit).toEqual(initial);
  });
  it.each([
    [/^Datum/, "2026-09-20"],
    [/^Beginn/, "00:00"],
    [/^Ende/, "23:59"],
  ])(
    "requires and restores the hearing field %s without losing the other inputs",
    (label, value) => {
      const { saved } = setup("hearing");
      fireEvent.change(screen.getByLabelText(label), { target: { value: "" } });
      fireEvent.click(screen.getByRole("tab", { name: "Metadaten" }));
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent("Bitte Datum, Beginn und Ende");
      fireEvent.click(screen.getByRole("tab", { name: "Gebühren" }));
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).toHaveBeenCalledOnce();
    },
  );
  it("rejects an earlier hearing end on the same date", () => {
    const { saved } = setup("hearing");
    fireEvent.change(screen.getByLabelText(/^Beginn/), { target: { value: "13:15" } });
    fireEvent.change(screen.getByLabelText(/^Ende/), { target: { value: "09:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Ende darf nicht vor dem Beginn liegen");
  });
  it("restores all hearing inputs when discarding changes", () => {
    const { entry, saved } = setup("hearing");
    for (const [label, value] of [
      [/^Datum/, "2026-09-20"],
      [/^Beginn/, "09:00"],
      [/^Ende/, "13:15"],
    ])
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fireEvent.click(screen.getByRole("button", { name: "Verwerfen" }));
    expect(screen.getByLabelText(/^Datum/)).toHaveValue(
      entry.PAYLOAD.CORE.leistungszeit.beginn.slice(0, 10),
    );
    expect(screen.getByLabelText(/^Beginn/)).toHaveValue(
      entry.PAYLOAD.CORE.leistungszeit.beginn.slice(11, 16),
    );
    expect(screen.getByLabelText(/^Ende/)).toHaveValue(
      entry.PAYLOAD.CORE.leistungszeit.ende.slice(11, 16),
    );
    expect(screen.getByRole("button", { name: "Übernehmen" })).toBeDisabled();
    expect(saved).not.toHaveBeenCalled();
  });
  it("requires an explicit date to correct a stored multi-day hearing", () => {
    const entry = newEntry({}, "hearing");
    entry.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-20T09:00", ende: "2026-09-21T13:15" };
    const saved = vi.fn();
    render(<Harness entry={entry} saved={saved} />);
    expect(screen.getByRole("alert")).toHaveTextContent("mehrere Tage");
    expect(screen.getByLabelText(/^Datum/)).toHaveValue("");
    fireEvent.change(screen.getByLabelText(/^Beginn/), { target: { value: "10:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/^Datum/), { target: { value: "2026-09-20" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved.mock.calls[0][0].PAYLOAD.CORE.leistungszeit).toEqual({
      beginn: "2026-09-20T10:00",
      ende: "2026-09-20T13:15",
    });
  });
  it.each([
    ["001", ["001"]],
    ["002", ["001", "002", "003", "004"]],
    ["003", ["001", "003"]],
    ["004", ["001", "003"]],
  ])("offers the 4141 alternatives for stage %s and clears a selection", (stage, codes) => {
    const entry = newEntry({}, "002");
    entry.PAYLOAD.CORE["type-of-stage"] = stage;
    if (stage !== "002") delete entry.PAYLOAD.CORE.forum;
    entry.PAYLOAD.DETAILS.erledigung = { grund: "001" };
    const saved = vi.fn();
    render(<Harness entry={entry} saved={saved} />);
    fireEvent.mouseDown(
      screen.getByRole("combobox", { name: "Zusätzliche Gebühr Nr. 4141 VV RVG" }),
    );
    expect(screen.getAllByRole("option").map((item) => item.textContent)).toEqual([
      "Keine Gebühr",
      ...codes.map(
        (code) => "Alternative " + Number(code) + " · " + codelists.erledigungsgrund__straf[code],
      ),
    ]);
    fireEvent.click(screen.getByRole("option", { name: "Keine Gebühr" }));
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.DETAILS).not.toHaveProperty("erledigung");
  });
  it("groups each additional fee with its own supplemental inputs", () => {
    const { saved } = setup("002");
    expect(screen.queryByRole("switch", { name: /StrRehaG|4146/ })).not.toBeInTheDocument();
    const confiscation = screen.getByRole("group", {
      name: "Tätigkeit im Zusammenhang mit Einziehung",
    });
    const adhesion = screen.getByRole("group", {
      name: /4143 VV RVG/,
    });
    const complaint = screen.getByRole("group", { name: /4145 VV RVG/ });
    for (const row of [confiscation, adhesion, complaint]) {
      fireEvent.click(within(row).getByRole("switch"));
    }
    expect(screen.queryByLabelText("Erledigungsdatum")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Anwaltliche Mitwirkung")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Hauptverhandlung bestimmt")).not.toBeInTheDocument();
    select(
      "Zusätzliche Gebühr Nr. 4141 VV RVG",
      "Alternative 1 · Nicht nur vorläufige Einstellung",
    );
    fireEvent.change(within(confiscation).getByLabelText("Gegenstandswert (€)"), {
      target: { value: "5000" },
    });
    fireEvent.change(within(adhesion).getByLabelText("Gegenstandswert (€)"), {
      target: { value: "2000" },
    });
    fireEvent.change(within(complaint).getByLabelText("Gegenstandswert (€)"), {
      target: { value: "1500" },
    });
    fireEvent.click(within(confiscation).getByRole("switch"));
    expect(within(confiscation).queryByLabelText("Gegenstandswert (€)")).not.toBeInTheDocument();
    expect(within(adhesion).getByLabelText("Gegenstandswert (€)")).toHaveValue(2000);
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.DETAILS).not.toHaveProperty("einziehung");
    expect(saved.mock.calls[0][0].PAYLOAD.DETAILS.adhaesion).toEqual({
      anspruch: { gegenstandswert: 2000 },
      beschwerde: { gegenstandswert: 1500 },
    });
    const billing = JSON.stringify(bill([saved.mock.calls[0][0]], null, "2025-06-01"));
    expect(billing).toContain("4143-000-000");
    expect(billing).toContain("4145-000-000");
    expect(saved.mock.calls[0][0].PAYLOAD.DETAILS.erledigung).toEqual({ grund: "001" });
    expect(JSON.stringify(bill([saved.mock.calls[0][0]], null, "2025-06-01"))).toContain(
      "4141-001-000",
    );
  });
  it("retains a stored complaint and both values when switching to appeal", () => {
    const entry = newEntry({}, "002");
    entry.PAYLOAD.DETAILS.adhaesion = { art: "003", gegenstandswert: 1500 };
    const saved = vi.fn();
    render(<Harness entry={entry} saved={saved} />);
    const complaint = screen.getByRole("group", { name: /4145 VV RVG/ });
    expect(within(complaint).getByLabelText("Gegenstandswert (€)")).toHaveValue(1500);
    const claim = screen.getByRole("group", { name: /4143 VV RVG/ });
    fireEvent.click(within(claim).getByRole("switch"));
    fireEvent.change(within(claim).getByLabelText("Gegenstandswert (€)"), {
      target: { value: "5000" },
    });
    select("Verfahrensstufe", "Berufung");
    const appeal = screen.getByRole("group", { name: /4144 VV RVG/ });
    expect(within(appeal).getByLabelText("Gegenstandswert (€)")).toHaveValue(5000);
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    const stored = saved.mock.calls[0][0];
    expect(stored.PAYLOAD.DETAILS.adhaesion).toEqual({
      anspruch: { gegenstandswert: 5000 },
      beschwerde: { gegenstandswert: 1500 },
    });
    const result = JSON.stringify(bill([stored], null, "2025-06-01"));
    expect(result).toContain("4144-000-000");
    expect(result).toContain("4145-000-000");
    fireEvent.click(within(appeal).getByRole("switch"));
    expect(within(complaint).getByLabelText("Gegenstandswert (€)")).toHaveValue(1500);
    fireEvent.click(within(complaint).getByRole("switch"));
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved.mock.calls[1][0].PAYLOAD.DETAILS).not.toHaveProperty("adhaesion");
  });
  it.each([
    ["102", "Erledigung durch Rücknahme des Einspruchs oder der Rechtsbeschwerde", "004", "5115"],
  ])(
    "preserves completion facts while editing reason and procedure dates for case %s",
    (caseType, reason, code, feeId) => {
      const entry = newEntry({}, "002", caseType);
      entry.PAYLOAD.DETAILS.erledigung = {
        grund: "001",
        "anwaltliche-mitwirkung": false,
        "hauptverhandlung-bestimmt": true,
        "hauptverhandlung-datum": "2026-10-15",
        "erledigung-datum": "2026-10-01",
      };
      if (caseType === "102")
        entry.PAYLOAD.DETAILS.geldbusse = { grundlage: "001", bemessungsbetrag: 100 };
      const saved = vi.fn();
      render(<Harness entry={entry} saved={saved} />);
      select("Erledigungsgrund", reason);
      fireEvent.change(screen.getByLabelText("Leistungsende"), { target: { value: "31.12.2026" } });
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).toHaveBeenCalledOnce();
      const result = saved.mock.calls[0][0];
      expect(result.PAYLOAD.DETAILS.erledigung).toEqual({
        grund: code,
        "anwaltliche-mitwirkung": false,
        "hauptverhandlung-bestimmt": true,
        "hauptverhandlung-datum": "2026-10-15",
        "erledigung-datum": "2026-10-01",
      });
      expect(JSON.stringify(bill([result], null, "2025-06-01"))).not.toContain(feeId);
      expect(entry.PAYLOAD.DETAILS.erledigung["anwaltliche-mitwirkung"]).toBe(false);
    },
  );
  it.each(["101", "102"])("normalizes date-only procedure periods for case type %s", (caseType) => {
    const { saved } = setup("002", caseType);
    if (caseType === "102") {
      fireEvent.change(screen.getByLabelText("Maßgebliche Geldbuße (€)"), {
        target: { value: "100" },
      });
    }
    fireEvent.change(screen.getByLabelText("Leistungsbeginn"), { target: { value: "02.09.2026" } });
    fireEvent.change(screen.getByLabelText("Leistungsende"), { target: { value: "02.09.2026" } });
    expect(screen.getByLabelText("Leistungsbeginn")).toHaveValue("02.09.2026");
    expect(screen.getByLabelText("Leistungsende")).toHaveValue("02.09.2026");
    expect(screen.getByLabelText("Leistungsbeginn")).toHaveAttribute("aria-invalid", "false");
    fireEvent.click(screen.getByRole("tab", { name: "Metadaten" }));
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.CORE.leistungszeit).toEqual({
      beginn: "2026-09-02T00:00",
      ende: "2026-09-02T23:59",
    });
  });
  it("allows adding an explicit time after a date-only procedure input", () => {
    const { saved } = setup("002");
    fireEvent.change(screen.getByLabelText("Leistungsbeginn"), { target: { value: "02.09.2026" } });
    for (const suffix of [" ", " 1", " 10", " 10:", " 10:3", " 10:30"]) {
      fireEvent.change(screen.getByLabelText("Leistungsbeginn"), {
        target: { value: `02.09.2026${suffix}` },
      });
      expect(screen.getByLabelText("Leistungsbeginn")).toHaveValue(`02.09.2026${suffix}`);
    }
    fireEvent.change(screen.getByLabelText("Leistungsende"), { target: { value: "02.09.2026" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.CORE.leistungszeit).toEqual({
      beginn: "2026-09-02T10:30",
      ende: "2026-09-02T23:59",
    });
  });
  it.each([
    ["004", "Leistungsbeginn"],
    ["outside", "Terminbeginn"],
  ])("still requires a time for %s", (kind, label) => {
    const { saved } = setup(kind);
    fireEvent.change(screen.getByLabelText(label), { target: { value: "02.09.2026" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByLabelText(label)).toHaveAttribute("aria-invalid", "true");
  });
  it.each(["31.02.2026", "29.02.2026"])("rejects invalid date-only procedure input %s", (input) => {
    const { saved } = setup("002");
    fireEvent.change(screen.getByLabelText("Leistungsbeginn"), { target: { value: input } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Leistungsbeginn")).toHaveValue(input);
    expect(screen.getByLabelText("Leistungsbeginn")).toHaveAttribute("aria-invalid", "true");
  });
  it.each([
    ["002", "Leistungsbeginn", "Leistungsende"],
    ["outside", "Terminbeginn", "Terminende"],
  ])("edits %s periods in German format and commits local ISO minutes", (kind, start, end) => {
    const { entry, saved } = setup(kind);
    const initial = entry.PAYLOAD.CORE.leistungszeit.beginn;
    expect(screen.getByLabelText(start)).toHaveValue(
      `${initial.slice(8, 10)}.${initial.slice(5, 7)}.${initial.slice(0, 4)} ${initial.slice(11)}`,
    );
    fireEvent.change(screen.getByLabelText(start), { target: { value: "02.09.2026 10:00" } });
    fireEvent.change(screen.getByLabelText(end), { target: { value: "02.09.2026 23:59" } });
    fireEvent.click(screen.getByRole("tab", { name: "Metadaten" }));
    fireEvent.click(screen.getByRole("tab", { name: "Gebühren" }));
    expect(screen.getByLabelText(start)).toHaveValue("02.09.2026 10:00");
    expect(screen.getByLabelText(end)).toHaveValue("02.09.2026 23:59");
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.CORE.leistungszeit).toEqual({
      beginn: "2026-09-02T10:00",
      ende: "2026-09-02T23:59",
    });
  });
  it.each(["31.02.2026 10:00", "02.09.2026 24:00", "02.09.2026 10:", ""])(
    "retains invalid German input %s without committing it",
    (input) => {
      const { saved } = setup("002");
      fireEvent.change(screen.getByLabelText("Leistungsbeginn"), { target: { value: input } });
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByLabelText("Leistungsbeginn")).toHaveValue(input);
    },
  );
  it("rejects a German period whose end precedes its start", () => {
    const { saved } = setup("002");
    fireEvent.change(screen.getByLabelText("Leistungsbeginn"), {
      target: { value: "02.09.2026 10:00" },
    });
    fireEvent.change(screen.getByLabelText("Leistungsende"), {
      target: { value: "01.09.2026 10:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Ende darf nicht vor dem Beginn liegen");
  });
  it("requires a score decision when imported appointed counsel is changed to private counsel", () => {
    const entry = newEntry({}, "002");
    entry.PAYLOAD.CORE.pflichtverteidigung = true;
    delete entry.PAYLOAD.CORE.wahlanwalt;
    const saved = vi.fn();
    render(<Harness entry={entry} saved={saved} />);
    fireEvent.click(screen.getByRole("switch", { name: "Pflichtverteidigung" }));
    expect(screen.getByText("Bitte Scores festlegen.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Scores anpassen" }));
    fireEvent.click(screen.getByRole("button", { name: "Scores übernehmen" }));
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
  });
  it("edits a real medium and removes file-only fields when switching the delivery type", () => {
    const { saved } = setup("002");
    fireEvent.click(screen.getByRole("tab", { name: "Auslagen" }));
    fireEvent.click(screen.getByRole("button", { name: "Arbeitsgang hinzufügen" }));
    select("Medium", "Datenträger");
    expect(screen.queryByLabelText("Anzahl Dateien")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Anzahl Datenträger"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Dateien je Datenträger"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    const row =
      saved.mock.calls[0][0].PAYLOAD.DETAILS.auslagen.dokumentenpauschale[
        "elektronische-ueberlassungen"
      ][0];
    expect(row.datentraeger).toEqual({ art: "USB-Stick", anzahl: 2, "dateien-je-datentraeger": 3 });
    expect(row).not.toHaveProperty("dateien-anzahl");
    expect(row["arbeitsgang-id"]).toBeTruthy();
  });
  it("saves weighted criteria without an independent total", () => {
    const { saved } = setup("001");
    fireEvent.click(screen.getByRole("button", { name: "Scores anpassen" }));
    fireEvent.click(screen.getByRole("switch", { name: "Gesamtscore unabhängig einstellen" }));
    fireEvent.change(screen.getByRole("slider", { name: "Umfang der Tätigkeit" }), {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Scores übernehmen" }));
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    const scores = saved.mock.calls[0][0].PAYLOAD.CORE.wahlanwalt.ermessen;
    expect(scores.modus).toBe("gewichtet");
    expect(scores["score-umfang"]).toBe(100);
    expect(scores).not.toHaveProperty("score-total");
  });
  it("groups the complete bill but shows no invoice totals in a single-entry preview", () => {
    const result = bill(samples, null, "2025-06-01");
    const { rerender } = render(<BillingRows result={result} showGrandTotal />);
    expect(screen.getAllByRole("table", { name: / Positionen$/ })).toHaveLength(
      result.komplexe.length,
    );
    expect(
      screen.getByRole("table", { name: "Einzelnachweis für Post und Telekommunikation" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Abrechnungssummen")).toHaveTextContent("Gesamtrechnung");
    rerender(<BillingRows result={result} sourceId={samples[0].META.id} compact />);
    expect(screen.getAllByRole("table")).toHaveLength(1);
    expect(screen.queryByLabelText("Abrechnungssummen")).not.toBeInTheDocument();
    rerender(
      <BillingRows
        result={result}
        document
        showGrandTotal
        settings={{ fontFamily: "Arial", fontSize: 10 }}
      />,
    );
    const frame = screen.getByTitle("A4-Dokumentvorschau");
    expect(frame).toHaveAttribute("sandbox", "allow-same-origin");
    expect(frame.getAttribute("srcdoc")).toContain('<section class="invoice-summary"');
  });
  it("renders calculated appointment rows, which do not contain input payloads", () => {
    const entry = newEntry({}, "hearing");
    render(
      <ThemeProvider theme={createLopstaTheme()}>
        <BillingRows result={bill([entry], null, "2025-06-01")} />
      </ThemeProvider>,
    );
    expect(screen.getByText("Terminsgebühr (Amtsgericht)")).toBeInTheDocument();
  });
  it.each([
    ["001", ["Gebühren"]],
    ["002", ["Gebühren", "Auslagen", "Metadaten"]],
    ["hearing", ["Gebühren", "Fahrtkosten", "Tagegelder", "Metadaten"]],
    ["004", ["Gebühren", "Auslagen", "Metadaten"]],
  ])("shows the proper tabs for %s", (kind, tabs) => {
    setup(kind);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(tabs);
    expect(screen.queryByLabelText("Aktenzeichen")).not.toBeInTheDocument();
    if (kind === "001") {
      expect(screen.queryByRole("combobox", { name: "Verfahrensstufe" })).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Leistungsbeginn")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Leistungsende")).not.toBeInTheDocument();
      expect(
        screen.getByRole("combobox", { name: "Zugeordnetes Verfahren für Grundgebühr" }),
      ).toBeInTheDocument();
      return;
    }
    if (kind === "hearing")
      expect(screen.queryByRole("combobox", { name: /Art des Termins/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Metadaten" }));
    expect(screen.getByLabelText("Aktenzeichen")).toHaveValue("Test 123");
  });
  it("switches score modes transactionally and saves only the selected contract", () => {
    const { saved } = setup("001");
    fireEvent.click(screen.getByRole("button", { name: "Scores anpassen" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getAllByRole("slider")).toHaveLength(1);
    fireEvent.click(
      within(dialog).getByRole("switch", { name: "Gesamtscore unabhängig einstellen" }),
    );
    expect(within(dialog).getAllByRole("slider")).toHaveLength(5);
    fireEvent.change(within(dialog).getByRole("slider", { name: "Umfang der Tätigkeit" }), {
      target: { value: "80" },
    });
    expect(within(dialog).getByText("Gesamtscore: 55 / 100")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Abbrechen" }));
    expect(screen.getByRole("button", { name: "Übernehmen" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Scores anpassen" }));
    fireEvent.change(screen.getByRole("slider", { name: "Gesamtscore der Ermessensausübung" }), {
      target: { value: "62.5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Scores übernehmen" }));
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved.mock.calls[0][0].PAYLOAD.CORE.wahlanwalt.ermessen).toEqual({
      modus: "unabhaengig",
      "score-total": 62.5,
    });
  });
  it("hides discretion for appointed counsel and court groups in appeals", () => {
    const { saved } = setup("002");
    select("Verfahrensstufe", "Berufung");
    expect(screen.queryByRole("combobox", { name: "Gerichtsgruppe" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: "Pflichtverteidigung" }));
    expect(screen.queryByRole("button", { name: "Scores anpassen" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved.mock.calls[0][0].PAYLOAD.CORE).not.toHaveProperty("forum");
  });
  it.each(["hearing", "004"])(
    "stores mileage, parking and a reversible travel share for %s",
    (kind) => {
      const { saved } = setup(kind);
      if (kind === "004") select("Einzeltätigkeit", codelists.einzeltaetigkeit__straf["104"]);
      fireEvent.click(screen.getByRole("tab", { name: "Fahrtkosten" }));
      const parkingSection = screen.getByRole("heading", { name: "Parkkosten zum Kfz" })
        .parentElement.parentElement;
      fireEvent.click(within(parkingSection).getByRole("button", { name: "Hinzufügen" }));
      fireEvent.change(screen.getByLabelText("Parkkosten (€)"), { target: { value: "14.5" } });
      const section = screen.getByRole("heading", { name: "Eigenes Fahrzeug" }).parentElement
        .parentElement;
      fireEvent.click(within(section).getByRole("button", { name: "Hinzufügen" }));
      fireEvent.change(screen.getByLabelText("Kilometer"), { target: { value: "24" } });
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved.mock.calls[0][0].PAYLOAD.DETAILS.fahrtkosten).toMatchObject({
        kfz: [{ km: 24 }],
        parkkosten: [{ bezeichnung: "Parkkosten", betrag: 14.5 }],
      });
      expect(screen.getByLabelText("Parkkosten (€)")).toHaveValue(14.5);
      const stored = saved.mock.calls[0][0];
      const result = bill([stored], null, "2025-06-01");
      expect(result.eintraege[0].fahrtkostenSummen.gesamt).toBe(24.58);
      cleanup();
      render(<Harness entry={stored} saved={saved} />);
      fireEvent.click(screen.getByRole("tab", { name: "Fahrtkosten" }));
      const share = screen.getByRole("switch", { name: "Nur anteilige Fahrtkosten abrechnen" });
      fireEvent.click(share);
      fireEvent.change(screen.getByLabelText("Anteiliger Betrag (€)"), { target: { value: "10" } });
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(
        bill([saved.mock.lastCall[0]], null, "2025-06-01").eintraege[0].fahrtkostenSummen.gesamt,
      ).toBe(10);
      fireEvent.click(share);
      expect(screen.getByLabelText("Kilometer")).toHaveValue(24);
      expect(screen.getByLabelText("Parkkosten (€)")).toHaveValue(14.5);
    },
  );
  it("opens a zero share without item lists and saves valid item lists when switched off", () => {
    const entry = newEntry({}, "hearing");
    entry.PAYLOAD.DETAILS.fahrtkosten = { anteilig: { betrag: 0 } };
    const saved = vi.fn();
    render(<Harness entry={entry} saved={saved} />);
    fireEvent.click(screen.getByRole("tab", { name: "Fahrtkosten" }));
    expect(screen.getByLabelText("Anteiliger Betrag (€)")).toHaveValue(0);
    fireEvent.click(screen.getByRole("switch", { name: "Nur anteilige Fahrtkosten abrechnen" }));
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved.mock.lastCall[0].PAYLOAD.DETAILS.fahrtkosten).toEqual({
      kfz: [],
      "andere-verkehrsmittel": [],
      parkkosten: [],
      "sonstige-auslagen-geschaeftsreise": [],
    });
  });
  it("shows travel immediately for assistance and returns to fees when that choice is discarded", () => {
    setup("004");
    select("Einzeltätigkeit", codelists.einzeltaetigkeit__straf["104"]);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Gebühren",
      "Auslagen",
      "Fahrtkosten",
      "Metadaten",
    ]);
    fireEvent.click(screen.getByRole("switch", { name: "Pflichtverteidigung" }));
    fireEvent.click(screen.getByRole("tab", { name: "Fahrtkosten" }));
    expect(screen.getByRole("heading", { name: "Eigenes Fahrzeug" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Andere Verkehrsmittel" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Verwerfen" }));
    expect(screen.queryByRole("tab", { name: "Fahrtkosten" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Gebühren" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("heading", { name: "Eigenes Fahrzeug" })).not.toBeInTheDocument();
  });
  it("offers no hearing option among outside appointment types", () => {
    setup("outside");
    fireEvent.mouseDown(
      screen.getByRole("combobox", { name: "Art des Termins außerhalb der Hauptverhandlung" }),
    );
    expect(
      screen.queryByRole("option", { name: "Hauptverhandlung", exact: true }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Richterliche Vernehmung" })).toBeInTheDocument();
  });
});

function setupInterruptions(rows = []) {
  const entry = newEntry({}, "hearing");
  entry.PAYLOAD.CORE.pflichtverteidigung = true;
  entry.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-20T09:00", ende: "2026-09-20T16:00" };
  entry.PAYLOAD.DETAILS.unterbrechungen = rows;
  const saved = vi.fn();
  render(<Harness entry={entry} saved={saved} />);
  return { entry, saved };
}

const addInterruption = (von, bis) => {
  fireEvent.click(screen.getByRole("button", { name: "Hinzufügen", exact: true }));
  fireEvent.change(screen.getAllByLabelText("Unterbrechung von").at(-1), {
    target: { value: von },
  });
  fireEvent.change(screen.getAllByLabelText("Unterbrechung bis").at(-1), {
    target: { value: bis },
  });
};

describe("hearing interruption clock inputs", () => {
  it.each([
    ["10:59", 59, 420],
    ["11:00", 60, 360],
    ["11:01", 61, 359],
  ])(
    "warns below 60 minutes and delegates the %s calculation to RVG",
    (end, duration, effective) => {
      const { saved } = setupInterruptions();
      addInterruption("10:00", end);
      expect(screen.getByLabelText("Unterbrechung von")).toHaveAttribute("type", "time");
      expect(screen.getByLabelText("Unterbrechung bis")).toHaveAttribute("type", "time");
      expect(screen.queryByLabelText("Vom Rechtsanwalt zu vertreten")).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText("Mit konkreter Dauer / Fortsetzungszeit angeordnet"),
      ).not.toBeInTheDocument();
      if (duration < 60)
        expect(screen.getByRole("alert")).toHaveTextContent(
          "59 Minuten und damit weniger als 60 Minuten",
        );
      else expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).toHaveBeenCalledOnce();
      const result = saved.mock.calls[0][0];
      expect(result.PAYLOAD.DETAILS.unterbrechungen).toEqual([
        {
          von: "2026-09-20T10:00",
          bis: `2026-09-20T${end}`,
          "vom-rechtsanwalt-zu-vertreten": false,
          "angeordnet-mit-konkreter-dauer-oder-fortsetzungszeitpunkt": true,
        },
      ]);
      expect(calculateEffectiveHearingMinutes(result)).toBe(effective);
    },
  );
  it("keeps times through clearing the date, tab changes and moving the hearing", () => {
    const { saved } = setupInterruptions();
    addInterruption("10:30", "10:45");
    fireEvent.change(screen.getByLabelText(/^Datum/), { target: { value: "" } });
    expect(screen.getByLabelText("Unterbrechung von")).toHaveValue("10:30");
    fireEvent.change(screen.getByLabelText("Unterbrechung bis"), { target: { value: "11:45" } });
    fireEvent.click(screen.getByRole("tab", { name: "Metadaten" }));
    fireEvent.click(screen.getByRole("tab", { name: "Gebühren" }));
    expect(screen.getByLabelText("Unterbrechung bis")).toHaveValue("11:45");
    fireEvent.change(screen.getByLabelText(/^Datum/), { target: { value: "2026-10-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    expect(saved.mock.calls[0][0].PAYLOAD.DETAILS.unterbrechungen[0]).toMatchObject({
      von: "2026-10-01T10:30",
      bis: "2026-10-01T11:45",
    });
  });
  it("loads existing times and preserves their calculation flags when moving the date", () => {
    const original = {
      von: "2026-09-20T10:30",
      bis: "2026-09-20T10:45",
      "vom-rechtsanwalt-zu-vertreten": true,
      "angeordnet-mit-konkreter-dauer-oder-fortsetzungszeitpunkt": false,
    };
    const { entry, saved } = setupInterruptions([original]);
    expect(screen.getByLabelText("Unterbrechung von")).toHaveValue("10:30");
    expect(screen.getByLabelText("Unterbrechung bis")).toHaveValue("10:45");
    fireEvent.change(screen.getByLabelText(/^Datum/), { target: { value: "2026-10-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved.mock.calls[0][0].PAYLOAD.DETAILS.unterbrechungen).toEqual([
      {
        ...original,
        von: "2026-10-01T10:30",
        bis: "2026-10-01T10:45",
      },
    ]);
    expect(entry.PAYLOAD.DETAILS.unterbrechungen).toEqual([original]);
  });
  it.each([
    ["", "11:00"],
    ["10:00", ""],
    ["11:00", "10:00"],
    ["10:00", "10:00"],
    ["08:00", "10:00"],
    ["15:30", "16:30"],
  ])("rejects incomplete or invalid interruption %s–%s", (von, bis) => {
    const { saved } = setupInterruptions();
    addInterruption(von, bis);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
  it("validates overlapping rows and supports removing and discarding them", () => {
    const { saved } = setupInterruptions();
    addInterruption("10:00", "11:00");
    addInterruption("10:30", "11:30");
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("dürfen sich nicht überschneiden");
    fireEvent.click(
      screen.getByRole("button", {
        name: "Unterbrechungen der Hauptverhandlung Eintrag 2 entfernen",
      }),
    );
    expect(screen.getAllByLabelText("Unterbrechung von")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).toHaveBeenCalledOnce();
    addInterruption("12:00", "12:15");
    fireEvent.click(screen.getByRole("button", { name: "Verwerfen" }));
    expect(screen.queryByLabelText("Unterbrechung von")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("explicit OWi completion facts", () => {
  it.each(["102"])(
    "requires decisions and the conditional hearing date for case %s",
    (caseType) => {
      const { entry, saved } = setup("002", caseType);
      if (caseType === "102")
        fireEvent.change(screen.getByLabelText("Maßgebliche Geldbuße (€)"), {
          target: { value: "100" },
        });
      const row = screen.getByRole("group", { name: "Erledigung durch anwaltliche Mitwirkung" });
      fireEvent.click(within(row).getByRole("switch"));
      expect(screen.getByLabelText("Erledigungsdatum")).toHaveValue("");
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).not.toHaveBeenCalled();
      select(
        "Erledigungsgrund",
        codelists[caseType === "101" ? "erledigungsgrund__straf" : "erledigungsgrund__owi"]["001"],
      );
      select("Anwaltliche Mitwirkung", "Ja");
      fireEvent.change(screen.getByLabelText("Erledigungsdatum"), {
        target: { value: "2026-09-10" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).not.toHaveBeenCalled();
      select("Hauptverhandlung bestimmt", "Ja");
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).not.toHaveBeenCalled();
      fireEvent.change(screen.getByLabelText("Datum der Hauptverhandlung"), {
        target: { value: "2026-10-10" },
      });
      select("Hauptverhandlung bestimmt", "Nein");
      expect(screen.queryByLabelText("Datum der Hauptverhandlung")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).toHaveBeenCalledOnce();
      expect(saved.mock.calls[0][0].PAYLOAD.DETAILS.erledigung).toEqual({
        grund: "001",
        "anwaltliche-mitwirkung": true,
        "erledigung-datum": "2026-09-10",
        "hauptverhandlung-bestimmt": false,
      });
      expect(entry.PAYLOAD.DETAILS).not.toHaveProperty("erledigung");
    },
  );
});

describe("open procedure periods", () => {
  it.each(["101", "102"])(
    "saves an empty procedure end for case %s without inventing a date",
    (caseType) => {
      const { entry, saved } = setup("002", caseType);
      const original = structuredClone(entry);
      fireEvent.change(screen.getByLabelText("Leistungsbeginn"), {
        target: { value: "02.09.2026" },
      });
      fireEvent.change(screen.getByLabelText("Leistungsende"), { target: { value: "" } });
      if (caseType === "102")
        fireEvent.change(screen.getByLabelText("Maßgebliche Geldbuße (€)"), {
          target: { value: "100" },
        });
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(saved).toHaveBeenCalledOnce();
      expect(saved.mock.calls[0][0].PAYLOAD.CORE.leistungszeit).toEqual({
        beginn: "2026-09-02T00:00",
      });
      expect(entry).toEqual(original);
      cleanup();
      const reopened = vi.fn();
      render(<Harness entry={saved.mock.calls[0][0]} saved={reopened} />);
      expect(screen.getByLabelText("Leistungsende")).toHaveValue("");
      fireEvent.change(screen.getByLabelText("Leistungsende"), { target: { value: "10.09.2026" } });
      fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
      expect(reopened).toHaveBeenCalledOnce();
      expect(reopened.mock.calls[0][0].PAYLOAD.CORE.leistungszeit.ende).toBe("2026-09-10T23:59");
    },
  );
  it.each(["outside", "004"])("still rejects an empty end for %s", (kind) => {
    const { saved } = setup(kind);
    fireEvent.change(screen.getByLabelText(kind === "outside" ? "Terminende" : "Leistungsende"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
