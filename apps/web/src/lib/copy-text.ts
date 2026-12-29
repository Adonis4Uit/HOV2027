/** Copies a text, also where the browser does not give the clipboard to the page. */
export async function copyText(s: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(s); return true; } catch { /* the old way below */ }
  const t = document.createElement("textarea"); t.value = s; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select();
  const ok = document.execCommand("copy"); t.remove(); return ok;
}
