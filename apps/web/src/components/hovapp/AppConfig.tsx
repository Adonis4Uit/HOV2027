"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { allowedSkins, DEFAULT_SKIN, isSkin, type AppSkin } from "@/lib/app-skins";
import { APP_BRAND_DEFAULT, type AppBrand } from "@/lib/app-brand";
import { ACCESS_DEFAULT, SCAN_FREE_DEFAULT, type Gate, type ScanScreen } from "@/lib/app-access";
import { APP_AREAS_DEFAULT, type AppAreas } from "@/lib/app-areas";
import { APP_OFFLINE_DEFAULT, type AppOffline } from "@/lib/app-offline";
import { APP_PROMO_DEFAULT, type AppPromo } from "@/lib/app-promo";

export type AppConfigValue = { skins: AppSkin[]; skin: AppSkin; skinPicker: boolean; curtain: boolean; curtainTone: "plum" | "noir" | "ivory" | "emerald"; curtainEvery: boolean; logo: string; homeBanner: boolean; brand?: AppBrand; scanner?: "v2" | "classic"; pick?: string | null; skinRev?: number; access?: { gates: Record<string, Gate>; scanFree: ScanScreen[] }; areas?: AppAreas; promo?: AppPromo; offline?: AppOffline };
type Ctx = AppConfigValue & { brand: AppBrand; current: AppSkin; setSkin: (s: AppSkin) => void; resetSkin: () => void; access: { gates: Record<string, Gate>; scanFree: ScanScreen[] }; areas: AppAreas; promo: AppPromo; offline: AppOffline };
const C = createContext<Ctx | null>(null);
const KEY = "hov.app.skin";
/** Bumped when the default palette changed (cobalt black, session 17): older picks are shown the new default once. */
const VER = "hov.app.skinV";
/** The pick is also kept in a cookie, so the server paints the right skin from the very first frame. */
export const SKIN_COOKIE = "hov_skin";
const clearCookie = () => {
  try { document.cookie = `${SKIN_COOKIE}=; path=/; max-age=0; samesite=lax`; } catch { /* blocked */ }
};
const writeCookie = (s: string) => {
  try { document.cookie = `${SKIN_COOKIE}=${s}; path=/; max-age=31536000; samesite=lax`; } catch { /* blocked */ }
};

/** What the dashboard decided for the app (skins, curtain, logo) plus the skin this visitor picked on this phone. */
export function AppConfigProvider({ value, children }: { value: AppConfigValue; children: React.ReactNode }) {
  const list = allowedSkins(value.skins, value.skin);
  const first = value.skinPicker && isSkin(value.pick) && list.includes(value.pick) ? value.pick : value.skin;
  const [current, setCurrent] = useState<AppSkin>(first);
  // The server already painted the right palette (cookie read in the layout): nothing switches after the first frame.
  // Old picks kept only on the phone (before the cookie, or before the admin's last default) are forgotten.
  useEffect(() => {
    try { localStorage.removeItem(KEY); localStorage.setItem(VER, "3"); } catch { /* storage blocked */ }
    if (!value.pick) clearCookie();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setSkin = useCallback((s: AppSkin) => {
    setCurrent(s);
    writeCookie(`${s}.${value.skinRev ?? 0}`);
  }, [value.skinRev]);
  const resetSkin = useCallback(() => {
    setCurrent(value.skin);
    clearCookie();
  }, [value.skin]);
  return <C.Provider value={{ ...value, brand: value.brand ?? APP_BRAND_DEFAULT, skins: list, current, setSkin, resetSkin, access: value.access ?? { gates: ACCESS_DEFAULT, scanFree: SCAN_FREE_DEFAULT }, areas: value.areas ?? APP_AREAS_DEFAULT, promo: value.promo ?? APP_PROMO_DEFAULT, offline: value.offline ?? APP_OFFLINE_DEFAULT }}>{children}</C.Provider>;
}
export function useAppConfig(): Ctx {
  const c = useContext(C);
  if (c) return c;
  return { skins: [DEFAULT_SKIN], skin: DEFAULT_SKIN, skinPicker: false, curtain: false, curtainTone: "plum", curtainEvery: false, logo: "", homeBanner: false, brand: APP_BRAND_DEFAULT, current: DEFAULT_SKIN, setSkin: () => {}, resetSkin: () => {}, access: { gates: ACCESS_DEFAULT, scanFree: SCAN_FREE_DEFAULT }, areas: APP_AREAS_DEFAULT, promo: APP_PROMO_DEFAULT, offline: APP_OFFLINE_DEFAULT };
}
