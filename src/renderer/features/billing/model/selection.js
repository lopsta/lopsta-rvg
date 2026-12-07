import { buildGraph } from "@lopsta/rvg";
/** Filtering uses the package-derived period, including referenced base fees. */
export function filterBillingEntries(entries, { kind = "all", from = "", to = "" }) {
  if (from && to && from > to) return [];
  const graph = from || to ? buildGraph(entries) : null;
  return entries.filter((entry) => {
    const type = entry.META["type-of-data"];
    const hearing =
      type === "003" &&
      entry.PAYLOAD.DETAILS["type-of-appointment"] === "001" &&
      !["005", "006"].includes(entry.PAYLOAD.CORE["type-of-stage"]);
    const entryKind = type === "003" ? (hearing ? "hearing" : "outside") : type;
    const node = graph?.getNode(entry.META.id);
    return (
      (kind === "all" || kind === entryKind) &&
      (!from || node?.normalized.end?.slice(0, 10) >= from) &&
      (!to || node?.normalized.start?.slice(0, 10) <= to)
    );
  });
}
