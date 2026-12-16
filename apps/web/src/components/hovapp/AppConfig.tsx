"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { allowedSkins, DEFAULT_SKIN, isSkin, type AppSkin } from "@/lib/app-skins";
import { APP_BRAND_DEFAULT, type AppBrand } from "@/lib/app-brand";

export type AppConfigValue = { skins: AppSkin[]; skin: AppSkin; skinPicker: boolean; curtain: boolean; curtainTone: "plum" | "noir" | "ivory" | "emerald"; curtainEvery: boolean; logo: string; homeBanner: boolean; brand?: AppBrand; scanner?: "v2" | "classic" };
type Ctx = AppConfigValue & { brand: AppBrand; current: AppSkin; setSkin: (s: AppSkin) => void };
const C = createContext<Ctx | null>(null);
const KEY = "hov.app.skin";
/** Bumped when the default palette changed (cobalt black, session 17): older picks are shown the new default once. */
const VER = "hov.app.skinV";

/** What the dashboard decided for the app (skins, curtain, logo) plus the skin this visitor picked on this phone. */
export function AppConfigProvider({ value, children }: { value: AppConfigValue; children: React.ReactNode }) {
  const list = allowedSkins(value.skins, value.skin);
  const [current, setCurrent] = useState<AppSkin>(value.skin);
  useEffect(() => {
    try {
      const s = localStorage.getItem(KEY);
      const fresh = localStorage.getItem(VER) === "2";
      if (!fresh) {
        localStorage.setItem(VER, "2");
        localStorage.removeItem(KEY);
      } else if (value.skinPicker && isSkin(s) && list.includes(s)) setCurrent(s);
    } catch { /* storage blocked */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setSkin = useCallback((s: AppSkin) => {
    setCurrent(s);
    try { localStorage.setItem(KEY, s); } catch { /* storage blocked */ }
  }, []);
  return <C.Provider value={{ ...value, brand: value.brand ?? APP_BRAND_DEFAULT, skins: list, current, setSkin }}>{children}</C.Provider>;
}
export function useAppConfig(): Ctx {
  const c = useContext(C);
  if (c) return c;
  return { skins: [DEFAULT_SKIN], skin: DEFAULT_SKIN, skinPicker: false, curtain: false, curtainTone: "plum", curtainEvery: false, logo: "", homeBanner: false, brand: APP_BRAND_DEFAULT, current: DEFAULT_SKIN, setSkin: () => {} };
}
