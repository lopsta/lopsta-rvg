import { createPresentationModel, exportHtml } from "@lopsta/rvg";

/** The package owns all complex and invoice presentation, including tax-free totals. */
export function billingPresentation(result) {
  return createPresentationModel(result);
}

/** Renders the selected package result without rewriting its document markup. */
export function billingHtml(result, options) {
  return exportHtml(result, options);
}
