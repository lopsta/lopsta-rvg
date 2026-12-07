import { describe, expect, it } from "vitest";
import { buildGraph, calculateBilling, exportBilling } from "@lopsta/rvg";
import samples from "../../src/renderer/features/billing/model/samples.json";
import {
  assertEntries,
  bill,
  billingExport,
  buildView,
  catalogs,
  newEntry,
} from "../../src/renderer/features/billing/model/rvg.js";

describe("public RVG package integration", () => {
  it("accepts the demo records and rejects calculated results as editable input", () => {
    expect(assertEntries(structuredClone(samples))).toHaveLength(5);
    expect(() => assertEntries([bill(samples, null, "2025-06-01")])).toThrow(
      "Ungültiger Logeintrag",
    );
  });
  it.each(["101", "102"])("creates schema-conformant records for case %s", (caseType) => {
    const procedure = newEntry({}, "002", caseType);
    const base = newEntry({}, "001", caseType);
    base.PAYLOAD.CORE["context-ref"] = procedure.META.id;
    expect(assertEntries([base, procedure])).toHaveLength(2);
    for (const kind of ["003", "004"])
      expect(assertEntries([newEntry({}, kind, caseType)])).toHaveLength(1);
  });
  it("delegates subset calculations to the package without mutating source entries", () => {
    const original = JSON.stringify(samples);
    const ids = samples.filter((e) => e.META["type-of-data"] === "003").map((e) => e.META.id);
    const expected = calculateBilling(
      buildGraph(samples)
        .getAll()
        .filter((n) => ids.includes(n.id)),
      catalogs["2025-06-01"],
      { umsatzsteuer: { modus: "steuerpflichtig", satz: 19 } },
    );
    expect(bill(samples, ids, "2025-06-01")).toEqual(expected);
    expect(JSON.stringify(samples)).toBe(original);
    expect(expected.summen).toHaveProperty("brutto");
  });
  it("filters a package graph while preserving its order", () => {
    const { nodes } = buildView(samples, { stage: "002", type: "003" });
    expect(nodes).toHaveLength(2);
    expect(nodes.map((n) => n.id)).toEqual(
      buildGraph(samples)
        .filter({
          operator: "AND",
          expressions: [
            { field: "stage", operator: "EQUALS", value: "002" },
            { field: "typeOfData", operator: "EQUALS", value: "003" },
          ],
        })
        .map((n) => n.id),
    );
  });
  it("pins a later base fee above the chronological graph without changing source or package order", () => {
    const entries = structuredClone(samples);
    const base = entries.find((entry) => entry.META["type-of-data"] === "001");
    base.PAYLOAD.CORE.leistungszeit = {
      beginn: "2026-09-28T10:00",
      ende: "2026-09-28T11:00",
    };
    const original = structuredClone(entries);
    const { graph, nodes } = buildView(entries);
    const packageNodes = [...graph.getAll(), ...graph.getUnsorted()];
    expect(packageNodes[0].id).not.toBe(base.META.id);
    expect(nodes[0].id).toBe(base.META.id);
    expect(nodes.slice(1).map((node) => node.id)).toEqual(
      packageNodes.filter((node) => node.id !== base.META.id).map((node) => node.id),
    );
    expect(entries).toEqual(original);
    expect(buildView(entries, { type: "003" }).nodes.some((node) => node.id === base.META.id)).toBe(
      false,
    );
    expect(buildView(entries, { query: "Grundgebühr" }).nodes.map((node) => node.id)).toEqual([
      base.META.id,
    ]);
  });
  it("keeps exports identical to the package and round-trips raw log records", () => {
    const result = bill(samples, null, "2025-06-01");
    for (const format of ["json", "xml", "html"])
      expect(billingExport(result, format)).toEqual(exportBilling(result, { format }));
    expect(assertEntries(JSON.parse(JSON.stringify(samples)))).toEqual(samples);
  });
  it("rejects duplicate identities, negative costs and impossible dates", () => {
    expect(() => assertEntries([samples[0], samples[0]])).toThrow();
    const negative = structuredClone(samples[2]);
    negative.PAYLOAD.DETAILS.auslagen["post-telekommunikation"][0].betrag = -1;
    expect(() => assertEntries([negative])).toThrow();
    const invalid = structuredClone(samples[0]);
    invalid.PAYLOAD.CORE.leistungszeit.beginn = "2026-02-31T10:00";
    expect(() => assertEntries([invalid])).toThrow();
  });
});

it.each(["001", "003", "004"])("keeps an explicit end mandatory for fee type %s", (kind) => {
  const value = newEntry({ mandant: { name: "Test" } }, kind);
  value.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-21T08:00" };
  expect(() => assertEntries([value])).toThrow();
});
