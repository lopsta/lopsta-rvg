import { isIsoMinuteDateTime } from "@lopsta/rvg";

/** Resolve clock-only input against the appointment date, preserving explicit dates. */
export function absenceDateTime(input = "", date = "") {
  const value = input.trim();
  if (/^\d{2}:\d{2}$/.test(value)) return date ? `${date}T${value}` : value;
  return value.replace(/^(\d{2})\.(\d{2})\.(\d{4})T(\d{2}:\d{2})$/, "$3-$2-$1T$4");
}

/** Existing same-day values become clock inputs; other dates remain visible. */
export function absenceInput(value = "", date = "") {
  if (!isIsoMinuteDateTime(value)) return value;
  return value.slice(0, 10) === date
    ? value.slice(11)
    : value.replace(/^(\d{4})-(\d{2})-(\d{2})T/, "$3.$2.$1T");
}

export function absenceDraft(entry) {
  const draft = structuredClone(entry);
  const absence = draft.PAYLOAD.DETAILS.abwesenheit;
  const date = draft.PAYLOAD.CORE.leistungszeit?.beginn?.slice(0, 10);
  if (absence) {
    absence.von = absenceInput(absence.von, date);
    absence.bis = absenceInput(absence.bis, date);
  }
  return draft;
}

export function resolveAbsence(absence, date) {
  const von = absenceDateTime(absence.von, date);
  const bis = absenceDateTime(absence.bis, date);
  if (!isIsoMinuteDateTime(von) || !isIsoMinuteDateTime(bis) || bis < von)
    throw new Error(
      "Bitte einen gültigen Abwesenheitszeitraum eingeben: HH:MM mit Termindatum oder TT.MM.JJJJTHH:MM. Bis darf nicht vor Von liegen.",
    );
  return { ...absence, von, bis };
}
