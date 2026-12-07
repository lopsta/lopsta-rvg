import { buildGraph, isIsoMinuteDateTime } from "@lopsta/rvg";
import { validateEntry } from "./validation.js";
/** Uses package JSON schemas and its date validator before admitting a UI edit or imported record. */
export function assertEntries(entries) {
  if (!Array.isArray(entries) || entries.length > 1000)
    throw new Error("Bitte höchstens 1.000 Logeinträge öffnen.");
  if (entries.filter((entry) => entry?.META?.["type-of-data"] === "001").length > 1)
    throw new Error("Eine Abrechnung darf nur eine Grundgebühr enthalten.");
  for (const entry of entries) {
    validateEntry(entry);
    const time = entry.PAYLOAD.CORE.leistungszeit;
    const openProcedure = entry.META["type-of-data"] === "002" && time?.ende === undefined;
    if (
      time &&
      (!isIsoMinuteDateTime(time.beginn) ||
        (!openProcedure && !isIsoMinuteDateTime(time.ende)) ||
        time.ende < time.beginn)
    )
      throw new Error(
        "Leistungsbeginn und -ende müssen gültig sein; das Ende darf nicht vor dem Beginn liegen.",
      );
    const completion = entry.PAYLOAD.DETAILS.erledigung;
    if (completion)
      for (const key of ["erledigung-datum", "hauptverhandlung-datum"]) {
        if (completion[key] !== undefined && !isIsoMinuteDateTime(completion[key] + "T00:00"))
          throw new Error("Bitte ein gültiges Erledigungs- bzw. Hauptverhandlungsdatum eingeben.");
      }
    const absence = entry.PAYLOAD.DETAILS.abwesenheit;
    if (
      absence &&
      (!isIsoMinuteDateTime(absence.von) ||
        !isIsoMinuteDateTime(absence.bis) ||
        absence.bis < absence.von)
    )
      throw new Error("Bitte einen gültigen Abwesenheitszeitraum eingeben.");
    const interruptions = entry.PAYLOAD.DETAILS.unterbrechungen || [];
    const sorted = [...interruptions].sort((a, b) => a.von.localeCompare(b.von));
    for (const [index, pause] of sorted.entries()) {
      if (
        !isIsoMinuteDateTime(pause.von) ||
        !isIsoMinuteDateTime(pause.bis) ||
        pause.bis <= pause.von ||
        pause.von < time.beginn ||
        pause.bis > time.ende ||
        (index > 0 && pause.von < sorted[index - 1].bis)
      )
        throw new Error(
          "Unterbrechungen müssen innerhalb des Termins liegen, eine positive Dauer haben und dürfen sich nicht überschneiden.",
        );
    }
  }
  const graph = buildGraph(entries);
  for (const entry of entries) {
    if (
      entry.META["type-of-data"] === "001" &&
      !entry.PAYLOAD.CORE.leistungszeit &&
      !graph.getNode(entry.META.id)?.derived.leistungszeit
    ) {
      throw new Error(
        "Bitte der Grundgebühr ein passendes Verfahren mit gültigem Zeitraum zuordnen.",
      );
    }
  }
  return entries;
}
