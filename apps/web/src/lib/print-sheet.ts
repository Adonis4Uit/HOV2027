/** Prints a small sheet made on the spot (a note, a card, a voucher): black on white, nothing of the page around it. The text must arrive already escaped. */
export function printSheet(html: string, css = "") {
  const f = document.createElement("iframe");
  f.setAttribute("aria-hidden", "true"); f.tabIndex = -1; f.style.cssText = "position:fixed;left:-9999px;top:0;width:800px;height:1100px;border:0";
  f.srcdoc = `<!doctype html><html lang="${document.documentElement.lang}"><meta charset="utf-8"><title>House of Venus</title><style>@page{margin:14mm}*{box-sizing:border-box}body{margin:0;color:#111;background:#fff;font-family:Georgia,"Times New Roman",serif}p,h1,h2,h3{margin:0}img{max-width:100%}${css}</style><body>${html}</body></html>`;
  f.onload = () => {
    const w = f.contentWindow; if (!w) return f.remove();
    const end = () => setTimeout(() => f.remove(), 500);
    w.addEventListener("afterprint", end); setTimeout(end, 120_000);
    const imgs = [...w.document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
    void Promise.race([Promise.all(imgs), new Promise((r) => setTimeout(r, 4000))]).then(() => { w.focus(); w.print(); });
  };
  document.body.appendChild(f);
}
/** Text for the sheet. */
export const escSheet = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
