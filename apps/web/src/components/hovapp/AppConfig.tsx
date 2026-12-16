"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { allowedSkins, isSkin, type AppSkin } from "@/lib/app-skins";

export type AppConfigValue = { skins: AppSkin[]; skin: AppSkin; skinPicker: boolean; curtain: boolean; curtainTone: "plum" | "noir" | "ivory" | "emerald"; curtainEvery: boolean; logo: string; homeBanner: boolean };
type Ctx = AppConfigValue & { current: AppSkin; setSkin: (s: AppSkin) => void };
const C = createContext<Ctx | null>(null);
const KEY = "hov.app.skin";

/** What the dashboard decided for the app (skins, curtain, logo) plus the skin this visitor picked on this phone. */
export function AppConfigProvider({ value, children }: { value: AppConfigValue; children: React.ReactNode }) {
  const list = allowedSkins(value.skins, value.skin);
  const [current, setCurrent] = useState<AppSkin>(value.skin);
  useEffect(() => {
    try {
      const s = localStorage.getItem(KEY);
      if (value.skinPicker && isSkin(s) && list.includes(s)) setCurrent(s);
    } catch { /* storage blocked */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setSkin = useCallback((s: AppSkin) => {
    setCurrent(s);
    try { localStorage.setItem(KEY, s); } catch { /* storage blocked */ }
  }, []);
  return <C.Provider value={{ ...value, skins: list, current, setSkin }}>{children}</C.Provider>;
}
export function useAppConfig(): Ctx {
  const c = useContext(C);
  if (c) return c;
  return { skins: ["venus"], skin: "venus", skinPicker: false, curtain: false, curtainTone: "plum", curtainEvery: false, logo: "", homeBanner: false, current: "venus", setSkin: () => {} };
}
