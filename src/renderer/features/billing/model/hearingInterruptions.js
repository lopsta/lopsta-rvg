/** Keep clock inputs usable even while the hearing date is temporarily empty. */
export function interruptionTime(value) {
  return value?.split("T").at(-1) || "";
}

/** Combine interruption clock times with the hearing date without changing stored flags. */
export function dateInterruptions(rows, date) {
  return rows.map((row) => {
    const von = interruptionTime(row.von);
    const bis = interruptionTime(row.bis);
    return {
      ...row,
      von: date && von ? `${date}T${von}` : von,
      bis: date && bis ? `${date}T${bis}` : bis,
    };
  });
}

/** Returns the elapsed minutes for valid clock inputs, or null while incomplete. */
export function interruptionMinutes(row) {
  const times = [row.von, row.bis].map(interruptionTime);
  if (times.some((time) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) return null;
  const [start, end] = times.map((time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)));
  return end - start;
}
