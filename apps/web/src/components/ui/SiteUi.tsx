"use client";
import type { Emergency } from "@/lib/control";
import type { UserMenu } from "@/lib/user-menu";
import { createContext, useContext, useMemo } from "react";
import { usePathname } from "@/i18n/navigation";
import type { AwayCfg } from "@/lib/away";
import type { DelicateCfg } from "@/lib/delicate";
import { atPlace, placesAt, type PlaceOff } from "@/lib/places";
import type { Sections, ZodiacStyle } from "@/lib/sections";
import { setMatrixSchool } from "@/lib/matrix-pro";
import type { Trial } from "@/lib/trials";
import { setTints, type Tints } from "@/lib/venus-traits";
import { PAY_DEFAULT, type PayRule } from "@/lib/pay-rule";
import { FEATURES_DEFAULT, type FeatureKey, type Features } from "@/lib/features";

/** Display switches from the dashboard that client components need (sign style, sections, mobile nav). */
export type SiteUi = { /** Money and Venus Points, or money only. */ pay?: PayRule; /** Closed for a moment (Admin, Control). */ emergency?: Emergency; /** Pieces with two versions at once (only the running ones). */ trials?: Trial[]; /** Holiday mode (E26). */ away?: AwayCfg; /** Delicate questions (E14). */ delicate?: DelicateCfg; /** Colours of the Venus signs. */ tints?: Tints; zodiacStyle: ZodiacStyle; sections: Sections | null; mobileNav: "bar" | "menu" | "choice"; emblems?: Record<string, string>; planets?: Record<string, string>; media?: Record<string, string>; /** Where the HOV APP is linked from (Admin › HOV APP). */ hovApp?: { menu: boolean; account: boolean }; /** Sign-in providers switched on in the dashboard. */ oauth?: { google: boolean; facebook: boolean; apple: boolean }; /** Tabs of the phone bar, in order (only those switched on). */ bottomNav?: string[]; /** Icons the owner chose for the tabs of the phone bar. */ bottomIcons?: Record<string, { icon?: string; iconUrl?: string }>; /** Icon set of the phone bar (Admin › Sections). */ bottomSet?: string; /** Member menu (Admin › Menus › Member menu). */ userMenu?: UserMenu; /** Extra features switched on (Admin › HOV APP › Features). */ features?: Features; /** Tools off in one place only. */ placeOff?: PlaceOff };
const Ctx = createContext<SiteUi>({ zodiacStyle: "line", sections: null, mobileNav: "choice" });
export const useSiteUi = () => useContext(Ctx);
/** Is an extra feature switched on? (defaults when the context has none). */
export const useFeature = (k: FeatureKey | "ai" | "aiReports") => (useContext(Ctx).features ?? FEATURES_DEFAULT)[k] !== false;

/** How things are paid (Admin, Payments): the points of something are 0 when only money is accepted. */
export const usePayRule = (): PayRule => useContext(Ctx).pay ?? PAY_DEFAULT;

export function SiteUiProvider({ value, children }: { value: SiteUi; children: React.ReactNode }) {
  // Before anything below draws: the palettes chosen in the dashboard.
  setTints(value.tints);
  setMatrixSchool(value.features?.matrixFamily);
  // The tools switched off only in this part of the site (Admin › 3D and interactive).
  const path = usePathname();
  const here = useMemo(() => (value.features && value.placeOff?.length ? { ...value, features: atPlace(value.features, "feature", value.placeOff, placesAt(path)) } : value), [value, path]);
  return <Ctx.Provider value={here}>{children}</Ctx.Provider>;
}

/** A decorative picture from the dashboard-editable set (e.g. "number.7", "moon.4", "empty.bag"). */
export const useUiMedia = (key: string) => useContext(Ctx).media?.[key];
