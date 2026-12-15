"use client";
import { createContext, useContext } from "react";
import type { Sections, ZodiacStyle } from "@/lib/sections";

/** Display switches from the dashboard that client components need (sign style, sections, mobile nav). */
export type SiteUi = { zodiacStyle: ZodiacStyle; sections: Sections | null; mobileNav: "bar" | "menu" | "choice"; emblems?: Record<string, string> };
const Ctx = createContext<SiteUi>({ zodiacStyle: "line", sections: null, mobileNav: "choice" });
export const useSiteUi = () => useContext(Ctx);

export function SiteUiProvider({ value, children }: { value: SiteUi; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
