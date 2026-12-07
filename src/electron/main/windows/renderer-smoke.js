/** Runs inside the renderer to verify the real bridge, response and rendered runtime information. */
export async function inspectRenderer(request, expected, timeoutMs = 10000) {
  const { window, document } = globalThis;
  if (typeof window.lopsta?.ipc?.invoke !== "function")
    throw new Error("E2E: IPC bridge unavailable");
  const response = await window.lopsta.ipc.invoke(request);
  if (response?.META?.STATUS !== "OK") throw new Error("E2E: runtime IPC request rejected");
  const info = response.PAYLOAD;
  if (
    info?.name !== expected.name ||
    info?.version !== expected.version ||
    info?.platform !== expected.platform
  ) {
    throw new Error("E2E: unexpected runtime IPC payload");
  }
  const deadline = Date.now() + timeoutMs;
  do {
    const main = document.querySelector("main");
    const confirm = [...(main?.querySelectorAll("button") ?? [])].find(
      (button) => button.textContent === "Lizenz annehmen und fortfahren",
    );
    if (confirm) {
      if (!expected.testProfile)
        throw new Error("E2E: dedicated test profile required for acknowledgment");
      const checkbox = main.querySelector('input[type="checkbox"]');
      if (!checkbox.checked && !checkbox.disabled) checkbox.click();
      else if (!confirm.disabled) confirm.click();
      await new Promise((resolve) => setTimeout(resolve, 100));
      continue;
    }
    const tabs = main?.querySelector('[aria-label="Arbeitsansichten"]');

    if (
      main?.querySelector("h1")?.textContent &&
      tabs?.querySelectorAll('[role="tab"]').length === 3 &&
      main?.textContent.includes("Zuletzt gespeichert")
    ) {
      const inputTab = [...tabs.querySelectorAll('[role="tab"]')].find(
        (tab) => tab.textContent === "Erfassung",
      );
      inputTab.click();
      let entryPreviewVerified = false;
      while (Date.now() < deadline) {
        const preview = document.querySelector('[aria-label="Gebührenvorschau"]');
        const section = preview?.querySelector("section[data-complex-id]");
        if (section) {
          const categories = [...section.querySelectorAll("tbody[data-category]")].map(
            (node) => node.dataset.category,
          );
          if (JSON.stringify(categories) !== JSON.stringify(["gebuehren", "auslagen"]))
            throw new Error("E2E: procedure complex has incorrect categories");
          if (
            section.querySelectorAll("[data-subtotal]").length !== 2 ||
            section.querySelectorAll("[data-total]").length !== 3
          )
            throw new Error("E2E: duplicated or missing complex totals");
          entryPreviewVerified = true;
          break;
        }
        if (document.body.textContent.includes("Unexpected Application Error!"))
          throw new Error("E2E: entry preview crashed");
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (!entryPreviewVerified) throw new Error("E2E: procedure preview did not render");
      const calculationTab = [...tabs.querySelectorAll('[role="tab"]')].find(
        (tab) => tab.textContent === "Gebührenberechnung",
      );
      calculationTab.click();
      let invoiceEnabled = false;
      while (Date.now() < deadline) {
        const filters = document.querySelector('aside[aria-label="Filter"]');
        const totals = document.querySelector('[aria-label="Abrechnungssummen"]');
        if (!invoiceEnabled && filters) {
          if (totals) throw new Error("E2E: invoice summary must be disabled initially");
          const label = [...filters.querySelectorAll("label")].find(
            (item) => item.textContent === "Gesamtsumme anzeigen",
          );
          if (!label) throw new Error("E2E: missing grand total filter");
          label.querySelector("input").click();
          invoiceEnabled = true;
        }
        if (invoiceEnabled && totals?.querySelector('[data-total="brutto"]')) {
          const documentButton = [...document.querySelectorAll("button")].find(
            (button) => button.textContent === "Dokument",
          );
          documentButton.click();
          while (Date.now() < deadline) {
            const preview = document.querySelector('iframe[title="A4-Dokumentvorschau"]');
            if (
              preview?.srcdoc.includes('<section class="invoice-summary"') &&
              preview.getAttribute("sandbox") === "allow-same-origin" &&
              preview.contentDocument?.querySelector("section.invoice-summary") &&
              preview.clientHeight >= preview.contentDocument.body.getBoundingClientRect().height
            ) {
              const exported = new window.DOMParser().parseFromString(preview.srcdoc, "text/html");
              const appointments = [...exported.querySelectorAll("section.complex")].filter(
                (complex) => complex.querySelector("h2")?.textContent.startsWith("Termin vom "),
              );
              if (appointments.length !== 2) throw new Error("E2E: expected two appointment pages");
              for (const complex of appointments) {
                if (
                  complex.querySelectorAll("tbody.category").length !== 3 ||
                  complex.querySelectorAll(".complex-total.brutto").length !== 1 ||
                  [...complex.querySelectorAll("tr[data-source-id]")].some(
                    (row) => row.dataset.sourceId !== complex.dataset.complexId,
                  )
                )
                  throw new Error("E2E: appointment must have its own A4 complex and one total");
              }
              const invoice = exported.querySelector("section.invoice-summary");
              if (
                !invoice ||
                !invoice.previousElementSibling?.matches("section.complex") ||
                exported.querySelector("section.complex .invoice-totals")
              )
                throw new Error("E2E: invoice summary must have its own page after the complexes");
              if (!preview.srcdoc.includes(".text { width: 60%"))
                throw new Error("E2E: package column widths overridden");
              if (
                !preview.srcdoc.includes(
                  ".complex + .complex, .invoice-summary { break-before: page;",
                )
              )
                throw new Error("E2E: missing page break between complexes");
              const page = preview.contentDocument.documentElement;
              const scroller = preview.parentElement;
              if (page.scrollHeight > page.clientHeight || page.scrollWidth > page.clientWidth)
                throw new Error("E2E: document preview has internal overflow");
              if (scroller.scrollHeight <= scroller.clientHeight)
                throw new Error("E2E: document must scroll in its outer container");
              scroller.scrollTop = scroller.scrollHeight;
              const lastPage = preview.contentDocument.querySelector(
                "main > .preview-page:last-child",
              );
              const lastPageBottom =
                preview.getBoundingClientRect().top + lastPage.getBoundingClientRect().bottom;
              if (lastPageBottom > scroller.getBoundingClientRect().bottom)
                throw new Error("E2E: last document page is not reachable by outer scrolling");
              const fullHeight = preview.clientHeight;
              const totalLabel = [...filters.querySelectorAll("label")].find(
                (item) => item.textContent === "Gesamtsumme anzeigen",
              );
              totalLabel.querySelector("input").click();
              while (Date.now() < deadline) {
                if (
                  !preview.contentDocument?.querySelector("section.invoice-summary") &&
                  preview.clientHeight < fullHeight &&
                  preview.clientHeight >=
                    preview.contentDocument.body.getBoundingClientRect().height
                )
                  return info;
                await new Promise((resolve) => setTimeout(resolve, 100));
              }
              throw new Error("E2E: document preview did not shrink after removing the total page");
            }
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      throw new Error("E2E: billing totals or A4 document did not render");
    }
    const alert = main?.querySelector('[role="alert"]');
    if (alert) throw new Error("E2E: " + alert.textContent);
    await new Promise((resolve) => setTimeout(resolve, 100));
  } while (Date.now() < deadline);
  throw new Error("E2E: application UI or runtime information did not render");
}
