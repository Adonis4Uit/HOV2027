/**
 * The 22 Matrix energies read for life (light, shadow, love, money, body, crystal, affirmation, chakra), in pl/en/it.
 * Defaults in energies.json; every text can be changed in Admin › Oracle › Energies (site_content key `energy.<n>`).
 */
import DEF from "./energies.json";
import { createPublicClient } from "./supabase/public";
import type { Lang } from "./tarot";

type T = Record<Lang, string>;
export type Energy = { crystal: T; chakra: string; plus: T; minus: T; love: T; money: T; body: T; aff: T };
export const ENERGY_FIELDS = ["plus", "minus", "love", "money", "body", "crystal", "aff"] as const;
export type EnergyField = (typeof ENERGY_FIELDS)[number];
export type EnergyPatch = Partial<Record<EnergyField, Partial<T>>> & { chakra?: string };
export const ENERGY_DEFAULT = DEF as unknown as Record<string, Energy>;
export const CHAKRA_NAME: Record<string, T> = {
  sahasrara: { en: "Crown (Sahasrara)", pl: "Korony (Sahasrara)", it: "Corona (Sahasrara)" },
  ajna: { en: "Third eye (Ajna)", pl: "Trzeciego oka (Ajna)", it: "Terzo occhio (Ajna)" },
  vishuddha: { en: "Throat (Vishuddha)", pl: "Gardła (Vishuddha)", it: "Gola (Vishuddha)" },
  anahata: { en: "Heart (Anahata)", pl: "Serca (Anahata)", it: "Cuore (Anahata)" },
  manipura: { en: "Solar plexus (Manipura)", pl: "Splotu słonecznego (Manipura)", it: "Plesso solare (Manipura)" },
  svadhisthana: { en: "Sacral (Svadhisthana)", pl: "Sakralna (Svadhisthana)", it: "Sacrale (Svadhisthana)" },
  muladhara: { en: "Root (Muladhara)", pl: "Korzenia (Muladhara)", it: "Radice (Muladhara)" },
};
const mergeT = (b: T, o?: Partial<T>): T => ({ en: o?.en?.trim() || b.en, pl: o?.pl?.trim() || b.pl, it: o?.it?.trim() || b.it });
export function applyEnergyPatches(p: Record<number, EnergyPatch>): Record<number, Energy> {
  const out: Record<number, Energy> = {};
  for (let n = 1; n <= 22; n++) {
    const b = ENERGY_DEFAULT[String(n)]!;
    const o = p[n] ?? {};
    out[n] = { chakra: o.chakra || b.chakra, ...(Object.fromEntries(ENERGY_FIELDS.map((f) => [f, mergeT(b[f], o[f])])) as Record<EnergyField, T>) };
  }
  return out;
}
export async function getEnergies(): Promise<Record<number, Energy>> {
  const p: Record<number, EnergyPatch> = {};
  try {
    const { data } = await createPublicClient().from("site_content").select("key, value").like("key", "energy.%");
    for (const r of data ?? []) p[Number(String(r.key).split(".")[1])] = r.value as EnergyPatch;
  } catch {
    /* defaults */
  }
  return applyEnergyPatches(p);
}
/** Any whole number reduced to an arcanum 1–22 (the Matrix way: sum of digits until ≤ 22). */
export function toArcanum(n: number): number {
  let x = Math.abs(Math.trunc(n));
  if (!x) return 22;
  while (x > 22) x = String(x).split("").reduce((a, d) => a + Number(d), 0);
  return x;
}
