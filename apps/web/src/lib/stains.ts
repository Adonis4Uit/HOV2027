/**
 * First aid for stains (idea 7 of N48, switch «stainAid»): which steps for which stain on which fabric, and what makes it worse.
 * The sentences are texts (`Stains.steps`, `Stains.never`): the house changes them in Admin › Texts. Here is only which ones, in which order.
 */
import type { Fabric } from "./fabrics";

export const STAINS = ["wine", "coffee", "oil", "makeup", "lipstick", "blood", "sweat", "tomato", "ink", "wax", "mud", "yellow"] as const;
export type Stain = (typeof STAINS)[number];
export type StepId = "blot" | "soften" | "scrape" | "cold" | "coldDab" | "vinegar" | "oxygen" | "powder" | "dish" | "soft" | "salt" | "enzyme" | "soda" | "alcohol" | "harden" | "iron" | "ironLow" | "dryMud" | "wash" | "hand" | "soak" | "check" | "pro" | "damp" | "cream" | "proLeather" | "tips" | "proFur" | "steam";
export type NeverId = "rub" | "hot" | "heat" | "chlorine" | "enzymes" | "soda" | "salt" | "waterOil" | "waterInk" | "spray" | "acetone" | "wetMud" | "wetPile" | "dryLeather" | "wetFur" | "beads" | "hotWax";
export type Outlook = "good" | "maybe" | "pro";
/** strong = cotton, linen, denim. tender = silk, wool, cashmere, lace. */
type Family = "strong" | "tender" | "synthetic" | "velvet" | "leather" | "fur" | "beads";
export const familyOf = (f: Fabric): Family => (f === "cotton" || f === "linen" || f === "denim" ? "strong" : f === "silk" || f === "wool" || f === "cashmere" || f === "lace" ? "tender" : f);

const s = (x: string) => x.split(" ") as StepId[];
const WASH: Record<Stain, [strong: StepId[], tender: StepId[], synthetic: StepId[]]> = {
  wine: [s("blot cold vinegar oxygen check"), s("blot coldDab vinegar hand check"), s("blot cold vinegar wash check")],
  coffee: [s("blot cold vinegar wash check"), s("blot coldDab vinegar hand check"), s("blot cold vinegar wash check")],
  oil: [s("blot powder dish wash check"), s("blot powder soft hand check"), s("blot powder dish wash check")],
  makeup: [s("scrape dish wash check"), s("scrape soft hand check"), s("scrape dish wash check")],
  lipstick: [s("scrape alcohol dish wash check"), s("scrape soft pro"), s("scrape alcohol dish wash check")],
  blood: [s("blot cold salt enzyme check"), s("blot coldDab soft hand check"), s("blot cold salt enzyme check")],
  sweat: [s("soda enzyme check"), s("vinegar hand check"), s("vinegar wash check")],
  tomato: [s("scrape cold dish oxygen check"), s("scrape coldDab soft hand check"), s("scrape cold dish wash check")],
  ink: [s("alcohol dish wash check"), s("blot pro"), s("alcohol wash check")],
  wax: [s("harden iron dish wash check"), s("harden ironLow soft check"), s("harden dish wash check")],
  mud: [s("dryMud cold wash check"), s("dryMud coldDab hand check"), s("dryMud cold wash check")],
  yellow: [s("oxygen wash check"), s("soak hand pro"), s("oxygen wash check")],
};
const wet: Stain[] = ["wine", "coffee", "blood", "ink"], thick: Stain[] = ["makeup", "lipstick", "tomato"];
function steps(st: Stain, fam: Family): StepId[] {
  if (fam === "strong") return WASH[st][0];
  if (fam === "tender") return WASH[st][1];
  if (fam === "synthetic") return WASH[st][2];
  const first: StepId[] = st === "mud" ? ["dryMud"] : st === "wax" ? ["harden"] : wet.includes(st) ? ["blot"] : thick.includes(st) ? ["scrape"] : [];
  if (fam === "leather") return st === "oil" ? ["blot", "powder", "proLeather"] : st === "ink" || st === "yellow" ? [...first, "proLeather"] : st === "wax" ? ["harden", "cream", "proLeather"] : [...first, "damp", "cream", "proLeather"];
  if (fam === "fur") return [...first, ...(st === "mud" || st === "wax" || st === "oil" || st === "yellow" ? [] : (["tips"] as StepId[])), "proFur"];
  if (fam === "velvet") return st === "mud" ? ["dryMud", "steam", "pro"] : st === "oil" ? ["blot", "powder", "pro"] : [...first, "pro"];
  return st === "oil" ? ["blot", "pro"] : [...first, "pro"];
}
/** What to do. A stain already dry is softened first where water is allowed; there is nothing left to blot. */
export function stepsFor(st: Stain, f: Fabric, dry: boolean): StepId[] {
  const fam = familyOf(f), list = steps(st, fam); if (!dry) return list;
  const rest = list.filter((x) => x !== "blot"), water = fam === "strong" || fam === "tender" || fam === "synthetic";
  return water && ["wine", "coffee", "blood", "tomato", "makeup"].includes(st) ? ["soften", ...rest] : rest;
}
export function neverFor(st: Stain, f: Fabric): NeverId[] {
  const fam = familyOf(f), out: NeverId[] = [];
  if (st === "mud") out.push("wetMud"); else if (st !== "wax" && st !== "yellow") out.push("rub");
  if (["blood", "sweat", "wine", "tomato"].includes(st) && !["leather", "fur"].includes(fam)) out.push("hot");
  if (st === "oil") out.push("waterOil"); if (st === "ink") out.push("waterInk", "spray");
  if (st === "wine" && f === "silk") out.push("salt");
  if (st === "wax") out.push("hotWax");
  if (fam === "tender" && f !== "lace") out.push("enzymes", ...(st === "sweat" || st === "yellow" ? (["soda"] as NeverId[]) : []));
  if (fam === "synthetic" && (st === "ink" || st === "lipstick")) out.push("acetone");
  if (fam === "velvet") out.push("wetPile"); if (fam === "leather") out.push("dryLeather"); if (fam === "fur") out.push("wetFur"); if (fam === "beads") out.push("beads");
  if (["strong", "tender", "synthetic"].includes(fam)) out.push("heat", "chlorine");
  return out.slice(0, 5);
}
export function outlookFor(st: Stain, f: Fabric, dry: boolean): Outlook {
  const fam = familyOf(f), last = stepsFor(st, f, dry).at(-1);
  if (last === "pro" || last === "proFur" || (fam === "leather" && !["mud", "wax"].includes(st))) return "pro";
  const hard = ["ink", "yellow", "tomato", "wine"].includes(st) || fam !== "strong";
  return hard || dry ? "maybe" : "good";
}
/** How the stain looks on the cloth: colour, how strong, how it is spread. */
export const LOOK: Record<Stain, { c: string; edge: string; a: number; shape: "pool" | "ring" | "smear" | "line" | "drops" | "cloud"; blend: "multiply" | "normal" }> = {
  wine: { c: "#6d0f2b", edge: "#3f0618", a: 0.86, shape: "pool", blend: "multiply" }, coffee: { c: "#6b4423", edge: "#3b220e", a: 0.7, shape: "ring", blend: "multiply" }, oil: { c: "#8a7a4e", edge: "#5f5433", a: 0.6, shape: "pool", blend: "multiply" },
  makeup: { c: "#c99470", edge: "#b07b57", a: 0.85, shape: "smear", blend: "normal" }, lipstick: { c: "#b3132f", edge: "#7c0a1d", a: 0.92, shape: "smear", blend: "normal" }, blood: { c: "#7a0d10", edge: "#4a0507", a: 0.86, shape: "drops", blend: "multiply" },
  sweat: { c: "#c9b26a", edge: "#efe6c4", a: 0.62, shape: "ring", blend: "multiply" }, tomato: { c: "#c23a12", edge: "#8d230a", a: 0.86, shape: "drops", blend: "multiply" }, ink: { c: "#16245e", edge: "#0a1233", a: 0.95, shape: "line", blend: "multiply" },
  wax: { c: "#f3e7cc", edge: "#d8c49a", a: 0.96, shape: "drops", blend: "normal" }, mud: { c: "#5a4129", edge: "#382616", a: 0.92, shape: "drops", blend: "normal" }, yellow: { c: "#c79a3c", edge: "#a87a24", a: 0.6, shape: "cloud", blend: "multiply" },
};
