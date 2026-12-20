/**
 * A page section → the Markdown subset of the house PDF engine (lib/pdf/markdown-pdf.ts).
 * Headings become ## / ###, paragraphs stay paragraphs, list items become «- », quotes «> ».
 * Skipped: images, buttons, forms, [data-pdf-skip], .print:hidden and anything hidden on screen.
 * Used by «PDF» buttons on long pages (readings, wardrobe) so the PDF always follows what the page shows.
 */
const SKIP = new Set(["IMG", "PICTURE", "SVG", "BUTTON", "FORM", "INPUT", "SELECT", "TEXTAREA", "VIDEO", "AUDIO", "CANVAS", "NOSCRIPT", "SCRIPT", "STYLE", "IFRAME", "NAV"]);
const clean = (s: string) => s.replace(/\s+/g, " ").trim();

export function domToMarkdown(root: Element, opts: { skipFirstH1?: boolean } = {}): string {
  const out: string[] = [];
  let h1Seen = false;
  const walk = (el: Element) => {
    if (SKIP.has(el.tagName)) return;
    if (el.hasAttribute("data-pdf-skip") || el.getAttribute("aria-hidden") === "true") return;
    const cls = typeof el.className === "string" ? el.className : "";
    if (/(^|\s)print:hidden(\s|$)/.test(cls)) return;
    if (el instanceof HTMLElement && getComputedStyle(el).display === "none") return; // not rendered
    const tag = el.tagName;
    const text = () => clean((el as HTMLElement).innerText ?? el.textContent ?? "");
    if (tag === "H1") { if (opts.skipFirstH1 && !h1Seen) { h1Seen = true; return; } const t = text(); if (t) out.push(`## ${t}`); return; }
    if (tag === "H2") { const t = text(); if (t) out.push(`## ${t}`); return; }
    if (tag === "H3" || tag === "H4" || tag === "SUMMARY") { const t = text(); if (t) out.push(`### ${t}`); return; }
    if (tag === "BLOCKQUOTE") { const t = text(); if (t) out.push(`> ${t}`); return; }
    if (tag === "UL" || tag === "OL") {
      const items = Array.from(el.children).filter((c) => c.tagName === "LI").map((li) => clean((li as HTMLElement).innerText ?? "")).filter(Boolean);
      if (items.length) out.push(items.map((t, i) => (tag === "OL" ? `${i + 1}. ${t}` : `- ${t}`)).join("\n"));
      return;
    }
    if (tag === "P" || tag === "DD" || tag === "DT" || tag === "FIGCAPTION") { const t = text(); if (t) out.push(t); return; }
    if (tag === "HR") { out.push("---"); return; }
    // A leaf block with text only (a div used as a paragraph).
    if (el.children.length === 0) { const t = text(); if (t) out.push(t); return; }
    Array.from(el.children).forEach(walk);
  };
  walk(root);
  // Drop repeated neighbours (the same label twice) and keep it readable.
  return out.filter((b, i) => b !== out[i - 1]).join("\n\n");
}
