/**
 * From the dashboard to a page of the site and back, in the same window (owner, 22/12: with the site installed as an app, a
 * link that opened another window closed and reopened the app). The place left behind is kept in this window only.
 */
export type AdminPlace = { url: string; y: number; to: string; label?: string };
const KEY = "hov-admin-back";
export function leaveAdmin(to: string, label?: string) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ url: location.pathname + location.search, y: Math.round(scrollY), to, label } satisfies AdminPlace)); } catch { /* storage blocked: the browser's Back still works */ }
  location.assign(to);
}
export function adminPlace(): AdminPlace | null {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as AdminPlace | null; } catch { return null; }
}
export function forgetAdminPlace() { try { sessionStorage.removeItem(KEY); } catch { /* nothing to forget */ } }
/** The site is open as an installed app (its own window, without the browser's bar). */
export const isInstalled = () => typeof matchMedia !== "undefined" && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || (navigator as { standalone?: boolean }).standalone === true);
