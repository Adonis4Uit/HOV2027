import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { signNames } from "@/lib/i18n-helpers";
import type { Ink } from "@/lib/look-machine";
import { sheetData } from "@/lib/venus-sheet";
import { LookMachine } from "./LookMachine";

/** /venus/machine and HOV APP › Look machine: the palettes of the twelve Venuses (as edited in the dashboard) for the reels. */
export async function LookMachineRoom({ locale, app }: { locale: string; app?: boolean }) {
  const [{ signs, signsIn }, d] = await Promise.all([signNames(), sheetData(locale)]);
  const colours = Object.fromEntries(SIGNS.map((s) => [s, d.traits[s].colours.slice(0, 6).map(({ hex, name, img, fx, hex2 }) => ({ hex, name, ...(img ? { img } : {}), ...(fx ? { fx } : {}), ...(hex2 ? { hex2 } : {}) }))])) as Record<Sign, Ink[]>;
  return <LookMachine colours={colours} signs={signs} signsIn={signsIn} shop={d.shop} app={app} />;
}
