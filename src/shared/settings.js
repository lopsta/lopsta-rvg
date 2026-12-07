import { CatalogRegistry } from "@lopsta/rvg";
import { validate9 } from "./generated/rvg-validators.js";
import catalog2025 from "@lopsta/rvg/catalog-packages/rvg-2025-06-01/catalog.json" with { type: "json" };
import catalog2021 from "@lopsta/rvg/catalog-packages/rvg-2021-01-01/catalog.json" with { type: "json" };
import catalog2013 from "@lopsta/rvg/catalog-packages/rvg-2013-08-01/catalog.json" with { type: "json" };

export const bundledCatalogs = [catalog2025, catalog2021, catalog2013];
export const defaultSettings = {
  version: 1,
  acknowledgedNotice: null,
  catalogs: [],
  retiredCatalogIds: [],
  removedCatalogs: [],
  fontFamily: "Arial",
  fontSize: 10,
};
/** Lists bundled and user-imported catalogs without mutating package data. */
export function catalogList(settings) {
  return [...bundledCatalogs, ...settings.catalogs];
}
/** Builds the public package registry from all known catalog data. */
export function catalogRegistry(settings) {
  const registry = new CatalogRegistry();
  registry.registerMany(catalogList(settings));
  return registry;
}
/** Validates app preferences and every catalog against the public package contracts. */
export function validateSettings(settings) {
  if (
    settings?.version !== 1 ||
    (settings.acknowledgedNotice != null && typeof settings.acknowledgedNotice !== "string") ||
    !Array.isArray(settings.catalogs) ||
    settings.catalogs.length > 50 ||
    !Array.isArray(settings.retiredCatalogIds) ||
    settings.retiredCatalogIds.some((id) => typeof id !== "string")
  )
    throw new Error("Ungültige Einstellungen.");
  if (
    typeof settings.fontFamily !== "string" ||
    !settings.fontFamily.trim() ||
    settings.fontFamily.length > 200 ||
    /[<>\n\r{};]/.test(settings.fontFamily) ||
    !Number.isFinite(settings.fontSize) ||
    settings.fontSize < 6 ||
    settings.fontSize > 24
  )
    throw new Error("Bitte eine Schrift und eine Schriftgröße von 6 bis 24 pt wählen.");
  if (
    !Array.isArray(settings.removedCatalogs) ||
    settings.removedCatalogs.some(
      (meta) =>
        typeof meta?.["katalog-id"] !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(meta["gueltig-ab"]),
    )
  )
    throw new Error("Ungültige Angaben zu gelöschten Katalogen.");
  const ids = new Set();
  const registry = new CatalogRegistry();
  for (const catalog of catalogList(settings)) {
    if (!validate9(catalog)) throw new Error("Der Katalog entspricht nicht dem RVG-Katalogschema.");
    const id = catalog.META["katalog-id"];
    if (ids.has(id)) throw new Error("Ein Katalog mit dieser ID ist bereits vorhanden.");
    ids.add(id);
    registry.register(catalog);
  }
  return settings;
}

/** Rejects unavailable date ranges instead of silently substituting an older fee catalog. */
export function resolveCatalog(settings, date) {
  const catalog = catalogRegistry(settings).resolve(date);
  if (settings.retiredCatalogIds.includes(catalog.META["katalog-id"]))
    throw new Error(
      "Der für das Auftragsdatum benötigte Katalog ist ausgesondert. Bitte in den Einstellungen reaktivieren.",
    );
  if (
    settings.removedCatalogs.some(
      (meta) => meta["gueltig-ab"] <= date && meta["gueltig-ab"] >= catalog.META["gueltig-ab"],
    )
  )
    throw new Error(
      "Der für das Auftragsdatum benötigte Katalog wurde gelöscht. Bitte erneut importieren.",
    );
  return catalog;
}
