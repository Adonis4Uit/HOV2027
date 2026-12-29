/** H48 (N102): the size of the text chosen for one page, remembered by this device. It wins over the general one of «Reading comfort». Client-safe. */
export const PAGE_SIZE_KEY = "hov.pagesize", SIZES = [0, 1, 2, 3] as const;
export type PageSize = (typeof SIZES)[number];
/** Without the language: the same page in another language keeps the size. */
export const sizePath = (p: string) => p.replace(/^\/(pl|en|it)(?=\/|$)/, "").replace(/\/+$/, "") || "/";
export const readSizes = (): Record<string, PageSize> => { try { const x = JSON.parse(localStorage.getItem(PAGE_SIZE_KEY) ?? "{}"); return x && typeof x === "object" ? x : {}; } catch { return {}; } };
export function keepSize(path: string, s: PageSize) {
  const all = readSizes(), k = sizePath(path); delete all[k];
  const next = Object.fromEntries([...Object.entries(all), ...(s ? [[k, s] as const] : [])].slice(-60));
  try { if (Object.keys(next).length) localStorage.setItem(PAGE_SIZE_KEY, JSON.stringify(next)); else localStorage.removeItem(PAGE_SIZE_KEY); } catch { /* storage blocked */ }
  wearSize(path);
}
export function wearSize(path: string) { const s = readSizes()[sizePath(path)], h = document.documentElement; if (s) h.setAttribute("data-page-text", String(s)); else h.removeAttribute("data-page-text"); }
