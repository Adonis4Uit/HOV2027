/**
 * Prices are set in PLN. A euro price can be set as well; left empty, it is the PLN price at the
 * day's NBP rate (rounded like the database). Visitors outside Poland see euro until they choose.
 */
export type Currency = "PLN" | "EUR";
export const CUR_KEY = "hov-currency";
/** Country code set by the proxy from the host's geo headers, when the host sends one. */
export const GEO_COOKIE = "hov_cc";

/** The euro price: the one set by hand when there is one, else the PLN price at the rate. */
export function eurOf(pln: number, fix: number | null | undefined, rate: number): number {
  if (fix != null && Number(fix) > 0) return Number(fix);
  return Math.max(1, Math.round(pln / (rate || 4.3)));
}

/** The currency a visitor gets before choosing one: PLN in Poland, EUR elsewhere. */
export function guessCurrency(): Currency {
  try {
    const m = document.cookie.match(/(?:^|;\s*)hov_cc=([A-Z]{2})/);
    if (m) return m[1] === "PL" ? "PLN" : "EUR";
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === "Europe/Warsaw") return "PLN";
    if (tz) return "EUR";
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    return langs.some((l) => /^pl\b/i.test(l)) ? "PLN" : "EUR";
  } catch {
    return "PLN";
  }
}

/** The visitor's own choice, or the guess when they have not chosen (and the guess is switched on). */
export function startCurrency(geo: boolean): Currency {
  // From Google or Pinterest: the price shown there is the price shown here.
  try { const q = new URLSearchParams(window.location.search).get("currency"); if (q === "EUR" || q === "PLN") { if (!localStorage.getItem(CUR_KEY)) localStorage.setItem(CUR_KEY, q); return q; } } catch {}
  try {
    const c = localStorage.getItem(CUR_KEY);
    if (c === "EUR" || c === "PLN") return c;
  } catch {}
  return geo ? guessCurrency() : "PLN";
}

export function saveCurrency(c: Currency) {
  try {
    localStorage.setItem(CUR_KEY, c);
    window.dispatchEvent(new CustomEvent("hov-currency", { detail: c }));
  } catch {}
}
