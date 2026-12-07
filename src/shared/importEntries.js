import { validate4 as validateOldCompletion } from "./generated/rvg-validators.js";
import { CONTRACT_VERSION } from "@lopsta/rvg";

/** Collect old 4141 selections for explicit review before opening the converted copy. */
export function upgradeImportedEntries(entries, reviews = []) {
  if (!Array.isArray(entries)) return entries;
  return entries.map((entry) => {
    const version = entry?.META?.["schema-version"];
    if (!["0-1-3", "0-1-5"].includes(version)) return entry;
    const next = structuredClone(entry);
    next.META["schema-version"] = CONTRACT_VERSION;
    const details = next.PAYLOAD?.DETAILS;
    if (
      next.META["type-of-case"] === "101" &&
      next.META["type-of-data"] === "002" &&
      details?.erledigung
    ) {
      // The old criminal completion used the same fact fields as the current OWi schema.
      if (!validateOldCompletion({ erledigung: details.erledigung }))
        throw new Error("Ungültige frühere Erledigungsangaben für Nr. 4141.");
      reviews.push({ id: next.META.id, facts: details.erledigung });
      delete details.erledigung;
    }
    if (version !== "0-1-3" || !details || !Object.hasOwn(details, "fahrtkosten")) return next;
    const travel = details.fahrtkosten;
    const otherKey = "sonstige-auslagen-geschaeftsreise";
    const transportKey = "andere-verkehrsmittel";
    const directions = [travel?.hinfahrt, travel?.rueckfahrt];
    if (
      !Array.isArray(travel?.[otherKey]) ||
      Object.keys(travel).length !== 3 ||
      directions.some(
        (leg) =>
          !Array.isArray(leg?.kfz) ||
          !Array.isArray(leg?.[transportKey]) ||
          Object.keys(leg).length !== 2,
      )
    )
      throw new Error("Ungültige Fahrtkosten im Datenformat 0-1-3.");
    details.fahrtkosten = {
      kfz: directions.flatMap((leg) => leg.kfz),
      [transportKey]: directions.flatMap((leg) => leg[transportKey]),
      parkkosten: travel[otherKey].filter((row) => row?.bezeichnung === "Parkkosten"),
      [otherKey]: travel[otherKey].filter((row) => row?.bezeichnung !== "Parkkosten"),
    };
    return next;
  });
}
