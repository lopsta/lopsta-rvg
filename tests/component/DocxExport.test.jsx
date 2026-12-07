import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { bill, billingExport, newEntry } from "../../src/renderer/features/billing/model/rvg.js";
import samples from "../../src/renderer/features/billing/model/samples.json";

const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const text = (node) =>
  [...node.getElementsByTagNameNS(ns, "t")].map((item) => item.textContent).join(" ");
const money = (amount) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(amount);
async function unpack(bytes) {
  const zip = await JSZip.loadAsync(new Uint8Array(bytes));
  const xml = await zip.file("word/document.xml").async("string");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  expect(doc.querySelector("parsererror")).toBeNull();
  return { zip, doc, xml };
}
function documentPages(doc) {
  const pages = [[]];
  for (const element of doc.getElementsByTagNameNS(ns, "body")[0].children) {
    if (element.getElementsByTagNameNS(ns, "pageBreakBefore").length) pages.push([]);
    pages.at(-1).push(element);
  }
  return pages;
}
const cases = [false, true].flatMap((withoutTax) =>
  [false, true].flatMap((showGrandTotal) =>
    ["single", "all"].map((selection) => ({ withoutTax, showGrandTotal, selection })),
  ),
);

describe("editable DOCX billing export", () => {
  it("omits open periods and prints postal receipts only for actual costs", async () => {
    const procedure = newEntry({}, "002");
    delete procedure.PAYLOAD.CORE.leistungszeit.ende;
    procedure.PAYLOAD.DETAILS.auslagen = {
      "post-telekommunikation": [
        { art: "post", betrag: 1.8, beleg: "Brief A" },
        { art: "telekommunikation", betrag: 3.2, beleg: "Telefon B" },
      ],
    };
    for (const mode of ["einzelnachweis", "pauschale"]) {
      const result = bill([procedure], null, "2025-06-01", undefined, mode);
      const { doc } = await unpack(await billingExport(result, "docx"));
      expect(text(doc)).not.toMatch(/Leistungszeit:|bis offen/);
      if (mode === "einzelnachweis") {
        expect(text(doc)).toContain("Brief A");
        expect(text(doc)).toContain("Telefon B");
        expect(text(doc)).toContain(money(5));
      } else {
        expect(text(doc)).toContain("7002");
        expect(text(doc)).not.toMatch(/Brief A|Telefon B|Anlage zu Nr. 7001/);
      }
    }
  });
  it("labels a single activity as such even with a first-instance procedure context", async () => {
    const procedure = newEntry({}, "002");
    const single = newEntry({}, "004");
    single.PAYLOAD.CORE["context-ref"] = procedure.META.id;
    single.PAYLOAD.CORE["type-of-stage"] = "002";
    single.PAYLOAD.DETAILS["type-of-single-activity"] = "104";
    const result = bill([procedure, single], [single.META.id], "2025-06-01");
    const { doc } = await unpack(await billingExport(result, "docx", { showGrandTotal: true }));
    const headings = [...doc.getElementsByTagNameNS(ns, "p")].filter((paragraph) =>
      [...paragraph.getElementsByTagNameNS(ns, "pStyle")].some(
        (style) => style.getAttributeNS(ns, "val") === "Heading2",
      ),
    );
    expect(headings.map(text)).toContain("Einzeltätigkeit");
    expect(text(doc)).not.toMatch(/Verfahrenskomplex|Eintragskomplex|Erster Rechtszug/);
  });
  it.each(cases)(
    "keeps complex totals independent (VAT-free=$withoutTax, summary=$showGrandTotal, selection=$selection)",
    async ({ withoutTax, showGrandTotal, selection }) => {
      const tax = withoutTax
        ? { modus: "steuerfrei", grund: "Ohne Umsatzsteuer" }
        : { modus: "steuerpflichtig", satz: 19 };
      const result = bill(
        samples,
        selection === "single" ? [samples[0].META.id] : null,
        "2025-06-01",
        tax,
      );
      if (selection === "single") expect(result.komplexe).toHaveLength(1);
      else expect(result.komplexe.length).toBeGreaterThan(1);
      const before = structuredClone(result);
      const bytes = await billingExport(result, "docx", {
        title: "Gebührenberechnung gem. § 10 RVG",
        fontFamily: "Arial",
        fontSize: 10,
        showGrandTotal,
      });
      const { zip, doc, xml } = await unpack(bytes);
      expect(zip.file("[Content_Types].xml")).not.toBeNull();
      expect(xml).not.toContain("altChunk");
      const tables = [...doc.getElementsByTagNameNS(ns, "tbl")];
      const appendix = Number(Boolean(result.postEinzelnachweis?.length));
      if (appendix) {
        const receiptTable = tables.pop();
        const rows = [...receiptTable.getElementsByTagNameNS(ns, "tr")];
        expect(rows).toHaveLength(result.postEinzelnachweis.length + 1);
        for (const [index, item] of result.postEinzelnachweis.entries()) {
          expect(text(rows[index + 1])).toContain(money(item.betrag));
          if (item.beleg) expect(text(rows[index + 1])).toContain(item.beleg);
        }
      }
      expect(tables).toHaveLength(result.komplexe.length + (showGrandTotal ? 2 : 0));
      expect(doc.getElementsByTagNameNS(ns, "tblHeader")).toHaveLength(
        result.komplexe.length + Number(showGrandTotal) + appendix,
      );
      expect(doc.getElementsByTagNameNS(ns, "pageBreakBefore")).toHaveLength(
        result.komplexe.length - 1 + Number(showGrandTotal) + appendix,
      );
      expect(text(doc)).toContain("Max Mustermann");
      expect(text(doc)).toContain("0248/26");
      const pages = documentPages(doc);
      if (appendix) expect(text(pages.pop()[0])).toBe("Anlage zu Nr. 7001 VV RVG");
      expect(pages).toHaveLength(result.komplexe.length + Number(showGrandTotal));
      for (const [index, complex] of result.komplexe.entries()) {
        const table = tables[index];
        const rows = [...table.getElementsByTagNameNS(ns, "tr")];
        const ownTotals = bill(samples, complex.eintragIds, "2025-06-01", tax).summen;
        const cells = rows.at(-1).getElementsByTagNameNS(ns, "tc");
        expect(text(cells[cells.length - 1])).toBe(money(ownTotals.brutto));
        expect(pages[index].filter((element) => element.localName === "tbl")).toHaveLength(1);
        expect(pages[index].map(text).join(" ")).not.toContain("Gesamtrechnung");
        if (withoutTax) {
          expect(text(table)).not.toMatch(/Umsatzsteuer|Summe \(netto\)|Zzgl\. USt\./);
          expect(text(rows.at(-1))).toContain("Gesamtsumme");
          expect(text(rows.at(-2))).toBe("");
        } else {
          expect(text(table)).toContain("Summe (netto)");
          expect(text(table)).toContain("Zzgl. USt.");
          expect(text(table)).toContain("19 %");
        }
      }
      if (showGrandTotal) {
        const summaryPage = pages.at(-1);
        expect(text(summaryPage[0])).toBe("Gesamtrechnung");
        expect(summaryPage[0].getElementsByTagNameNS(ns, "pageBreakBefore")).toHaveLength(1);
        expect(summaryPage.filter((element) => element.localName === "tbl")).toHaveLength(2);
        expect(summaryPage.map(text).join(" ")).toContain("Max Mustermann");
        const overviewRows = [...tables.at(-2).getElementsByTagNameNS(ns, "tr")];
        expect(overviewRows).toHaveLength(result.komplexe.length + 1);
        expect(overviewRows[0].getElementsByTagNameNS(ns, "tc")).toHaveLength(withoutTax ? 2 : 4);
        for (const [index, complex] of result.komplexe.entries()) {
          const ownTotals = bill(samples, complex.eintragIds, "2025-06-01", tax).summen;
          const overviewAmounts = [...overviewRows[index + 1].getElementsByTagNameNS(ns, "tc")]
            .slice(1)
            .map(text);
          expect(overviewAmounts).toEqual(
            (withoutTax
              ? [ownTotals.netto]
              : [ownTotals.netto, ownTotals.umsatzsteuer, ownTotals.brutto]
            ).map(money),
          );
        }
        const invoiceRows = [...tables.at(-1).getElementsByTagNameNS(ns, "tr")];
        expect(invoiceRows).toHaveLength(withoutTax ? 1 : 3);
        expect(text(invoiceRows.at(-1))).toContain(money(result.summen.brutto));
      } else {
        expect(text(doc)).not.toContain("Gesamtrechnung");
      }
      expect(result).toEqual(before);
      if (process.env.DOCX_QA_DIR && showGrandTotal && selection === "all") {
        await fs.mkdir(process.env.DOCX_QA_DIR, { recursive: true });
        await fs.writeFile(
          path.join(
            process.env.DOCX_QA_DIR,
            withoutTax ? "ohne-umsatzsteuer.docx" : "mit-umsatzsteuer.docx",
          ),
          new Uint8Array(bytes),
        );
      }
    },
  );
  it("omits the overall invoice by default for multiple complexes", async () => {
    const result = bill(samples, null, "2025-06-01");
    const { doc } = await unpack(await billingExport(result, "docx"));
    expect(doc.getElementsByTagNameNS(ns, "tbl")).toHaveLength(result.komplexe.length + 1);
    expect(documentPages(doc)).toHaveLength(result.komplexe.length + 1);
    expect(text(doc)).toContain("Anlage zu Nr. 7001");
    expect(text(doc)).not.toContain("Gesamtrechnung");
  });
  it.each([false, true])(
    "omits the invoice for an empty selection (summary=%s)",
    async (showGrandTotal) => {
      const result = bill(samples, [], "2025-06-01");
      const { doc } = await unpack(await billingExport(result, "docx", { showGrandTotal }));
      expect(doc.getElementsByTagNameNS(ns, "tbl")).toHaveLength(0);
      expect(doc.getElementsByTagNameNS(ns, "pageBreakBefore")).toHaveLength(0);
      expect(text(doc)).toContain("Gebührenberechnung");
      expect(text(doc)).not.toContain("Gesamtrechnung");
      expect(text(doc)).not.toContain("0,00");
    },
  );
  it("honors selection, font and VV-first column order without losing special characters", async () => {
    const entries = structuredClone(samples);
    entries[0].meta.mandant.name = "Müller & Söhne <Test>";
    const result = bill(entries, [entries[0].META.id], "2025-06-01");
    const { doc, zip } = await unpack(
      await billingExport(result, "docx", {
        columnOrder: "vv-first",
        fontFamily: "Calibri",
        fontSize: 12,
      }),
    );
    const tables = doc.getElementsByTagNameNS(ns, "tbl");
    expect(tables).toHaveLength(1);
    const header = tables[0].getElementsByTagNameNS(ns, "tr")[0];
    expect(text(header.getElementsByTagNameNS(ns, "tc")[0])).toBe("Nr. VV RVG");
    expect(text(doc)).toContain("Müller & Söhne <Test>");
    expect(text(doc)).not.toContain("Hauptverhandlungstermin");
    const styles = await zip.file("word/styles.xml").async("string");
    expect(styles).toContain('w:ascii="Calibri"');
    expect(styles).toContain('w:sz w:val="24"');
  });
});
