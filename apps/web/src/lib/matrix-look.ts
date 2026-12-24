"use client";
/**
 * Which drawing of the Destiny Matrix is shown: «full» (since 24/12/2026: enamel disc, ages all around, colours of the seven
 * chakras, lines of the families, money and love) or «classic» (the thin octagram of before). The house chooses in
 * Admin › Options (`matrixClassic`); with `matrixChoice` on the visitor can change it too, for this visit only (nothing is saved).
 */
import { useSyncExternalStore } from "react";
import { useFeature } from "@/components/ui/SiteUi";

export type MatrixLook = "full" | "classic";
let pick: MatrixLook | null = null;
const subs = new Set<() => void>();
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function useMatrixLook() {
  const house: MatrixLook = useFeature("matrixClassic") ? "classic" : "full";
  const choice = useFeature("matrixChoice");
  const mine = useSyncExternalStore(sub, () => pick, () => null);
  return { look: (choice && mine) || house, choice, set: (l: MatrixLook) => { pick = l; subs.forEach((f) => f()); } };
}
