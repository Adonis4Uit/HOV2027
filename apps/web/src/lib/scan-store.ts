/**
 * The last self scan is kept on the phone for one person only: the key carries the account (or the simulated
 * profile), so a test account, a simulated profile or someone else signing in on the same phone never sees it.
 * The old shared keys ("hov.app.self", "hov.app.self2") belonged to whoever scanned last and are dropped.
 */
type Base = "hov.app.self" | "hov.app.self2";

export const scanOwner = (uid?: string | null, persona?: string | null) => (persona ? `p:${persona}` : uid || "guest");

function dropLegacy() {
  try {
    localStorage.removeItem("hov.app.self");
    localStorage.removeItem("hov.app.self2");
  } catch { /* storage blocked */ }
}

export function readScan<T>(base: Base, owner: string): T | null {
  dropLegacy();
  try {
    return JSON.parse(localStorage.getItem(`${base}:${owner}`) ?? "null") as T | null;
  } catch {
    return null;
  }
}
export function writeScan(base: Base, owner: string, value: unknown) {
  try {
    localStorage.setItem(`${base}:${owner}`, JSON.stringify(value));
  } catch { /* storage blocked */ }
}
export function clearScan(base: Base, owner: string) {
  try {
    localStorage.removeItem(`${base}:${owner}`);
  } catch { /* storage blocked */ }
}
