import { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import { paginatePreview } from "./paginatePreview.js";

/** Keeps the package's page layout while the surrounding container owns scrolling. */
export function DocumentPreview({ html }) {
  const observerRef = useRef(null);

  useEffect(() => () => observerRef.current?.disconnect(), []);

  async function resizeDocument(event) {
    observerRef.current?.disconnect();
    const frame = event.currentTarget;
    const document = frame.contentDocument;
    if (!document?.body) return;

    await document.fonts?.ready;
    if (!frame.isConnected || frame.contentDocument !== document) return;
    paginatePreview(document);
    document.documentElement.style.overflow = "hidden";
    const resize = () => {
      // Measure the body, not the viewport: the preview must also shrink after edits.
      frame.style.height = `${Math.ceil(document.body.getBoundingClientRect().height)}px`;
    };
    resize();
    observerRef.current = new ResizeObserver(resize);
    observerRef.current.observe(document.body);
  }

  return (
    <Box
      component="iframe"
      title="A4-Dokumentvorschau"
      // Allow parent-side measurements while keeping scripts disabled in the document.
      sandbox="allow-same-origin"
      scrolling="no"
      srcDoc={html}
      onLoad={resizeDocument}
      sx={{
        display: "block",
        width: "210mm",
        minHeight: "297mm",
        mx: "auto",
        border: 0,
      }}
    />
  );
}
