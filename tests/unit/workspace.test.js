// @vitest-environment node
import { upgradeImportedEntries } from "../../src/shared/importEntries.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { workspaceDocument, updateMandate, mandateMeta } from "../../src/shared/workspace.js";
import {
  bundledCatalogs,
  defaultSettings,
  validateSettings,
  catalogRegistry,
  resolveCatalog,
} from "../../src/shared/settings.js";
import { assertEntries, bill, newEntry } from "../../src/renderer/features/billing/model/rvg.js";
import { filterBillingEntries } from "../../src/renderer/features/billing/model/selection.js";
import { readJson, writeJson } from "../../src/electron/main/storage/files.js";
const temporary = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const dir of temporary.splice(0)) await fs.rm(dir, { recursive: true, force: true });
});
const makeWorkspace = () => ({
  id: "test-file",
  title: "Test",
  caseType: "101",
  tax: null,
  meta: { mandant: { name: "Testmandant" }, "reg-nr": "T/26", "auftrag-am": "2026-09-01" },
  entries: [
    newEntry({
      mandant: { name: "Testmandant" },
      "reg-nr": "T/26",
      "auftrag-am": "2026-09-01",
      stelle: { art: "gericht", bezeichnung: "Amtsgericht" },
      aktenzeichen: "Az 1",
    }),
  ],
  excludedIds: [],
});
describe("workspace file and package boundaries", () => {
  it("does not silently substitute older catalogs when the required one is retired or deleted", () => {
    const id = bundledCatalogs[0].META["katalog-id"];
    expect(() =>
      resolveCatalog({ ...defaultSettings, retiredCatalogIds: [id] }, "2026-09-01"),
    ).toThrow("ausgesondert");
    expect(() =>
      resolveCatalog(
        {
          ...defaultSettings,
          removedCatalogs: [{ "katalog-id": "test-2026", "gueltig-ab": "2026-01-01" }],
        },
        "2026-09-01",
      ),
    ).toThrow("gelöscht");
  });
  it("round-trips metadata, selection and original package records through an actual file", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "rvg-test-"));
    temporary.push(dir);
    const file = path.join(dir, "Mandat.rvg.json"),
      workspace = makeWorkspace();
    workspace.excludedIds = [workspace.entries[0].META.id];
    await writeJson(file, workspaceDocument(workspace));
    expect(workspaceDocument(await readJson(file))).toEqual(workspaceDocument(workspace));
    workspace.meta.mandant.name = "Korrektur";
    await writeJson(file, workspaceDocument(workspace));
    expect((await readJson(file)).meta.mandant.name).toBe("Korrektur");
    expect(await fs.readdir(dir)).toEqual(["Mandat.rvg.json"]);
  });
  it("preserves the previous file when writing the temporary file fails", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "rvg-test-"));
    temporary.push(dir);
    const file = path.join(dir, "data.json");
    await writeJson(file, { original: true });
    vi.spyOn(fs, "writeFile").mockRejectedValueOnce(new Error("disk full"));
    await expect(writeJson(file, { original: false })).rejects.toThrow("disk full");
    expect(await readJson(file)).toEqual({ original: true });
  });
  it("propagates mandate corrections without overwriting complex metadata or source objects", () => {
    const workspace = makeWorkspace(),
      before = structuredClone(workspace);
    const changed = updateMandate(workspace, {
      ...workspace.meta,
      mandant: { name: "Neu", anschrift: { ort: "Bonn" } },
      "auftrag-am": "2021-05-01",
    });
    expect(changed.entries[0].meta).toMatchObject({
      aktenzeichen: "Az 1",
      stelle: { bezeichnung: "Amtsgericht" },
      mandant: { name: "Neu", anschrift: { ort: "Bonn" } },
    });
    expect(workspace).toEqual(before);
    expect(mandateMeta(changed.entries[0].meta)).not.toHaveProperty("stelle");
    expect(
      catalogRegistry(defaultSettings).resolve(changed.meta["auftrag-am"]).META["gueltig-ab"],
    ).toBe("2021-01-01");
  });
  it("rejects duplicate base fees both in edits and imported files", () => {
    const workspace = makeWorkspace();
    workspace.entries = [newEntry(workspace.meta, "001"), newEntry(workspace.meta, "001")];
    expect(() => assertEntries(workspace.entries)).toThrow("nur eine Grundgebühr");
    expect(() => workspaceDocument(workspace)).toThrow("nur eine Grundgebühr");
  });
  it("rejects corrupt envelopes, unknown selection IDs and unsupported catalog data", () => {
    expect(() => workspaceDocument({ ...makeWorkspace(), excludedIds: ["unknown"] })).toThrow(
      "Berechnungsumfang",
    );
    const bad = structuredClone(bundledCatalogs[0]);
    bad.PAYLOAD.gebuehren[0].id = "invalid";
    expect(() => validateSettings({ ...defaultSettings, catalogs: [bad] })).toThrow();
    expect(() =>
      validateSettings({ ...defaultSettings, fontFamily: "Arial; color:red" }),
    ).toThrow();
  });
  it("supports empty and partial billing selection without mutating inputs", () => {
    const workspace = makeWorkspace(),
      second = newEntry(workspace.meta, "hearing");
    workspace.entries.push(second);
    const before = structuredClone(workspace.entries);
    expect(bill(workspace.entries, [], "2025-06-01").eintraege).toEqual([]);
    const result = bill(workspace.entries, [second.META.id], "2025-06-01");
    expect(result.eintraege.map((entry) => entry["source-id"])).toEqual([second.META.id]);
    expect(workspace.entries).toEqual(before);
  });
  it("filters overlapping periods inclusively without changing selection", () => {
    const entry = newEntry({}, "002");
    entry.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-01T08:00", ende: "2026-09-10T10:00" };
    expect(filterBillingEntries([entry], { from: "2026-09-10", to: "2026-09-10" })).toEqual([
      entry,
    ]);
    expect(filterBillingEntries([entry], { from: "2026-09-11" })).toEqual([]);
    expect(filterBillingEntries([entry], { kind: "hearing" })).toEqual([]);
  });
});

describe("explicit current document structure", () => {
  it.each(["tax", "excludedIds", "caseType"])("rejects missing workspace field %s", (field) => {
    const workspace = makeWorkspace();
    delete workspace[field];
    expect(() => workspaceDocument(workspace)).toThrow();
  });
  it("rejects unstructured mandate names and incomplete settings", () => {
    const workspace = makeWorkspace();
    workspace.meta.mandant = "Testmandant";
    expect(() => workspaceDocument(workspace)).toThrow("Abrechnungsmetadaten");
    const settings = structuredClone(defaultSettings);
    delete settings.removedCatalogs;
    expect(() => validateSettings(settings)).toThrow();
  });
});

it("round-trips an open procedure without saving a graph end", async () => {
  const workspace = makeWorkspace();
  const procedure = newEntry(workspace.meta, "002");
  procedure.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-01T09:00" };
  workspace.entries = [procedure];
  const before = structuredClone(workspace.entries);
  bill(workspace.entries, null, "2025-06-01");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lopsta-open-period-"));
  temporary.push(dir);
  const file = path.join(dir, "open.json");
  await writeJson(file, workspaceDocument(workspace));
  const reopened = await readJson(file);
  expect(assertEntries(reopened.entries)).toEqual(before);
  expect(reopened.entries[0].PAYLOAD.CORE.leistungszeit).not.toHaveProperty("ende");
  expect(workspace.entries).toEqual(before);
});

it("converts both travel legs and shared receipts on import without mutating the old record", () => {
  const entry = newEntry({}, "003");
  entry.META["schema-version"] = "0-1-3";
  const details = entry.PAYLOAD.DETAILS;
  details.fahrtkosten = {
    hinfahrt: { kfz: [{ km: 10 }], "andere-verkehrsmittel": [] },
    rueckfahrt: { kfz: [{ km: 15 }], "andere-verkehrsmittel": [{ bezeichnung: "Bus", betrag: 4 }] },
    "sonstige-auslagen-geschaeftsreise": [
      { bezeichnung: "Parkkosten", betrag: 2, beleg: "P" },
      { bezeichnung: "Hotel", betrag: 60 },
    ],
  };
  const before = structuredClone(entry);
  const entries = assertEntries(upgradeImportedEntries([entry]));
  expect(entries[0].PAYLOAD.DETAILS.fahrtkosten).toEqual({
    kfz: [{ km: 10 }, { km: 15 }],
    "andere-verkehrsmittel": [{ bezeichnung: "Bus", betrag: 4 }],
    parkkosten: [{ bezeichnung: "Parkkosten", betrag: 2, beleg: "P" }],
    "sonstige-auslagen-geschaeftsreise": [{ bezeichnung: "Hotel", betrag: 60 }],
  });
  expect(upgradeImportedEntries(entries)).toEqual(entries);
  expect(entry).toEqual(before);
  details.fahrtkosten.rueckfahrt.extra = 10;
  expect(() => upgradeImportedEntries([entry])).toThrow("Ungültige Fahrtkosten");
});

it("separates legacy 4141 facts for review and retains OWi facts during import", () => {
  for (const caseType of ["101", "102"]) {
    const entry = newEntry({}, "002", caseType);
    entry.META["schema-version"] = "0-1-5";
    const facts = {
      grund: "001",
      "anwaltliche-mitwirkung": false,
      "hauptverhandlung-bestimmt": false,
      "erledigung-datum": "2026-10-03",
    };
    entry.PAYLOAD.DETAILS.erledigung = facts;
    const reviews = [];
    const [converted] = upgradeImportedEntries([entry], reviews);
    expect(converted.META["schema-version"]).toBe("0-1-6");
    expect(reviews).toEqual(caseType === "101" ? [{ id: entry.META.id, facts }] : []);
    expect(converted.PAYLOAD.DETAILS.erledigung).toEqual(caseType === "101" ? undefined : facts);
    expect(entry.PAYLOAD.DETAILS.erledigung).toBe(facts);
  }
});
