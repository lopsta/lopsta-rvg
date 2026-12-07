// @vitest-environment node
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ root: "", save: vi.fn(), open: vi.fn(), quit: vi.fn() }));
vi.mock("electron", () => ({
  app: { getPath: () => mocks.root, quit: mocks.quit },
  BrowserWindow: { fromWebContents: () => ({}) },
  dialog: { showSaveDialog: mocks.save, showOpenDialog: mocks.open },
}));
vi.mock("node:child_process", () => ({
  execFile: (_exe, _args, _options, callback) => callback(null, { stdout: '["Arial","Segoe UI"]' }),
}));
import {
  saveWorkspace,
  openWorkspace,
  importCatalog,
  loadSettings,
  saveSettings,
} from "../../src/electron/main/storage/desktop.js";
import { assertIpcPermission } from "../../src/electron/main/ipc/ipc.policy.js";
import {
  validateIncomingIpcMessage,
  initIpcValidation,
} from "../../src/electron/main/ipc/ipc.validation.js";
import { dispatchIpcMessage } from "../../src/electron/main/ipc/ipc.router.js";
import { createIpcMessage } from "../../src/shared/ipc/message/createIpcMessage.js";
import samples from "../../src/renderer/features/billing/model/samples.json";
import { workspaceDocument } from "../../src/shared/workspace.js";
import { bundledCatalogs, defaultSettings } from "../../src/shared/settings.js";
const event = { sender: {} };
const workspace = () =>
  workspaceDocument({
    id: crypto.randomUUID(),
    title: "Test",
    caseType: "101",
    tax: null,
    meta: { mandant: { name: "Test" }, "reg-nr": "1/26", "auftrag-am": "2026-09-01" },
    entries: [],
    excludedIds: [],
  });
beforeEach(async () => {
  mocks.root = await fs.mkdtemp(path.join(os.tmpdir(), "rvg-desktop-test-"));
  vi.clearAllMocks();
});
afterEach(async () => {
  await fs.rm(mocks.root, { recursive: true, force: true });
});
describe("desktop file services and IPC", () => {
  it("cancels save without writing a file or creating a recent entry", async () => {
    mocks.save.mockResolvedValue({ canceled: true });
    expect(await saveWorkspace({ workspace: workspace() }, event)).toEqual({ canceled: true });
    expect(await fs.readdir(mocks.root)).toEqual([]);
  });
  it("uses a native save choice, remembers it for later saves, and reopens the file", async () => {
    const file = path.join(mocks.root, "Abrechnung.rvg.json"),
      data = workspace();
    mocks.save.mockResolvedValue({ canceled: false, filePath: file });
    const first = await saveWorkspace({ workspace: data }, event);
    expect(first.path).toBe(file);
    expect(first.recents[0]).toMatchObject({ path: file, title: "Test", register: "1/26" });
    data.title = "Bearbeitet";
    await saveWorkspace({ workspace: data }, event);
    expect(mocks.save).toHaveBeenCalledTimes(1);
    expect((await openWorkspace({ recentPath: file }, event)).workspace.title).toBe("Bearbeitet");
    const settings = await loadSettings();
    expect(settings.recents).toHaveLength(1);
    expect(settings.fonts).toContain("Arial");
  });
  it("opens old 4141 data for review as a copy without authorizing a write to the original", async () => {
    const file = path.join(mocks.root, "alt.rvg.json");
    const data = workspace();
    const entry = structuredClone(samples.find((item) => item.META["type-of-data"] === "002"));
    entry.META["schema-version"] = "0-1-5";
    const facts = {
      grund: "001",
      "anwaltliche-mitwirkung": false,
      "hauptverhandlung-bestimmt": false,
      "erledigung-datum": "2026-09-10",
    };
    entry.PAYLOAD.DETAILS.erledigung = facts;
    data.entries = [entry];
    const original = JSON.stringify(data);
    await fs.writeFile(file, original);
    mocks.open.mockResolvedValue({ canceled: false, filePaths: [file] });
    const response = await openWorkspace({}, event);
    expect(response.reviews).toEqual([{ id: entry.META.id, facts }]);
    expect(response.workspace.id).not.toBe(data.id);
    expect(response.workspace.entries[0].PAYLOAD.DETAILS.erledigung).toBeUndefined();
    mocks.save.mockResolvedValue({ canceled: true });
    expect(await saveWorkspace({ workspace: response.workspace }, event)).toEqual({
      canceled: true,
    });
    expect(await fs.readFile(file, "utf8")).toBe(original);
  });
  it("rejects paths not selected in the native dialog or recorded as recent", async () => {
    await expect(
      openWorkspace({ recentPath: path.join(mocks.root, "arbitrary.json") }, event),
    ).rejects.toThrow("nicht in der Liste");
  });
  it("rejects future file formats before admitting a document", async () => {
    const file = path.join(mocks.root, "future.json");
    await fs.writeFile(file, JSON.stringify({ ...workspace(), version: 99 }));
    mocks.open.mockResolvedValue({ canceled: false, filePaths: [file] });
    await expect(openWorkspace({}, event)).rejects.toThrow("Version 1");
  });
  it("imports valid catalogs into app settings and rejects malformed imports without changing settings", async () => {
    const catalog = structuredClone(bundledCatalogs[0]);
    catalog.META["katalog-id"] = "test-2027";
    catalog.META["gueltig-ab"] = "2027-01-01";
    const file = path.join(mocks.root, "catalog.json");
    await fs.writeFile(file, JSON.stringify(catalog));
    mocks.open.mockResolvedValue({ canceled: false, filePaths: [file] });
    expect((await importCatalog(null, event)).settings.catalogs).toEqual([catalog]);
    const prior = await fs.readFile(path.join(mocks.root, "appsettings.json"), "utf8");
    await fs.writeFile(file, JSON.stringify({ META: {} }));
    await expect(importCatalog(null, event)).rejects.toThrow();
    expect(await fs.readFile(path.join(mocks.root, "appsettings.json"), "utf8")).toBe(prior);
  });
  it("persists document typography across loading settings", async () => {
    await saveSettings({ settings: { ...defaultSettings, fontFamily: "Segoe UI", fontSize: 12 } });
    expect((await loadSettings()).settings).toMatchObject({ fontFamily: "Segoe UI", fontSize: 12 });
  });
  it("validates canonical IPC and rejects extra save paths and wrong message types", async () => {
    initIpcValidation();
    const message = createIpcMessage({
      route: "app.saveWorkspace",
      type: "COMMAND",
      payload: { workspace: workspace(), path: "C:/unexpected.json" },
    });
    expect(() => validateIncomingIpcMessage(message)).not.toThrow();
    await expect(dispatchIpcMessage({ event, message })).rejects.toThrow("IPC_PAYLOAD_INVALID");
    expect(() =>
      assertIpcPermission({
        route: "app.saveWorkspace",
        type: "QUERY",
        rendererRole: "main-window",
      }),
    ).toThrow("IPC_ROUTE_NOT_ALLOWED");
    expect(() =>
      assertIpcPermission({ route: "app.quit", type: "COMMAND", rendererRole: "unknown" }),
    ).toThrow("IPC_ROUTE_NOT_ALLOWED");
  });
  it("returns canceled through the actual endpoint contract", async () => {
    mocks.save.mockResolvedValue({ canceled: true });
    const message = createIpcMessage({
      route: "app.saveWorkspace",
      type: "COMMAND",
      payload: { workspace: workspace() },
    });
    expect((await dispatchIpcMessage({ event, message })).PAYLOAD).toEqual({ canceled: true });
  });
});
