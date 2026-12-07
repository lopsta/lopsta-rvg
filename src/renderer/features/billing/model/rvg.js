import { billingHtml } from "./presentation.js";
import { CONTRACT_VERSION, buildGraph, calculateBilling, exportBilling } from "@lopsta/rvg";
import catalog2025 from "@lopsta/rvg/catalog-packages/rvg-2025-06-01/catalog.json";
import catalog2021 from "@lopsta/rvg/catalog-packages/rvg-2021-01-01/catalog.json";
import catalog2013 from "@lopsta/rvg/catalog-packages/rvg-2013-08-01/catalog.json";
export { assertEntries } from "../../../../shared/entries.js";
import codelists from "./codelists.json";
import { mandateMeta } from "../../../../shared/workspace.js";
export const defaultTax = { modus: "steuerpflichtig", satz: 19 };

export const catalogs = {
  "2025-06-01": catalog2025,
  "2021-01-01": catalog2021,
  "2013-08-01": catalog2013,
};
export const dataTypes = codelists["type-of-data"];
export const stages = codelists["type-of-stage__straf"];
export const owiStages = codelists["type-of-stage__owi"];
export const inputOptions = codelists;

/** UI labels only; graph structure and all fee calculations are delegated to the package. */
export function entryTitle(entry) {
  if (entry?.META?.["type-of-data"] === "003" && entry.PAYLOAD) {
    const stage = entry.PAYLOAD.CORE["type-of-stage"];
    if (entry.META["type-of-case"] === "101" && stage === "005") return "Termin · Wiederaufnahme";
    if (entry.META["type-of-case"] === "101" && stage === "006")
      return "Termin · Strafvollstreckung";
    return entry.PAYLOAD.DETAILS["type-of-appointment"] === "001"
      ? "Hauptverhandlungstermin"
      : "Termin außerhalb der Hauptverhandlung";
  }
  return dataTypes[entry?.META?.["type-of-data"]] || "Position";
}
/** Formats an existing package date for display without changing stored values. */
export function dateLabel(value) {
  return value
    ? new Intl.DateTimeFormat("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(value))
    : "Ohne Datum";
}
/** Formats an existing amount; no totals, tax or fee calculations are added by the UI. */
export function money(value) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(value);
}
/** Current local minute in the package's prescribed date-time syntax. */
export function localMinute() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
/** Creates a blank input record in the existing package contract. */
export function newEntry(meta, type = "002", caseType = "101") {
  const now = localMinute();
  const outside = type === "outside";
  if (outside || type === "hearing") type = "003";
  return {
    META: {
      id: crypto.randomUUID(),
      "schema-version": CONTRACT_VERSION,
      "type-of-case": caseType,
      "type-of-data": type,
      created: now,
      changed: [],
    },
    meta: type === "001" ? mandateMeta(meta) : structuredClone(meta),
    PAYLOAD: {
      CORE: {
        ...(type !== "001" ? { leistungszeit: { beginn: now, ende: now } } : {}),
        ...(["002", "003"].includes(type) ? { "type-of-stage": outside ? "001" : "002" } : {}),
        ...(caseType === "101" && type !== "004" ? { haft: false } : {}),
        ...(caseType === "101" && ["002", "003"].includes(type) && !outside
          ? { forum: "001" }
          : {}),
        pflichtverteidigung: false,
        wahlanwalt: { ermessen: { modus: "unabhaengig", "score-total": 50 } },
      },
      DETAILS:
        type === "003"
          ? { "type-of-appointment": outside ? "002" : "001" }
          : type === "004"
            ? { "type-of-single-activity": "001" }
            : {},
    },
  };
}
/** Builds transient package graph and a package-filtered view. Hidden nodes never enter a filtered selection implicitly. */
export function buildView(entries, filter = {}) {
  const graph = buildGraph(entries);
  const expressions = [];
  if (filter.stage && filter.stage !== "all")
    expressions.push({ field: "stage", operator: "EQUALS", value: filter.stage });
  if (filter.type && filter.type !== "all")
    expressions.push({ field: "typeOfData", operator: "EQUALS", value: filter.type });
  let nodes = expressions.length
    ? graph.filter({ operator: "AND", expressions })
    : [...graph.getAll(), ...graph.getUnsorted()];
  if (filter.query) {
    const query = filter.query.toLocaleLowerCase("de");
    nodes = nodes.filter((node) =>
      [
        entryTitle(node.source),
        node.source.meta?.aktenzeichen,
        node.source.meta?.stelle?.bezeichnung,
      ].some((v) => v?.toLocaleLowerCase("de").includes(query)),
    );
  }
  // Pin the base fee in the UI while preserving the package order of all other nodes.
  nodes = [
    ...nodes.filter((node) => node.source.META["type-of-data"] === "001"),
    ...nodes.filter((node) => node.source.META["type-of-data"] !== "001"),
  ];
  return { graph, nodes };
}
/** Calculates only a package graph view; no independent calculation or result schema exists here. */
export function bill(
  entries,
  ids,
  catalog,
  tax = defaultTax,
  postTelekommunikation = "einzelnachweis",
) {
  const graph = buildGraph(entries);
  const nodes = [...graph.getAll(), ...graph.getUnsorted()];
  return calculateBilling(
    ids ? nodes.filter((n) => ids.includes(n.id)) : nodes,
    typeof catalog === "string" ? catalogs[catalog] : catalog,
    { umsatzsteuer: tax, postTelekommunikation },
  );
}
/** Preserves structured package exports and shares the document view for HTML. */
export function billingExport(result, format, options) {
  if (String(format).trim().toLowerCase() === "docx")
    return import("./docx.js").then(({ billingDocx }) => billingDocx(result, options));
  if (String(format).trim().toLowerCase() === "html") return billingHtml(result, options);
  return exportBilling(result, { format, options });
}
/** Downloads an existing package export or raw package records. */
export function download(content, name, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
