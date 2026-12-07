import { validate0, validateBillingOptions } from "./generated/rvg-validators.js";
import { assertEntries } from "./entries.js";

export const mandateKeys = ["reg-nr", "mandant", "auftrag-am"];
/** Returns the name from the canonical package mandate object. */
export const clientName = (meta) => meta?.mandant?.name ?? "";
/** Copies only metadata shared by all complexes of a mandate. */
export function mandateMeta(meta) {
  return Object.fromEntries(
    mandateKeys
      .filter((key) => meta?.[key] !== undefined)
      .map((key) => [key, structuredClone(meta[key])]),
  );
}
/** The app envelope stores file identity and UI selection, never derived RVG amounts. */
export function validateWorkspace(value) {
  if (
    value?.format !== "lopsta-rvg-workspace" ||
    value.version !== 1 ||
    typeof value.id !== "string" ||
    !value.id ||
    typeof value.title !== "string" ||
    !["101", "102"].includes(value.caseType)
  )
    throw new Error("Keine unterstützte Abrechnungsdatei (Version 1).");
  if (!Object.hasOwn(value, "tax") || value.tax === undefined)
    throw new Error("Die Steuerentscheidung fehlt.");
  if (!validate0(value.meta)) throw new Error("Ungültige Abrechnungsmetadaten.");
  if (
    value.tax !== null &&
    (!validateBillingOptions({ umsatzsteuer: value.tax }) ||
      (value.tax.modus === "steuerfrei" && !value.tax.grund.trim()))
  )
    throw new Error(
      "Bitte einen gültigen Umsatzsteuersatz oder einen Grund für die Steuerbefreiung eingeben.",
    );
  if (
    value.postTelekommunikation !== undefined &&
    !["einzelnachweis", "pauschale"].includes(value.postTelekommunikation)
  )
    throw new Error("Ungültige Abrechnungsart für Post und Telekommunikation.");
  assertEntries(value.entries);
  if (value.entries.some((entry) => entry.META["type-of-case"] !== value.caseType))
    throw new Error("Die Fallart der Positionen stimmt nicht mit der Abrechnung überein.");
  if (
    !Array.isArray(value.excludedIds) ||
    new Set(value.excludedIds).size !== value.excludedIds.length ||
    value.excludedIds.some((id) => !value.entries.some((entry) => entry.META.id === id))
  )
    throw new Error("Ungültiger Berechnungsumfang.");
  return value;
}
/** Serializes the versioned application document without computed amounts or native paths. */
export function workspaceDocument(workspace) {
  return validateWorkspace({
    format: "lopsta-rvg-workspace",
    version: 1,
    id: workspace.id,
    title: workspace.title,
    caseType: workspace.caseType,
    meta: workspace.meta,
    tax: workspace.tax,
    postTelekommunikation:
      workspace.postTelekommunikation === undefined
        ? "einzelnachweis"
        : workspace.postTelekommunikation,
    entries: workspace.entries,
    excludedIds: workspace.excludedIds,
  });
}
/** Only shared mandate fields propagate; each complex retains its own court and case reference. */
export function updateMandate(workspace, meta) {
  if (!validate0(meta)) throw new Error("Bitte die Abrechnungsmetadaten prüfen.");
  const shared = mandateMeta(meta);
  const entries = workspace.entries.map((entry) => {
    const next = structuredClone(entry);
    for (const key of mandateKeys) delete next.meta[key];
    Object.assign(next.meta, shared);
    return next;
  });
  return {
    ...workspace,
    meta: shared,
    title:
      (workspace.caseType === "102" ? "Bußgeldsache · " : "Strafsache · ") + clientName(shared),
    entries,
  };
}
