import { describe, expect, it } from "vitest";
import { assertEntries, bill, newEntry } from "../../src/renderer/features/billing/model/rvg.js";
import {
  changeStage,
  formProfile,
  validateForm,
} from "../../src/renderer/features/billing/model/formRules.js";

const fee = (entry) => {
  const entries = [entry];
  if (entry.META["type-of-data"] === "001") {
    const procedure = newEntry({}, "002", entry.META["type-of-case"]);
    entry.PAYLOAD.CORE["context-ref"] = procedure.META.id;
    entries.push(procedure);
  }
  return bill(assertEntries(entries), [entry.META.id], "2025-06-01").eintraege[0];
};
describe("type-specific RVG forms and real package calculations", () => {
  it.each(["101", "102"])("separates cost domains for case %s", (caseType) => {
    const tabs = (kind) => formProfile(newEntry({}, kind, caseType)).tabs.map(([key]) => key);
    expect(tabs("001")).toEqual(["fees"]);
    expect(tabs("002")).toEqual(["fees", "expenses", "metadata"]);
    expect(tabs("004")).toEqual(["fees", "expenses", "metadata"]);
    expect(tabs("hearing")).toEqual(["fees", "travel", "absence", "metadata"]);
    expect(tabs("outside")).toEqual(["fees", "travel", "absence", "metadata"]);
  });
  it.each([
    [false, false, "4100", 240],
    [true, false, "4101", 294],
    [false, true, "4100", 192],
    [true, true, "4101", 235],
  ])(
    "calculates base fee with custody=%s and appointed=%s without stage/forum",
    (haft, appointed, vv, expected) => {
      const entry = newEntry({}, "001");
      entry.PAYLOAD.CORE.haft = haft;
      entry.PAYLOAD.CORE.pflichtverteidigung = appointed;
      expect(entry.PAYLOAD.CORE).not.toHaveProperty("type-of-stage");
      expect(entry.PAYLOAD.CORE).not.toHaveProperty("forum");
      const result = fee(entry).gebuehren[0];
      expect(result.vvFundstelle).toContain(vv);
      expect(result.betrag).toBe(expected);
    },
  );
  it.each([
    ["001", "4104"],
    ["003", "4124"],
    ["004", "4130"],
  ])("does not require forum in stage %s", (stage, vv) => {
    const entry = changeStage(newEntry({}, "002"), stage);
    expect(entry.PAYLOAD.CORE).not.toHaveProperty("forum");
    expect(formProfile(entry).hasForum).toBe(false);
    expect(() => validateForm(entry, [entry])).not.toThrow();
    expect(fee(entry).gebuehren[0].vvFundstelle).toContain(vv);
  });
  it("keeps court groups for first instance and derived reopening fees", () => {
    const entry = changeStage(newEntry({}, "002"), "005");
    entry.PAYLOAD.CORE.forum = "004";
    expect(formProfile(entry).hasForum).toBe(true);
    expect(fee(entry).gebuehren[0].vvFundstelle).toContain("4136");
  });
  it("separates hearing and outside appointment codes and valid stages", () => {
    const hearing = newEntry({}, "hearing");
    const outside = newEntry({}, "outside");
    expect(hearing.PAYLOAD.DETAILS["type-of-appointment"]).toBe("001");
    expect(formProfile(hearing).stageOptions).not.toHaveProperty("001");
    expect(formProfile(outside).appointmentOptions).not.toHaveProperty("001");
    expect(formProfile(outside).hasForum).toBe(false);
    expect(fee(outside).gebuehren[0].vvFundstelle).toContain("4102");
    expect(() => validateForm(changeStage(hearing, "001"), [])).toThrow("Verfahrensstufe");
  });
  it("restricts OWi appointment combinations and resets obsolete fine basis", () => {
    let entry = newEntry({}, "outside", "102");
    entry.PAYLOAD.DETAILS["type-of-appointment"] = "003";
    entry.PAYLOAD.DETAILS.geldbusse = { bemessungsbetrag: 120, grundlage: "002" };
    entry = changeStage(entry, "002");
    expect(entry.PAYLOAD.DETAILS["type-of-appointment"]).toBe("002");
    expect(entry.PAYLOAD.DETAILS.geldbusse.grundlage).toBe("001");
    expect(fee(entry).gebuehren[0].vvFundstelle).toContain("5110");
    entry = changeStage(entry, "003");
    expect(() => validateForm(entry, [])).toThrow("Verfahrensstufe");
  });
  it("requires OWi fine only where it determines the fee band", () => {
    const entry = newEntry({}, "002", "102");
    expect(() => validateForm(entry, [])).toThrow("Geldbuße");
    const appeal = changeStage(entry, "003");
    expect(() => validateForm(appeal, [])).not.toThrow();
    expect(fee(appeal).gebuehren[0].vvFundstelle).toContain("5113");
  });
  it("uses explicit independent discretion and rejects mixed score modes", () => {
    const entry = newEntry({}, "001");
    entry.PAYLOAD.CORE.wahlanwalt.ermessen = {
      modus: "unabhaengig",
      "score-total": 0,
    };
    expect(fee(entry).gebuehren[0].betrag).toBe(48);
    entry.PAYLOAD.CORE.wahlanwalt.ermessen["score-total"] = 100;
    expect(fee(entry).gebuehren[0].betrag).toBe(432);
    entry.PAYLOAD.CORE.wahlanwalt.ermessen["score-umfang"] = 100;
    expect(() => fee(entry)).toThrow("Ungültiger Logeintrag");
  });
  it("groups travel by cost type and replaces the total with an explicit share", () => {
    const entry = newEntry({}, "hearing");
    entry.PAYLOAD.DETAILS.fahrtkosten = {
      kfz: [{ km: 100 }],
      "andere-verkehrsmittel": [{ bezeichnung: "Bahn", betrag: 20 }],
      parkkosten: [{ bezeichnung: "Parkkosten", betrag: 12 }],
      "sonstige-auslagen-geschaeftsreise": [],
    };
    const result = fee(entry);
    const rows = result.fahrtkosten;
    expect(rows).toHaveLength(3);
    expect(rows.find((row) => row.vvFundstelle.includes("7006")).betrag).toBe(12);
    expect(result.fahrtkostenSummen).toEqual({
      kfz: 42,
      "andere-verkehrsmittel": 20,
      parkkosten: 12,
      "sonstige-auslagen-geschaeftsreise": 0,
      anteilig: 0,
      gesamt: 74,
    });
    entry.PAYLOAD.DETAILS.fahrtkosten.anteilig = { betrag: 17.5 };
    expect(fee(entry).fahrtkostenSummen.gesamt).toBe(17.5);
  });
  it("bills partial absence instead of the time-based allowance", () => {
    const entry = newEntry({}, "hearing");
    entry.PAYLOAD.DETAILS.abwesenheit = {
      von: "2026-09-21T08:00",
      bis: "2026-09-21T18:00",
      anteilig: { betrag: 23 },
    };
    expect(fee(entry).tagegeld).toHaveLength(1);
    expect(fee(entry).tagegeld[0].betrag).toBe(23);
    entry.PAYLOAD.DETAILS.abwesenheit.bis = "2026-09-20T08:00";
    expect(() => assertEntries([entry])).toThrow("Abwesenheitszeitraum");
  });
  it("requires a matching enforcement procedure and uses its fee family", () => {
    const procedure = changeStage(newEntry({}, "002"), "006");
    const appointment = changeStage(newEntry({}, "outside"), "006");
    expect(() => validateForm(appointment, [procedure])).toThrow("zuordnen");
    appointment.PAYLOAD.CORE["context-ref"] = procedure.META.id;
    expect(() => validateForm(appointment, [procedure])).not.toThrow();
    const result = bill(assertEntries([procedure, appointment]), null, "2025-06-01");
    expect(
      result.eintraege.find((row) => row["source-id"] === appointment.META.id).gebuehren[0]
        .vvFundstelle,
    ).toContain("4206");
  });
  it("validates interruption dates and calculates a length surcharge", () => {
    const entry = newEntry({}, "hearing");
    entry.PAYLOAD.CORE.pflichtverteidigung = true;
    entry.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-21T08:00", ende: "2026-09-21T14:30" };
    expect(fee(entry).gebuehren.some((row) => row.vvFundstelle.includes("4110"))).toBe(true);
    entry.PAYLOAD.DETAILS.unterbrechungen = [{ von: "2026-09-21T07:00", bis: "2026-09-21T08:30" }];
    expect(() => assertEntries([entry])).toThrow("Unterbrechungen");
  });
  it("rejects unsupported expense domains even when imported", () => {
    const entry = newEntry({}, "outside");
    entry.PAYLOAD.DETAILS.auslagen = {};
    expect(() => assertEntries([entry])).toThrow("Bitte Eingaben prüfen");
  });
});
