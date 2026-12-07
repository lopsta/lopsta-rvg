import { describe, expect, it } from "vitest";
import {
  assertEntries,
  bill,
  billingExport,
  newEntry,
} from "../../src/renderer/features/billing/model/rvg.js";
import { formProfile } from "../../src/renderer/features/billing/model/formRules.js";

function assistance() {
  const entry = newEntry({}, "004");
  entry.PAYLOAD.DETAILS["type-of-single-activity"] = "104";
  return entry;
}

describe("travel expenses for single-activity assistance", () => {
  it("bills travel alongside general expenses without adding an appointment", () => {
    const entry = assistance();
    const baseline = bill([entry], null, "2025-06-01").eintraege[0];
    entry.PAYLOAD.DETAILS.auslagen = { "post-telekommunikation": [{ art: "post", betrag: 5 }] };
    entry.PAYLOAD.DETAILS.fahrtkosten = {
      kfz: [{ km: 100 }],
      "andere-verkehrsmittel": [{ bezeichnung: "Bahn", betrag: 20 }],
      parkkosten: [{ bezeichnung: "Parkkosten", betrag: 12 }],
      "sonstige-auslagen-geschaeftsreise": [],
    };
    const before = structuredClone(entry);
    const restored = assertEntries(JSON.parse(JSON.stringify([entry])));
    const result = bill(restored, null, "2025-06-01");
    expect(result.eintraege).toHaveLength(1);
    const row = result.eintraege[0];
    expect(row["type-of-data"]).toBe("004");
    expect(row.gebuehren).toEqual(baseline.gebuehren);
    expect(row.fahrtkostenSummen).toEqual({
      kfz: 42,
      "andere-verkehrsmittel": 20,
      parkkosten: 12,
      "sonstige-auslagen-geschaeftsreise": 0,
      anteilig: 0,
      gesamt: 74,
    });
    expect(row.auslagen).toHaveLength(1);
    expect(result.summen.netto).toBe(baseline.zwischensummen.netto + 79);
    expect(result.summen.umsatzsteuer).toBe(Math.round(result.summen.netto * 19) / 100);
    expect(JSON.parse(billingExport(result, "json")).eintraege[0].fahrtkosten).toEqual(
      row.fahrtkosten,
    );
    expect(billingExport(result, "xml")).toContain("7003");
    expect(billingExport(result, "html")).toContain("Parkkosten");
    expect(entry).toEqual(before);
  });

  it("validates travel amounts and retains access after changing the activity", () => {
    const entry = assistance();
    expect(formProfile(entry).hasTravelExpenses).toBe(true);
    entry.PAYLOAD.DETAILS.fahrtkosten = {
      kfz: [{ km: -1 }],
      "andere-verkehrsmittel": [],
      parkkosten: [],
      "sonstige-auslagen-geschaeftsreise": [],
    };
    expect(() => assertEntries([entry])).toThrow("Bitte Eingaben prüfen");
    entry.PAYLOAD.DETAILS.fahrtkosten.kfz[0].km = 10;
    entry.PAYLOAD.DETAILS["type-of-single-activity"] = "105";
    expect(formProfile(entry).hasTravelExpenses).toBe(true);
    expect(assertEntries([entry])).toEqual([entry]);
    expect(formProfile(newEntry({}, "004")).hasTravelExpenses).toBe(false);
    expect(formProfile(newEntry({}, "004", "102")).hasTravelExpenses).toBe(false);
  });
});
