"use client";
/** Prints a finished page of its own (not the page on the screen): it is laid in a hidden frame, printed and taken away. */
export function printHtml(html: string) {
  const f = document.createElement("iframe"); f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden"; f.srcdoc = html;
  const away = () => window.setTimeout(() => f.remove(), 500);
  f.onload = () => { const w = f.contentWindow; if (!w) return f.remove(); w.addEventListener("afterprint", away); window.setTimeout(away, 120_000); void (w.document.fonts?.ready ?? Promise.resolve()).then(() => { w.focus(); w.print(); }); };
  document.body.append(f);
}
export const escHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
