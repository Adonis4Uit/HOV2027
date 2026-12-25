/**
 * The native shells of House of Venus (folder `native/` of the repository):
 * - Android «HOV Venus App» (Capacitor): user agent contains «HOVApp/<version>», opens /hovapp only;
 * - Windows / Linux «House of Venus» (Electron): user agent contains «HOVDesktop/<version>», site + app.
 * Both pages are the live site: the shells only add a window, the store links and a few native bits.
 */
export type NativeShell = "android" | "desktop" | null;

type CapWin = Window & {
  Capacitor?: { Plugins?: { Browser?: { open: (o: { url: string }) => Promise<void> } } };
  hovDesktop?: { openExternal?: (url: string) => void; version?: string };
};

export function nativeShell(ua?: string): NativeShell {
  const s = ua ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  if (/\bHOVApp\//.test(s)) return "android";
  if (/\bHOVDesktop\//.test(s)) return "desktop";
  return null;
}

export function nativeVersion(ua?: string): string {
  const s = ua ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  return s.match(/\bHOV(?:App|Desktop)\/([\d.]+)/)?.[1] ?? "";
}

/** Opens a page outside the app window: a browser tab on Android, the default browser on the computer. */
export function openOutside(url: string) {
  if (typeof window === "undefined") return;
  const w = window as CapWin;
  const abs = new URL(url, window.location.origin).toString();
  if (w.hovDesktop?.openExternal) return w.hovDesktop.openExternal(abs);
  const br = w.Capacitor?.Plugins?.Browser;
  if (br) return void br.open({ url: abs }).catch(() => { window.location.href = abs; });
  window.open(abs, "_blank", "noopener");
}

/** True for a page of the boutique (not of the app): on Android it opens in a browser tab. */
export function isSitePath(pathname: string): boolean {
  const p = pathname.split("/").filter(Boolean);
  if (!p.length) return true;
  if (["api", "_next", "files", "brand", "media", "payments", "hovapp"].includes(p[0]!)) return false;
  if (["pl", "en", "it"].includes(p[0]!)) return !(p[1] && ["hovapp", "reset-password", "auth"].includes(p[1]));
  return true;
}

/** The home-screen widgets of the Android app (1.0.4 or newer): card and Moon of the day. */
export type HomeWidgetPlugin = {
  set: (o: { seed: string; lang: string; deck: string }) => Promise<void>;
  state: () => Promise<{ pin: boolean; day: number; moon: number }>;
  pin: (o: { kind: "day" | "moon" }) => Promise<void>;
};
export const homeWidget = (): HomeWidgetPlugin | null => (typeof window === "undefined" || nativeShell() !== "android" ? null : ((window as Window & { Capacitor?: { Plugins?: { HomeWidget?: HomeWidgetPlugin } } }).Capacitor?.Plugins?.HomeWidget ?? null));
