import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  HeightRule,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from "docx";
import { billingHtml } from "./presentation.js";

export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const borders = Object.fromEntries(
  ["top", "bottom", "left", "right", "insideHorizontal", "insideVertical"].map((side) => [
    side,
    noBorder,
  ]),
);
const line = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const pageWidth = 10206;

/** Converts only the app's generated billing markup to editable Word content. */
export async function billingDocx(result, options = {}) {
  // Reuse the document presentation so metadata, selected positions and tax handling stay identical.
  const html = new DOMParser().parseFromString(billingHtml(result, options), "text/html");
  const font = (options.fontFamily || "Arial")
    .split(",")[0]
    .trim()
    .replace(/^['"]|['"]$/g, "");
  const size = (options.fontSize ?? 10) * 2;
  const children = [];
  function runs(element, style = {}) {
    const output = [];
    function walk(node) {
      if (node.nodeType === 3) {
        if (node.textContent) output.push(new TextRun({ text: node.textContent, ...style }));
        return;
      }
      if (node.nodeName === "BR") {
        output.push(new TextRun({ break: 1 }));
        return;
      }
      if (node.nodeName === "DIV" && output.length) output.push(new TextRun({ break: 1 }));
      for (const child of node.childNodes) walk(child);
    }
    walk(element);
    return output;
  }
  function paragraph(text, props = {}) {
    return new Paragraph({
      spacing: { after: 40 },
      children: [new TextRun({ text })],
      ...props,
    });
  }
  function table(
    element,
    percentages = options.columnWidths ?? { text: 60, quantity: 15, vv: 15, amount: 10 },
  ) {
    const columns = [...element.querySelectorAll("col")];
    const widths = columns.length
      ? columns.map((col) => Math.round((pageWidth * percentages[col.className]) / 100))
      : Array.from({ length: element.rows[0].cells.length }, () =>
          Math.floor(pageWidth / element.rows[0].cells.length),
        );
    const rows = [...element.rows].map((row) => {
      const header = row.parentElement.tagName === "THEAD";
      const group = row.classList.contains("category-heading");
      const subtotal = row.classList.contains("category-subtotal");
      const total = row.classList.contains("brutto");
      const net = row.classList.contains("netto");
      const tax = row.classList.contains("umsatzsteuer");
      const spacer = row.getAttribute("aria-hidden") === "true";
      let column = 0;
      return new TableRow({
        tableHeader: header || undefined,
        cantSplit: true,
        ...(spacer ? { height: { value: size * 15, rule: HeightRule.ATLEAST } } : {}),
        children: [...row.cells].map((cell) => {
          const span = cell.colSpan || 1;
          const width = widths.slice(column, column + span).reduce((sum, value) => sum + value, 0);
          column += span;
          const amount = cell.classList.contains("amount") || (subtotal && cell.tagName === "TD");
          return new TableCell({
            columnSpan: span,
            width: { size: width, type: WidthType.DXA },
            borders: { ...borders, ...(subtotal || total ? { top: line } : {}) },
            margins: { top: 0, bottom: 0, left: 0, right: column === widths.length ? 0 : 80 },
            children: [
              new Paragraph({
                alignment:
                  amount || cell.classList.contains("quantity")
                    ? AlignmentType.RIGHT
                    : AlignmentType.LEFT,
                keepNext: header || group || net || tax || spacer,
                spacing: { before: group ? 160 : net ? size * 15 : 0, after: spacer ? 0 : 35 },
                children: runs(cell, {
                  bold: group || total,
                  italics: header || subtotal,
                  color: header || subtotal ? "666666" : "000000",
                  size: header || subtotal ? Math.round(size * 0.8) : size,
                  ...(amount && (subtotal || total)
                    ? { underline: { type: total ? UnderlineType.DOUBLE : UnderlineType.SINGLE } }
                    : {}),
                }),
              }),
            ],
          });
        }),
      });
    });
    return new Table({
      width: { size: pageWidth, type: WidthType.DXA },
      columnWidths: widths,
      layout: TableLayoutType.FIXED,
      borders,
      rows,
    });
  }
  function invoiceTotals(element) {
    children.push(
      paragraph(element.querySelector("h2").textContent, {
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 300, after: 100 },
        keepNext: true,
      }),
    );
    const lines = [...element.querySelectorAll(":scope > div")];
    children.push(
      new Table({
        width: { size: pageWidth, type: WidthType.DXA },
        columnWidths: [pageWidth - 2000, 2000],
        layout: TableLayoutType.FIXED,
        borders,
        rows: lines.map(
          (row, index) =>
            new TableRow({
              cantSplit: true,
              children: [...row.children].map(
                (cell, cellIndex) =>
                  new TableCell({
                    width: { size: cellIndex ? 2000 : pageWidth - 2000, type: WidthType.DXA },
                    borders,
                    margins: { top: 40, bottom: 40, left: 0, right: 0 },
                    children: [
                      new Paragraph({
                        alignment: cellIndex ? AlignmentType.RIGHT : AlignmentType.LEFT,
                        keepNext: index < lines.length - 1,
                        children: runs(cell, { bold: index === lines.length - 1 }),
                      }),
                    ],
                  }),
              ),
            }),
        ),
      }),
    );
  }
  function sectionHeader(header, pageBreakBefore) {
    for (const element of header.children) {
      if (element.tagName === "H1") {
        children.push(
          paragraph(element.textContent, {
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
            pageBreakBefore: pageBreakBefore || undefined,
            keepNext: true,
            spacing: { after: 280 },
          }),
        );
      } else if (element.tagName === "H2") {
        children.push(
          paragraph(element.textContent, {
            heading: HeadingLevel.HEADING_2,
            keepNext: true,
            spacing: { before: 220, after: 70 },
          }),
        );
      } else if (element.classList.contains("case-meta")) {
        for (const row of element.children) {
          children.push(
            paragraph([...row.children].map((cell) => cell.textContent).join(" "), {
              keepNext: true,
            }),
          );
        }
      } else if (element.classList.contains("entry-meta")) {
        for (const row of element.children)
          children.push(paragraph(row.textContent, { keepNext: true }));
      } else {
        children.push(paragraph(element.textContent, { keepNext: true }));
      }
    }
  }
  const sections = [
    ...html.querySelectorAll("main > section.complex, main > section.invoice-summary"),
  ];
  sections.forEach((section, index) => {
    sectionHeader(section.querySelector("header"), index > 0);
    if (section.classList.contains("complex")) {
      children.push(table(section.querySelector(".complex-table")));
    } else {
      const overview = section.querySelector(".invoice-overview");
      children.push(
        table(
          overview,
          overview.rows[0].cells.length === 2 ? { text: 75, amount: 25 } : { text: 55, amount: 15 },
        ),
      );
      invoiceTotals(section.querySelector(".invoice-totals"));
    }
  });
  if (!sections.length) {
    children.push(
      paragraph(html.querySelector("main h1").textContent, { heading: HeadingLevel.TITLE }),
    );
    for (const element of html.querySelectorAll("main > p")) {
      children.push(paragraph(element.textContent));
    }
  }
  const appendix = html.querySelector(".postal-appendix");
  if (appendix) {
    children.push(
      paragraph(appendix.querySelector("h2").textContent, {
        heading: HeadingLevel.HEADING_2,
        pageBreakBefore: true,
        keepNext: true,
      }),
      table(appendix.querySelector("table")),
    );
  }
  const diagnostics = html.querySelector(".diagnostics");
  if (diagnostics) {
    children.push(paragraph("Diagnosen", { heading: HeadingLevel.HEADING_2, keepNext: true }));
    children.push(table(diagnostics.querySelector("table")));
  }
  const doc = new Document({
    creator: "Lopsta RVG",
    title: options.title || "Gebührenberechnung",
    language: "de-DE",
    styles: {
      default: {
        document: { run: { font, size, color: "000000" }, paragraph: { spacing: { after: 40 } } },
        title: { run: { font, size: Math.round(size * 1.25), color: "000000", bold: false } },
        heading2: { run: { font, size: Math.round(size * 1.1), color: "000000", bold: true } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 907, bottom: 907, left: 850, right: 850 },
          },
        },
        children,
      },
    ],
  });
  return Packer.toArrayBuffer(doc);
}
