/** The people of the pages «The Matrix of the family» and «The numbers of the family»: names and dates stay in this browser (localStorage «hov.family»), never sent. */
export type Person = { id: string; name: string; date: string };
const KEY = "hov.family";
export const FAMILY_MAX = 6;
export const okPersonDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && Number(d.slice(0, 4)) >= 1850;
export const loadFamily = (): Person[] => { try { const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(x) ? (x as Person[]).filter((p) => p && typeof p.name === "string" && okPersonDate(String(p.date))).slice(0, FAMILY_MAX) : []; } catch { return []; } };
export const saveFamily = (l: Person[]) => { try { if (l.length) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY); } catch { /* private mode */ } };
export const FAMILY_TONES = ["#C9A46A", "#D98CA0", "#7FA8C9", "#8FB58A", "#B79AD1", "#E08A5B"];
