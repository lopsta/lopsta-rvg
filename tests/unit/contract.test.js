// @vitest-environment node
import { describe, expect, it } from "vitest";
import { calculateDiscretionScore, calculateBilling, buildGraph } from "@lopsta/rvg";
import {
  assertEntries,
  bill,
  catalogs,
  newEntry,
} from "../../src/renderer/features/billing/model/rvg.js";
import { filterBillingEntries } from "../../src/renderer/features/billing/model/selection.js";
import { workspaceDocument } from "../../src/shared/workspace.js";

describe("RVG 0.1.6 contract boundaries", () => {
  it("inherits a base fee period and retains context when its procedure is excluded from billing", () => {
    const procedure = newEntry({}, "002");
    procedure.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-01T09:00", ende: "2026-09-02T10:00" };
    const base = newEntry({}, "001");
    delete base.PAYLOAD.CORE.leistungszeit;
    base.PAYLOAD.CORE["context-ref"] = procedure.META.id;
    const entries = [base, procedure];
    const before = structuredClone(entries);
    assertEntries(entries);
    const result = bill(entries, [base.META.id], "2025-06-01");
    expect(result.status).toBe("berechnet");
    expect(result.eintraege).toHaveLength(1);
    expect(result.eintraege[0].leistungszeit).toEqual(procedure.PAYLOAD.CORE.leistungszeit);
    expect(result.eintraege[0].leistungszeitQuelle).toBe(procedure.META.id);
    expect(filterBillingEntries(entries, { from: "2026-09-02", to: "2026-09-02" })).toHaveLength(2);
    expect(entries).toEqual(before);
    expect(() => assertEntries([base])).toThrow("Grundgebühr");
    procedure.META["type-of-case"] = "102";
    expect(() => assertEntries(entries)).toThrow("Grundgebühr");
  });

  it("delegates weighted discretion and rejects missing or mixed criteria", () => {
    const entry = newEntry({}, "001");
    const procedure = newEntry({}, "002");
    entry.PAYLOAD.CORE["context-ref"] = procedure.META.id;
    const scores = {
      modus: "gewichtet",
      "score-umfang": 80,
      "score-schwierigkeit": 60,
      "score-bedeutung": 40,
      "score-einkommen": 20,
      "score-haftungsrisiko": 10,
    };
    entry.PAYLOAD.CORE.wahlanwalt.ermessen = scores;
    expect(calculateDiscretionScore(scores)).toEqual({ modus: "gewichtet", score: 57 });
    expect(
      bill(assertEntries([entry, procedure]), [entry.META.id], "2025-06-01").eintraege[0]
        .gebuehren[0].betrag,
    ).toBe(266.88);
    delete scores["score-umfang"];
    expect(() => assertEntries([entry])).toThrow("Ungültiger Logeintrag");
  });

  it("calculates files, real media and a paper minimum through the package", () => {
    const entry = newEntry({}, "002");
    entry.PAYLOAD.DETAILS.auslagen = {
      dokumentenpauschale: {
        "elektronische-ueberlassungen": [
          { "arbeitsgang-id": "files-1", medium: "dateien", "dateien-anzahl": 4 },
          {
            "arbeitsgang-id": "usb-1",
            medium: "datentraeger",
            datentraeger: { art: "USB-Stick", anzahl: 2, "dateien-je-datentraeger": 3 },
          },
          {
            "arbeitsgang-id": "scan-1",
            medium: "dateien",
            "dateien-anzahl": 1,
            "papier-zu-elektronisch": {
              "schwarzweiss-seiten": 20,
              "farb-seiten": 0,
              "einverstaendnis-auftraggeber": true,
            },
          },
        ],
      },
    };
    const result = bill(assertEntries([entry]), null, "2025-06-01");
    const rows = result.eintraege[0].auslagen.filter((row) => row.dokumente);
    // 2 media × 3 files × 1.50 stay below the cap per medium.
    expect(rows.map((row) => row.betrag)).toEqual([5, 9, 10]);
    expect(rows[1].dokumente.datentraeger.anzahl).toBe(2);
    entry.PAYLOAD.DETAILS.auslagen.dokumentenpauschale[
      "elektronische-ueberlassungen"
    ][1].datentraeger.anzahl = 0;
    expect(() => assertEntries([entry])).toThrow("Bitte Eingaben prüfen");
  });

  it("round-trips tax configuration, honors exemption and rejects unsupported source versions", () => {
    const entry = newEntry({}, "002");
    const tax = { modus: "steuerfrei", grund: "Testgrund" };
    const workspace = {
      id: "test",
      title: "Test",
      caseType: "101",
      meta: {},
      entries: [entry],
      excludedIds: [],
      tax,
    };
    const restored = workspaceDocument(JSON.parse(JSON.stringify(workspaceDocument(workspace))));
    expect(restored.tax).toEqual(tax);
    const result = bill(restored.entries, null, "2025-06-01", restored.tax);
    expect(result.summen.umsatzsteuer).toBe(0);
    expect(result.summen.brutto).toBe(result.summen.netto);
    const taxable = bill([entry], null, "2025-06-01", { modus: "steuerpflichtig", satz: 7 });
    expect(taxable).toEqual(
      calculateBilling(buildGraph([entry]).getAll(), catalogs["2025-06-01"], {
        umsatzsteuer: { modus: "steuerpflichtig", satz: 7 },
      }),
    );
    expect(() => bill([entry], null, "2025-06-01", null)).toThrow();
    expect(() =>
      workspaceDocument({ ...workspace, tax: { modus: "steuerfrei", grund: "" } }),
    ).toThrow("Steuerbefreiung");
    entry.META["schema-version"] = "0-0-6";
    expect(() => assertEntries([entry])).toThrow("Ungültiger Logeintrag");
  });
});
