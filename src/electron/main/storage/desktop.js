import { upgradeImportedEntries } from "../../../shared/importEntries.js";
import { app, BrowserWindow, dialog } from "electron";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readJson, writeJson } from "./files.js";
import { workspaceDocument, validateWorkspace, clientName } from "../../../shared/workspace.js";
import { defaultSettings, validateSettings } from "../../../shared/settings.js";

const documents = new Map();
const settingsPath = () => path.join(app.getPath("userData"), "appsettings.json");
const recentPath = () => path.join(app.getPath("userData"), "recent-workspaces.json");
async function optionalJson(file, fallback) {
  try {
    return await readJson(file);
  } catch (error) {
    if (error.code === "ENOENT") return structuredClone(fallback);
    throw error;
  }
}
async function recentList() {
  const values = await optionalJson(recentPath(), []);
  if (
    !Array.isArray(values) ||
    values.some((item) => typeof item.path !== "string" || typeof item.savedAt !== "string")
  )
    throw new Error("Die Liste zuletzt gespeicherter Dateien ist ungültig.");
  return values;
}
async function remember(file, workspace) {
  const recents = (await recentList()).filter((item) => item.path !== file);
  recents.push({
    path: file,
    title: clientName(workspace.meta),
    register: workspace.meta["reg-nr"] || "",
    savedAt: new Date().toISOString(),
  });
  recents.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  await writeJson(recentPath(), recents.slice(0, 30));
  return recents.slice(0, 30);
}
async function fonts() {
  if (process.platform !== "win32") return [];
  const script =
    "[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding; Add-Type -AssemblyName System.Drawing; $installedFonts = New-Object System.Drawing.Text.InstalledFontCollection; @($installedFonts.Families | ForEach-Object { $_.Name } | Sort-Object -Unique) | ConvertTo-Json -Compress";
  const { stdout } = await promisify(execFile)(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", script],
    { windowsHide: true, timeout: 15000, maxBuffer: 1024 * 1024 },
  );
  const result = JSON.parse(stdout.replace(/^\uFEFF/, ""));
  return (Array.isArray(result) ? result : [result]).filter((value) => typeof value === "string");
}
/** Loads validated user settings and recent paths, reporting font discovery failure separately. */
export async function loadSettings() {
  const settings = validateSettings(await optionalJson(settingsPath(), defaultSettings));
  let fontFamilies = [],
    fontError = null;
  try {
    fontFamilies = await fonts();
  } catch {
    fontError = "Installierte Schriften konnten nicht geladen werden.";
  }
  return {
    settings,
    recents: await recentList(),
    fonts: fontFamilies,
    fontError,
    settingsPath: settingsPath(),
  };
}
/** Validates and atomically persists application settings. */
export async function saveSettings({ settings }) {
  validateSettings(settings);
  await writeJson(settingsPath(), settings);
  return { settings };
}
/** Saves a validated document only to a native-dialog-authorized path. */
export async function saveWorkspace({ workspace, saveAs = false }, event) {
  const data = workspaceDocument(workspace);
  let file = saveAs ? undefined : documents.get(data.id);
  if (!file) {
    const choice = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), {
      title: "Abrechnung speichern",
      defaultPath:
        (data.meta["reg-nr"] || "Abrechnung").replace(/[<>:"/\\|?*]/g, "-") + ".rvg.json",
      filters: [{ name: "RVG Abrechnung", extensions: ["rvg.json"] }],
    });
    if (choice.canceled || !choice.filePath) return { canceled: true };
    file = choice.filePath;
  }
  await writeJson(file, data);
  documents.set(data.id, file);
  let recents, warning;
  try {
    recents = await remember(file, data);
  } catch {
    warning =
      "Datei gespeichert; die Liste zuletzt gespeicherter Dateien konnte nicht aktualisiert werden.";
  }
  return { workspace: data, path: file, recents, warning };
}
/** Opens a native choice or a path previously recorded by the app. */
export async function openWorkspace(payload, event) {
  let file;
  if (payload?.recentPath) {
    if (!(await recentList()).some((item) => item.path === payload.recentPath))
      throw new Error("Die Datei ist nicht in der Liste zuletzt gespeicherter Abrechnungen.");
    file = payload.recentPath;
  } else {
    const choice = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
      title: "Abrechnung öffnen",
      properties: ["openFile"],
      filters: [{ name: "RVG Abrechnung", extensions: ["json"] }],
    });
    if (choice.canceled) return { canceled: true };
    file = choice.filePaths[0];
  }
  const raw = await readJson(file);
  const reviews = [];
  const data = workspaceDocument(
    validateWorkspace({ ...raw, entries: upgradeImportedEntries(raw?.entries, reviews) }),
  );
  if (reviews.length) return { workspace: { ...data, id: crypto.randomUUID() }, reviews };
  documents.set(data.id, file);
  return { workspace: data, path: file };
}
/** Imports declarative catalog data through package validation before persistence. */
export async function importCatalog(_payload, event) {
  const choice = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: "RVG-Katalog importieren",
    properties: ["openFile"],
    filters: [{ name: "RVG Katalog JSON", extensions: ["json"] }],
  });
  if (choice.canceled) return { canceled: true };
  const catalog = await readJson(choice.filePaths[0]);
  const settings = validateSettings(await optionalJson(settingsPath(), defaultSettings));
  settings.catalogs.push(catalog);
  settings.removedCatalogs = settings.removedCatalogs.filter(
    (meta) => meta["katalog-id"] !== catalog?.META?.["katalog-id"],
  );
  validateSettings(settings);
  await writeJson(settingsPath(), settings);
  return { settings };
}
/** Requests normal Electron shutdown after the IPC response has been delivered. */
export async function quit() {
  setTimeout(() => app.quit(), 50);
  return {};
}
