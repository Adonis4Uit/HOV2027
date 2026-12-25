/**
 * How much to read (D40, switch «readLevel»): in short · as it is · everything. One choice for the site and the HOV APP, kept in this
 * browser («hov.level»). And «easy reading» (D46, switch «easyReading»): one touch sets larger type, more space, no movement and the
 * short level on both; a second touch puts back what was there before («hov.easy» keeps it).
 */
export type Level = "" | "short" | "full";
const LEVEL = "hov.level", EASY = "hov.easy", SITE = "hov.comfort", APP = "hov.app.a11y";
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const json = (s: string | null): Record<string, unknown> => { try { const v: unknown = JSON.parse(s ?? "{}"); return v && typeof v === "object" ? (v as Record<string, unknown>) : {}; } catch { return {}; } };

export const readLevel = (): Level => { const v = get(LEVEL); return v === "short" || v === "full" ? v : ""; };
export function saveLevel(l: Level) { set(LEVEL, l || null); window.dispatchEvent(new Event("hov:level")); }

export const isEasy = () => get(EASY) !== null;
/** The page is loaded again: that is the only way to switch every movement off (and on). */
export function setEasy(on: boolean) {
  if (on) {
    set(EASY, JSON.stringify({ site: get(SITE), app: get(APP), level: get(LEVEL) }));
    set(SITE, JSON.stringify({ ...json(get(SITE)), size: 2, motion: true, spacing: true, links: true }));
    set(APP, JSON.stringify({ contrast: false, ...json(get(APP)), text: "xl", motion: false }));
    set(LEVEL, "short");
  } else {
    const was = json(get(EASY)), back = (v: unknown) => (typeof v === "string" ? v : null);
    set(SITE, back(was.site)); set(APP, back(was.app)); set(LEVEL, back(was.level)); set(EASY, null);
  }
  window.location.reload();
}

/** Where long texts are there to be read. Never shop, bag, orders, legal pages or forms: there every word has to be in sight. */
export const LEVEL_PAGES = /^\/(astrology|numerology|matrix|tarot|venus|portrait|energies|energy|sun-rising|angel|calculator|readings|journal|twin|goddesses|hovapp)(\/|$)/;
export const LEVEL_NOT = /^\/hovapp\/(admin|me|login|buy|saved|shop|orders)(\/|$)/;
