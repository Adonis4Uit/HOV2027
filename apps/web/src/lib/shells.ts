import { leaveAdmin } from "./admin-back";

/**
 * The site, the dashboard and the HOV APP are three different shells. Going from one to another with a soft navigation
 * could leave the old page in the document (seen on 21/12: the tarot page above the dashboard), so every move between two
 * shells is a real page load.
 */
export const shellOf = (path: string): "admin" | "desk" | "app" | "site" => {
  const p = path.replace(/^\/(pl|en|it)(?=\/|$)/, "") || "/";
  return /^\/(admin|aistudio)(\/|$)/.test(p) ? "admin" : /^\/desk(\/|$)/.test(p) ? "desk" : /^\/hovapp(\/|$)/.test(p) ? "app" : "site";
};

/** Catches links that cross two shells (capture phase, before the router) and loads the page for real. */
export function watchShells(): () => void {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.("a");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const href = a.getAttribute("href") ?? "";
    if (!href.startsWith("/") || href.startsWith("//")) return;
    const url = new URL(href, location.href);
    if (shellOf(url.pathname) === shellOf(location.pathname)) return;
    e.preventDefault();
    e.stopPropagation();
    // Leaving the dashboard, the place is remembered: the page shows «Back to the dashboard» (lib/admin-back.ts).
    if (shellOf(location.pathname) === "admin") leaveAdmin(url.pathname + url.search + url.hash); else location.assign(url.href);
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}
