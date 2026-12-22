/**
 * The HOV APP without internet (Admin › HOV APP › «Without internet»), saved in `site_settings.app_offline`.
 * The switch «App offline» in Features turns all of it off. Client-safe: no server imports.
 */
export type AppOffline = {
  /** Who gets the copy by itself: the installed app, everybody who opens the app, or nobody (only the button). */
  auto: "installed" | "always" | "never";
  /** How often the phone asks whether something changed on the site. */
  hours: number;
  /** By itself only on Wi-Fi (the button always works). */
  wifi: boolean;
  /** What the copy holds besides the pages: tarot cards, the fabrics in 3D, the mannequins of the fitting room. */
  decks: boolean;
  fabrics: boolean;
  fitting: boolean;
};
export const APP_OFFLINE_DEFAULT: AppOffline = { auto: "installed", hours: 12, wifi: true, decks: true, fabrics: true, fitting: false };
export function normalizeAppOffline(v: unknown): AppOffline {
  const o = (v ?? {}) as Partial<AppOffline>;
  return {
    auto: o.auto === "always" || o.auto === "never" ? o.auto : "installed",
    hours: Number.isFinite(Number(o.hours)) && Number(o.hours) > 0 ? Math.max(1, Math.min(168, Math.round(Number(o.hours)))) : APP_OFFLINE_DEFAULT.hours,
    wifi: o.wifi !== false, decks: o.decks !== false, fabrics: o.fabrics !== false, fitting: o.fitting === true,
  };
}
