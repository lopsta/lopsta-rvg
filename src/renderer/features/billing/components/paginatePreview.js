/** Lay out the export's sections on paper while retaining real, selectable table rows. */
export function paginatePreview(doc) {
  const main = doc.querySelector("main");
  if (!main) return;

  const style = doc.createElement("style");
  style.textContent = `
    html, body { background: transparent; }
    body { width: 210mm; padding: 0; }
    main { display: grid; gap: 16px; }
    main > section.preview-page:is(.complex, .invoice-summary, .diagnostics), main > .preview-page {
      margin: 0; padding: 8mm; min-height: 297mm; background: white;
      border: 0; box-shadow: inset 0 0 0 1px #0002;
    }
  `;
  doc.head.append(style);

  for (const section of Array.from(main.children)) {
    section.classList.add("preview-page");
    if (section.tagName !== "SECTION") continue;
    // A blank sheet gives the browser's exact conversion from millimetres to pixels.
    const blocks = Array.from(section.children);
    section.replaceChildren();
    const sheetHeight = section.getBoundingClientRect().height;
    let page = section;
    function nextPage() {
      const next = section.cloneNode(false);
      page.after(next);
      page = next;
    }
    function overflows() {
      return page.getBoundingClientRect().height > sheetHeight + 0.5;
    }
    for (const block of blocks) {
      page.append(block);
      if (!overflows()) continue;
      if (block.tagName !== "TABLE") {
        if (page.children.length > 1) {
          nextPage();
          page.append(block);
        }
        continue;
      }
      const bodies = Array.from(block.tBodies);
      for (const body of bodies) body.remove();
      const tableHead = block.cloneNode(true);
      let table = block;
      for (const body of bodies) {
        // Keep totals together and repeat column headings on continuation sheets.
        const rows = Array.from(body.rows);
        const groups = body.classList.contains("complex-summary-block")
          ? [rows]
          : rows.map((row) => [row]);
        if (groups[0]?.[0]?.classList.contains("category-heading") && groups.length > 1) {
          groups[0].push(...groups.splice(1, 1)[0]);
        }
        let target = body.cloneNode(false);
        table.append(target);
        for (const group of groups) {
          target.append(...group);
          if (!overflows()) continue;
          // A single oversized group can grow its sheet without losing content.
          if (
            page.children.length === 1 &&
            table.querySelectorAll("tbody tr").length === group.length
          )
            continue;
          nextPage();
          const previous = table;
          table = tableHead.cloneNode(true);
          target = body.cloneNode(false);
          page.append(table);
          table.append(target);
          target.append(...group);
          if (!previous.querySelector("tbody tr")) previous.remove();
        }
      }
    }
  }
}
