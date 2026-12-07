import options from "./codelists.json";

export const complexKinds = {
  "001": "Grundgebühr",
  "002": "Verfahren",
  hearing: "Hauptverhandlungstermin",
  outside: "Termin außerhalb der Hauptverhandlung",
  "004": "Einzeltätigkeit",
};
export const scoreFields = {
  "score-umfang": "Umfang der Tätigkeit",
  "score-schwierigkeit": "Schwierigkeit der Tätigkeit",
  "score-bedeutung": "Bedeutung der Angelegenheit",
  "score-einkommen": "Einkommens- und Vermögensverhältnisse",
  "score-haftungsrisiko": "Besonderes Haftungsrisiko",
};
const subset = (list, keys) => Object.fromEntries(keys.map((key) => [key, list[key]]));

/** Field availability follows the package schemas and fee mappings, not output categories. */
export function formProfile(entry) {
  const type = entry.META["type-of-data"];
  const owi = entry.META["type-of-case"] === "102";
  const core = entry.PAYLOAD.CORE;
  const stage = core["type-of-stage"];
  const special = !owi && type === "003" && ["005", "006"].includes(stage);
  const hearing =
    type === "003" && !special && entry.PAYLOAD.DETAILS["type-of-appointment"] === "001";
  let stageKeys = owi
    ? ["001", "002", "003", "004", "005", "006"]
    : ["001", "002", "003", "004", "005", "006"];
  if (type === "003")
    stageKeys = owi
      ? hearing
        ? ["002", "003", "004"]
        : ["001", "002", "004"]
      : hearing
        ? ["002", "003", "004"]
        : ["001", "002", "003", "004", "005", "006"];
  let appointmentKeys = owi
    ? stage === "001"
      ? ["002", "003", "004"]
      : ["002"]
    : ["002", "003", "004", "005", "006", "007"];
  if (special) appointmentKeys = ["001", "002", "003", "004", "005", "006", "007"];
  const hasTravelExpenses =
    type === "004" &&
    !owi &&
    (entry.PAYLOAD.DETAILS["type-of-single-activity"] === "104" ||
      Boolean(entry.PAYLOAD.DETAILS.fahrtkosten));
  return {
    type,
    owi,
    stage,
    hearing,
    special,
    stageOptions: subset(options[owi ? "type-of-stage__owi" : "type-of-stage__straf"], stageKeys),
    appointmentOptions: subset(
      options[owi ? "type-of-appointment__owi" : "type-of-appointment__straf"],
      appointmentKeys,
    ),
    hasStage: ["002", "003"].includes(type),
    hasForum:
      !owi &&
      ((type === "002" && ["002", "005"].includes(stage)) ||
        (type === "003" && ((hearing && stage === "002") || stage === "005"))),
    hasFine: owi && ["002", "003"].includes(type) && ["001", "002", "004"].includes(stage),
    hasCustody: !owi && type !== "004",
    hasTravelExpenses,
    tabs: [
      ["fees", "Gebühren"],
      ...(["002", "004"].includes(type) ? [["expenses", "Auslagen"]] : []),
      ...(type === "003" || hasTravelExpenses ? [["travel", "Fahrtkosten"]] : []),
      ...(type === "003" ? [["absence", "Tagegelder"]] : []),
      ...(type !== "001" ? [["metadata", "Metadaten"]] : []),
    ],
  };
}

/** Read both the current package contract and the single-fee format of older entries. */
export function adhesionParts(adhesion) {
  if (!adhesion?.art) return adhesion ?? {};
  const key = adhesion.art === "003" ? "beschwerde" : "anspruch";
  return { [key]: { gegenstandswert: adhesion.gegenstandswert } };
}

/** A deliberate stage change clears only fields made inapplicable by that change. */
export function changeStage(entry, stage) {
  const next = structuredClone(entry);
  const core = next.PAYLOAD.CORE;
  const details = next.PAYLOAD.DETAILS;
  core["type-of-stage"] = stage;
  delete core["context-ref"];
  const profile = formProfile(next);
  if (profile.hasForum) core.forum ??= "001";
  else delete core.forum;
  if (!profile.hasFine) delete details.geldbusse;
  else if (stage !== "001" && details.geldbusse) details.geldbusse.grundlage = "001";
  delete details.erledigung;
  if (details.adhaesion?.art) details.adhaesion = adhesionParts(details.adhaesion);
  if (!profile.owi && profile.type === "002") {
    if (stage === "005") details.wiederaufnahme ??= { art: "001" };
    else delete details.wiederaufnahme;
    if (stage === "006") details.strafvollstreckung ??= { art: "900" };
    else delete details.strafvollstreckung;
    if (["005", "006"].includes(stage)) {
      delete details.adhaesion;
      delete details.einziehung;
      delete details["privatklage-einigung"];
      delete details.strrehag;
    }
  }
  if (
    profile.type === "003" &&
    !profile.hearing &&
    !profile.appointmentOptions[details["type-of-appointment"]]
  ) {
    details["type-of-appointment"] = Object.keys(profile.appointmentOptions)[0];
  }
  return next;
}

/** Offers only procedure references compatible with the current fee context. */
export function compatibleProcedures(entry, entries) {
  return entries.filter(
    (item) =>
      item.META["type-of-data"] === "002" &&
      item.META["type-of-case"] === entry.META["type-of-case"] &&
      item.PAYLOAD.CORE["type-of-stage"] === entry.PAYLOAD.CORE["type-of-stage"] &&
      (!formProfile(entry).hasForum || item.PAYLOAD.CORE.forum === entry.PAYLOAD.CORE.forum),
  );
}

export function baseFeeProcedures(entries, caseType) {
  return entries.filter(
    (entry) => entry.META["type-of-data"] === "002" && entry.META["type-of-case"] === caseType,
  );
}

/** Base fees use their procedure's context; shared mandate data remain in the package record. */
export function baseFeeDraft(entry) {
  const next = structuredClone(entry);
  if (next.META["type-of-data"] === "001") {
    for (const key of ["leistungszeit", "type-of-stage", "forum"]) delete next.PAYLOAD.CORE[key];
    for (const key of ["stelle", "aktenzeichen", "rubrum"]) delete next.meta?.[key];
  }
  return next;
}

/** Complements structural JSON validation with combinations the UI must not submit. */
export function validateForm(entry, entries) {
  const profile = formProfile(entry);
  const core = entry.PAYLOAD.CORE;
  const details = entry.PAYLOAD.DETAILS;
  if (
    profile.type === "001" &&
    !baseFeeProcedures(entries, entry.META["type-of-case"]).some(
      (item) => item.META.id === core["context-ref"],
    )
  )
    throw new Error("Bitte der Grundgebühr ein Verfahren zuordnen.");
  if (profile.hasStage && !profile.stageOptions[profile.stage])
    throw new Error("Bitte eine passende Verfahrensstufe wählen.");
  if (profile.hasForum && !options.forum__straf[core.forum])
    throw new Error("Bitte die maßgebliche Gerichtsgruppe wählen.");
  if (profile.hasFine && !Number.isFinite(details.geldbusse?.bemessungsbetrag))
    throw new Error("Bitte die maßgebliche Geldbuße eingeben.");
  if (
    profile.type === "003" &&
    !profile.hearing &&
    !profile.appointmentOptions[details["type-of-appointment"]]
  )
    throw new Error("Diese Terminart passt nicht zur Verfahrensstufe.");
  if (
    profile.type === "003" &&
    core["context-ref"] &&
    !compatibleProcedures(entry, entries).some((item) => item.META.id === core["context-ref"])
  )
    throw new Error(
      "Bitte einen zur Stufe und Gerichtsgruppe passende Verfahrensposition zuordnen.",
    );
  if (profile.type === "003" && !profile.owi && profile.stage === "006" && !core["context-ref"])
    throw new Error(
      "Bitte das Strafvollstreckungsverfahren zuordnen; daraus folgt die Terminsgebühr.",
    );
  if (
    profile.type === "004" &&
    !options[profile.owi ? "einzeltaetigkeit__owi" : "einzeltaetigkeit__straf"][
      details["type-of-single-activity"]
    ]
  )
    throw new Error("Bitte die Einzeltätigkeit wählen.");
}
