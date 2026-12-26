"use client";
import type { PdfOptions } from "./markdown-pdf";

/**
 * Make a PDF in the browser and save it (or open it): the engine and its fonts load only when needed.
 * For AI texts, reports, admin exports and any document a visitor can download.
 */
/** `open`: true = a new tab; a window opened at the tap (so the browser does not block it) = the PDF goes there. */
export async function downloadPdf(o: PdfOptions & { file: string; open?: boolean | Window | null }) {
  const { markdownPdf } = await import("./markdown-pdf");
  const bytes = await markdownPdf(o);
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  if (o.open && typeof o.open === "object") o.open.location.href = url;
  else if (o.open) window.open(url, "_blank", "noopener");
  else {
    const a = document.createElement("a");
    a.href = url;
    a.download = o.file.endsWith(".pdf") ? o.file : `${o.file}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** The same text as a plain .txt or .md file. */
export function downloadText(text: string, file: string, type: "txt" | "md" = "txt") {
  const url = URL.createObjectURL(new Blob([text], { type: type === "md" ? "text/markdown" : "text/plain" }));
  const a = document.createElement("a");
  a.href = url; a.download = file.endsWith(`.${type}`) ? file : `${file}.${type}`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Any small file made in the browser (a calendar, a picture). */
export function saveBlob(blob: Blob, file: string) {
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
