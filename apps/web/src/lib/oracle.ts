import { getSettings } from "./settings";
import { getDecks, pickable, type Deck } from "./decks";
import { applyNumberPatches, type NumberMeaning, type NumberPatch } from "./numbers";
import { createPublicClient } from "./supabase/public";
import { applyArcanaPatches, type Arcanum, type ArcanumPatch } from "./tarot";

/** Only what the dashboard changed: the browser already has the built-in texts, so pages do not carry them a second time. */
export type OraclePatches = { tarot: Record<number, ArcanumPatch>; nums: Record<number, NumberPatch> };
export type OracleData = { arcana: Arcanum[]; numbers: Record<number, NumberMeaning>; decks: Deck[] };

/** The tarot deck and number meanings with every edit made in the dashboard applied. */
export async function getOracle(): Promise<OracleData & { patches: OraclePatches }> {
  const tarot: Record<number, ArcanumPatch> = {};
  const nums: Record<number, NumberPatch> = {};
  try {
    const { data } = await createPublicClient().from("site_content").select("key, value").or("key.like.tarot.%,key.like.number.%");
    for (const r of data ?? []) {
      const [kind, id] = String(r.key).split(".");
      if (kind === "tarot") tarot[Number(id)] = r.value as ArcanumPatch;
      if (kind === "number") nums[Number(id)] = r.value as NumberPatch;
    }
  } catch {
    /* built-in deck */
  }
  const s = await getSettings(), all = s.cardBack === "own" ? undefined : s.cardBack === "frame" ? "#frame" : null;
  const decks = pickable(await getDecks(), s.decksLimit).map((d) => (all === undefined ? d : { ...d, back: all }));
  return { arcana: applyArcanaPatches(tarot), numbers: applyNumberPatches(nums), decks, patches: { tarot, nums } };
}

/** Lookup helpers over the edited deck, for server pages. */
export async function getOracleHelpers() {
  const { arcanumIn } = await import("./tarot");
  const { meaningIn } = await import("./numbers");
  const o = await getOracle();
  return { ...o, arcanum: (n: number) => arcanumIn(o.arcana, n), meaning: (n: number) => meaningIn(o.numbers, n) };
}
