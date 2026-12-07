import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { createPresentationModel, exportHtml } from "@lopsta/rvg";
import { BillingRows } from "../../src/renderer/features/billing/components/BillingRows.jsx";
import {
  bill,
  newEntry,
  billingExport,
  money,
} from "../../src/renderer/features/billing/model/rvg.js";

afterEach(cleanup);

function fixture(caseType = "101") {
  const procedure = newEntry({}, "002", caseType);
  procedure.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-01T09:00", ende: "2026-09-30T18:00" };
  procedure.PAYLOAD.DETAILS.auslagen = { "post-telekommunikation": [{ art: "post", betrag: 4.5 }] };
  const base = newEntry({}, "001", caseType);
  delete base.PAYLOAD.CORE.leistungszeit;
  base.PAYLOAD.CORE["context-ref"] = procedure.META.id;
  const appointment = newEntry({}, "hearing", caseType);
  appointment.PAYLOAD.CORE["context-ref"] = procedure.META.id;
  appointment.PAYLOAD.CORE.leistungszeit = { beginn: "2026-09-02T09:00", ende: "2026-09-02T10:00" };
  appointment.PAYLOAD.DETAILS.fahrtkosten = {
    kfz: [{ km: 10 }, { km: 10 }],
    "andere-verkehrsmittel": [],
    parkkosten: [],
    "sonstige-auslagen-geschaeftsreise": [],
  };
  appointment.PAYLOAD.DETAILS.abwesenheit = { von: "2026-09-02T08:00", bis: "2026-09-02T12:00" };
  if (caseType === "102") {
    procedure.PAYLOAD.DETAILS.geldbusse = { bemessungsbetrag: 120, grundlage: "001" };
    appointment.PAYLOAD.DETAILS.geldbusse = { bemessungsbetrag: 120, grundlage: "001" };
  }
  for (const entry of [procedure, appointment]) {
    entry.PAYLOAD.CORE["type-of-stage"] = "002";
    if (caseType === "101") entry.PAYLOAD.CORE.forum = "001";
  }
  const entries = [base, procedure, appointment];
  return { procedure, base, appointment, entries, result: bill(entries, null, "2025-06-01") };
}

describe("RVG 0.1.6 presentation in the app", () => {
  it.each([
    ["101", false],
    ["101", true],
    ["102", false],
    ["102", true],
  ])(
    "labels single activities in preview and exports (case=%s, context=%s)",
    (caseType, context) => {
      const { procedure } = fixture(caseType);
      const single = newEntry({}, "004", caseType);
      single.PAYLOAD.DETAILS["type-of-single-activity"] = caseType === "101" ? "104" : "003";
      if (context) {
        single.PAYLOAD.CORE["context-ref"] = procedure.META.id;
        single.PAYLOAD.CORE["type-of-stage"] = "002";
      }
      const result = bill(context ? [procedure, single] : [single], [single.META.id], "2025-06-01");
      const before = structuredClone(result);
      if (context) expect(result.eintraege[0].verfahrenskontext.stage).toBe("002");
      const model = createPresentationModel(result);
      expect(model.komplexe[0].heading).toBe("Einzeltätigkeit");
      expect(model.komplexe[0].sections[0].heading).toBe("Einzeltätigkeit");
      const { rerender } = render(<BillingRows result={result} compact />);
      expect(screen.getByRole("table", { name: "Einzeltätigkeit Positionen" })).toBeInTheDocument();
      rerender(<BillingRows result={result} document showGrandTotal />);
      const html = screen.getByTitle("A4-Dokumentvorschau").getAttribute("srcdoc");
      expect(html).toBe(
        billingExport(result, "html", { layout: "a4-complex", showGrandTotal: true }),
      );
      for (const content of [html, billingExport(result, "html", { showGrandTotal: true })]) {
        const doc = new DOMParser().parseFromString(content, "text/html");
        expect(doc.querySelector("section.complex h2").textContent).toBe("Einzeltätigkeit");
        expect(doc.querySelector(".invoice-overview tbody th").textContent).toBe("Einzeltätigkeit");
        expect(doc.body.textContent).not.toMatch(
          /Verfahrenskomplex|Eintragskomplex|Erster Rechtszug/,
        );
      }
      expect(result).toEqual(before);
    },
  );
  it.each([
    ["101", "438,00 €", "442,50 €", "330,00 €", "368,40 €"],
    ["102", "312,00 €", "316,50 €", "306,00 €", "344,40 €"],
  ])("groups costs and shows each subtotal once for %s", (caseType, fee, net, termFee, termNet) => {
    const { result, procedure, appointment } = fixture(caseType);
    const before = structuredClone(result);
    const model = createPresentationModel(result);
    expect(model.version).toBe("0-1-6");
    const { container } = render(<BillingRows result={result} />);
    const procedureTable = container.querySelector(`[data-complex-id="${procedure.META.id}"]`);
    const termTable = container.querySelector(`[data-complex-id="${appointment.META.id}"]`);
    const amount = (table, selector) =>
      table
        .querySelector(selector)
        .querySelector("td:last-child")
        .textContent.replaceAll("\u00a0", " ");
    expect(amount(procedureTable, '[data-subtotal="gebuehren"]')).toBe(fee);
    expect(amount(procedureTable, '[data-subtotal="auslagen"]')).toBe("4,50 €");
    expect(amount(procedureTable, '[data-total="netto"]')).toBe(net);
    expect(amount(termTable, '[data-subtotal="gebuehren"]')).toBe(termFee);
    expect(amount(termTable, '[data-subtotal="fahrtkosten"]')).toBe("8,40 €");
    expect(amount(termTable, '[data-subtotal="tagegeld"]')).toBe("30,00 €");
    expect(amount(termTable, '[data-total="netto"]')).toBe(termNet);
    expect(procedureTable.querySelectorAll("[data-subtotal]")).toHaveLength(2);
    expect(termTable.querySelectorAll("[data-subtotal]")).toHaveLength(3);
    expect(procedureTable.textContent).not.toMatch(/Fahrtkosten|Tagegelder/);
    for (const complex of model.komplexe) {
      const table = container.querySelector(`[data-complex-id="${complex.id}"]`);
      expect(table.querySelectorAll("[data-total]")).toHaveLength(3);
      for (const row of complex.summary.rows)
        expect(amount(table, `[data-total="${row.id}"]`)).toBe(
          row.betragText.replaceAll("\u00a0", " "),
        );
      expect(table.querySelectorAll("tr[data-source-id]")).toHaveLength(
        complex.groups.flatMap((g) => g.rows).length,
      );
    }
    expect(container.querySelectorAll('[data-summary-scope="entry"]')).toHaveLength(0);
    expect(screen.queryByLabelText("Abrechnungssummen")).not.toBeInTheDocument();
    expect(result).toEqual(before);
  });
  for (const compact of [false, true]) {
    it(`selects a complete complex from either its base fee or procedure (compact=${compact})`, () => {
      const { result, procedure, base } = fixture();
      const { rerender, container } = render(
        <BillingRows
          result={result}
          sourceId={procedure.META.id}
          compact={compact}
          showGrandTotal
        />,
      );
      expect(screen.getAllByRole("table", { name: / Positionen$/ })).toHaveLength(1);
      expect(
        screen.getByRole("table", { name: "Einzelnachweis für Post und Telekommunikation" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Grundgebühr")).toBeInTheDocument();
      expect(screen.queryByText(/Fahrtkosten|Tagegelder/)).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Abrechnungssummen")).not.toBeInTheDocument();
      expect(container.querySelectorAll('[data-total="brutto"]')).toHaveLength(1);
      const text = container.textContent;
      rerender(
        <BillingRows result={result} sourceId={base.META.id} compact={compact} showGrandTotal />,
      );
      expect(container.textContent).toBe(text);
    });
  }
  it("omits zero categories and omits the duplicate invoice summary for one complex", () => {
    const { procedure } = fixture();
    delete procedure.PAYLOAD.DETAILS.auslagen;
    const { container } = render(<BillingRows result={bill([procedure], null, "2025-06-01")} />);
    expect(container.querySelector('[data-subtotal="auslagen"]')).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Abrechnungssummen")).not.toBeInTheDocument();
  });
  it("uses only selected entries, including a base fee whose procedure is excluded", () => {
    const { entries, base, procedure } = fixture();
    const result = bill(entries, [base.META.id], "2025-06-01");
    const { container, rerender } = render(<BillingRows result={result} />);
    expect(container.querySelectorAll("[data-subtotal]")).toHaveLength(1);
    expect(screen.getByText("Grundgebühr")).toBeInTheDocument();
    expect(screen.queryByText("Auslagen")).not.toBeInTheDocument();
    rerender(<BillingRows result={result} sourceId={procedure.META.id} />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
  it.each([false, true])("shows only the net total without VAT (compact=%s)", (compact) => {
    const { appointment } = fixture();
    delete appointment.PAYLOAD.DETAILS.fahrtkosten;
    delete appointment.PAYLOAD.DETAILS.abwesenheit;
    delete appointment.PAYLOAD.CORE["context-ref"];
    const result = bill([appointment], null, "2025-06-01", {
      modus: "steuerfrei",
      grund: "Testbefreiung",
    });
    const before = structuredClone(result);
    const { container, rerender } = render(<BillingRows result={result} compact={compact} />);
    for (const id of ["fahrtkosten", "tagegeld"])
      expect(container.querySelector(`[data-subtotal="${id}"]`)).not.toBeInTheDocument();
    expect(container.querySelectorAll("[data-total]")).toHaveLength(1);
    expect(container.querySelector('[data-total="brutto"]')).toHaveTextContent("Gesamtsumme");
    expect(container.querySelector('[data-total="brutto"] td:last-child').textContent).toBe(
      money(result.summen.netto),
    );
    expect(screen.queryByText(/Umsatzsteuer|Summe \(netto\)/)).not.toBeInTheDocument();
    rerender(<BillingRows result={result} document />);
    const html = screen.getByTitle("A4-Dokumentvorschau").getAttribute("srcdoc");
    expect(html).toBe(billingExport(result, "html", { layout: "a4-complex" }));
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelectorAll(".complex-total")).toHaveLength(1);
    expect(doc.querySelector(".complex-total .amount").textContent).toBe(
      money(result.summen.netto),
    );
    expect(doc.body.textContent).not.toMatch(/Umsatzsteuer|Summe \(netto\)/);
    expect(result).toEqual(before);
  });
  it.each([false, true])(
    "shows an optional invoice independently of complex totals (without VAT=%s)",
    (withoutTax) => {
      const { entries } = fixture();
      const result = bill(
        entries,
        null,
        "2025-06-01",
        withoutTax
          ? { modus: "steuerfrei", grund: "Ohne Umsatzsteuer" }
          : { modus: "steuerpflichtig", satz: 19 },
      );
      const before = structuredClone(result);
      const { container, rerender } = render(<BillingRows result={result} />);
      const complexText = () =>
        [...container.querySelectorAll("section[data-complex-id]")].map(
          (section) => section.textContent,
        );
      const originalText = complexText();
      expect(screen.queryByLabelText("Abrechnungssummen")).not.toBeInTheDocument();
      rerender(<BillingRows result={result} showGrandTotal />);
      expect(complexText()).toEqual(originalText);
      const invoice = screen.getByLabelText("Abrechnungssummen");
      expect(
        within(invoice).getByRole("table", { name: "Summen je Position" }),
      ).toBeInTheDocument();
      expect(invoice.querySelectorAll("[data-total]")).toHaveLength(withoutTax ? 1 : 3);
      expect(invoice.querySelector('[data-total="brutto"] td:last-child').textContent).toBe(
        money(result.summen.brutto),
      );
      rerender(<BillingRows result={result} document showGrandTotal />);
      const html = screen.getByTitle("A4-Dokumentvorschau").getAttribute("srcdoc");
      const doc = new DOMParser().parseFromString(html, "text/html");
      const summary = doc.querySelector("section.invoice-summary");
      expect(summary).not.toBeNull();
      expect(summary.previousElementSibling.matches("section.complex")).toBe(true);
      expect(doc.querySelectorAll("section.complex .invoice-totals")).toHaveLength(0);
      expect(summary.querySelectorAll(".invoice-totals > div")).toHaveLength(withoutTax ? 1 : 3);
      expect(html).toBe(
        billingExport(result, "html", { layout: "a4-complex", showGrandTotal: true }),
      );
      rerender(<BillingRows result={result} document />);
      const hidden = new DOMParser().parseFromString(
        screen.getByTitle("A4-Dokumentvorschau").getAttribute("srcdoc"),
        "text/html",
      );
      expect(hidden.querySelector("section.invoice-summary")).toBeNull();
      expect(hidden.querySelector(".invoice-totals")).toBeNull();
      expect(result).toEqual(before);
    },
  );
  it("allows a separate invoice for one complex and omits it for an empty selection", () => {
    const { procedure } = fixture();
    const result = bill([procedure], null, "2025-06-01");
    const { rerender } = render(<BillingRows result={result} showGrandTotal />);
    expect(screen.getByLabelText("Abrechnungssummen")).toBeInTheDocument();
    rerender(<BillingRows result={result} document showGrandTotal />);
    const doc = new DOMParser().parseFromString(
      screen.getByTitle("A4-Dokumentvorschau").getAttribute("srcdoc"),
      "text/html",
    );
    expect(doc.querySelectorAll("section.invoice-summary")).toHaveLength(1);
    rerender(<BillingRows result={bill([procedure], [], "2025-06-01")} document showGrandTotal />);
    expect(screen.queryByTitle("A4-Dokumentvorschau")).not.toBeInTheDocument();
    expect(screen.getByText("Keine Positionen zur Abrechnung ausgewählt.")).toBeInTheDocument();
  });
  it("gives appointments separate A4 sections and preserves the package's default widths", () => {
    const { entries, appointment } = fixture();
    const second = structuredClone(appointment);
    second.META.id = crypto.randomUUID();
    const result = bill([...entries, second], null, "2025-06-01");
    render(<BillingRows result={result} document />);
    const frame = screen.getByTitle("A4-Dokumentvorschau");
    expect(frame).toHaveAttribute("sandbox", "allow-same-origin");
    const html = frame.getAttribute("srcdoc");
    expect(html).toBe(exportHtml(result, { layout: "a4-complex" }));
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelectorAll("section.complex")).toHaveLength(3);
    for (const entry of [appointment, second]) {
      const complex = doc.querySelector(`[data-complex-id="${entry.META.id}"]`);
      expect(complex.querySelectorAll("tbody.category")).toHaveLength(3);
      expect(complex.querySelectorAll(".complex-total.brutto")).toHaveLength(1);
      expect(
        [...complex.querySelectorAll("tr[data-source-id]")].every(
          (row) => row.dataset.sourceId === entry.META.id,
        ),
      ).toBe(true);
    }
    expect(html).toContain(".text { width: 60%");
  });
});
