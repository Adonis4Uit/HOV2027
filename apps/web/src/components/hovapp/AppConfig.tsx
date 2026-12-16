"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { allowedSkins, DEFAULT_SKIN, isSkin, type AppSkin } from "@/lib/app-skins";
import { APP_BRAND_DEFAULT, type AppBrand } from "@/lib/app-brand";
import { ACCESS_DEFAULT, SCAN_FREE_DEFAULT, type Gate, type ScanScreen } from "@/lib/app-access";

export type AppConfigValue = { skins: AppSkin[]; skin: AppSkin; skinPicker: boolean; curtain: boolean; curtainTone: "plum" | "noir" | "ivory" | "emerald"; curtainEvery: boolean; logo: string; homeBanner: boolean; brand?: AppBrand; scanner?: "v2" | "classic"; pick?: string | null; access?: { gates: Record<string, Gate>; scanFree: ScanScreen[] } };
type Ctx = AppConfigValue & { brand: AppBrand; current: AppSkin; setSkin: (s: AppSkin) => void; access: { gates: Record<string, Gate>; scanFree: ScanScreen[] } };
const C = createContext<Ctx | null>(null);
const KEY = "hov.app.skin";
/** Bumped when the default palette changed (cobalt black, session 17): older picks are shown the new default once. */
const VER = "hov.app.skinV";
/** The pick is also kept in a cookie, so the server paints the right skin from the very first frame. */
export const SKIN_COOKIE = "hov_skin";
const writeCookie = (s: string) => {
  try { document.cookie = `${SKIN_COOKIE}=${s}; path=/; max-age=31536000; samesite=lax`; } catch { /* blocked */ }
};

/** What the dashboard decided for the app (skins, curtain, logo) plus the skin this visitor picked on this phone. */
export function AppConfigProvider({ value, children }: { value: AppConfigValue; children: React.ReactNode }) {
  const list = allowedSkins(value.skins, value.skin);
  const first = value.skinPicker && isSkin(value.pick) && list.includes(value.pick) ? value.pick : value.skin;
  const [current, setCurrent] = useState<AppSkin>(first);
  useEffect(() => {
    if (value.pick) return; // the server already knew the pick
    try {
      const s = localStorage.getItem(KEY);
      const fresh = localStorage.getItem(VER) === "2";
      if (!fresh) {
        localStorage.setItem(VER, "2");
        localStorage.removeItem(KEY);
      } else if (value.skinPicker && isSkin(s) && list.includes(s)) {
        setCurrent(s);
        writeCookie(s);
      }
    } catch { /* storage blocked */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setSkin = useCallback((s: AppSkin) => {
    setCurrent(s);
    writeCookie(s);
    try { localStorage.setItem(KEY, s); localStorage.setItem(VER, "2"); } catch { /* storage blocked */ }
  }, []);
  return <C.Provider value={{ ...value, brand: value.brand ?? APP_BRAND_DEFAULT, skins: list, current, setSkin, access: value.access ?? { gates: ACCESS_DEFAULT, scanFree: SCAN_FREE_DEFAULT } }}>{children}</C.Provider>;
}
export function useAppConfig(): Ctx {
  const c = useContext(C);
  if (c) return c;
  return { skins: [DEFAULT_SKIN], skin: DEFAULT_SKIN, skinPicker: false, curtain: false, curtainTone: "plum", curtainEvery: false, logo: "", homeBanner: false, brand: APP_BRAND_DEFAULT, current: DEFAULT_SKIN, setSkin: () => {}, access: { gates: ACCESS_DEFAULT, scanFree: SCAN_FREE_DEFAULT } };
}
