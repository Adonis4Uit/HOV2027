// The member's own wardrobe (ideas 37 and 41): colours, outfit of the day, when a piece needs care. Pure functions, no network.
import { fabricOf } from "./fabrics";
import type { Sign } from "@hov/astro/zodiac";
import { SIGN_FABRICS } from "./venus-wear";

export const CLOSET_KINDS = ["dress", "top", "bottom", "outer", "shoes", "bag", "accessory", "under", "sport", "other"] as const;
/** The precise type under each group; the member may also write her own (column «type»: one of these keys or her words). */
export const CLOSET_TYPES: Record<(typeof CLOSET_KINDS)[number], readonly string[]> = {
  dress: ["daydress", "evening", "shirtdress", "knitdress", "slipdress", "jumpsuit", "suit", "coord"],
  top: ["tshirt", "shirt", "blouse", "polo", "tank", "body", "corset", "sweater", "turtleneck", "cardigan", "sweatshirt", "vest"],
  bottom: ["trousers", "jeans", "miniskirt", "midiskirt", "maxiskirt", "shorts", "leggings", "joggers"],
  outer: ["coat", "trench", "blazer", "jacket", "biker", "denimjacket", "puffer", "furcoat", "cape", "raincoat"],
  shoes: ["sneakers", "boots", "ankleboots", "heels", "sandals", "flats", "loafers", "laceups", "espadrilles", "slippers"],
  bag: ["handbag", "shoulderbag", "crossbody", "tote", "clutch", "backpack", "beltbag", "travelbag"],
  accessory: ["belt", "scarf", "silkscarf", "hat", "gloves", "sunglasses", "jewellery", "watch", "tights", "socks", "tie", "hairpiece", "umbrella"],
  under: ["bra", "briefs", "lingerie", "shapewear", "pyjamas", "nightdress", "robe"],
  sport: ["sporttop", "sportleggings", "sportset", "swimsuit", "bikini", "coverup", "skiwear"],
  other: [],
};
export type ClosetKind = (typeof CLOSET_KINDS)[number];
/** All the fabrics of the form, in families. A fabric not in the list is written by the member and kept as she wrote it. */
export const FABRIC_GROUPS = { light: ["cotton", "jersey", "linen", "viscose", "canvas", "seersucker"], fine: ["silk", "satin", "chiffon", "lace", "tulle", "organza", "sequin"], warm: ["wool", "knit", "cashmere", "mohair", "tweed", "flannel", "fleece", "velvet", "corduroy"], strong: ["denim", "leather", "fauxleather", "suede", "fur", "patent"], modern: ["synthetic", "technical", "elastic", "straw", "metal", "mixed"] } as const;
const CARE_AS: Record<string, string> = { jersey: "cotton", viscose: "synthetic", canvas: "cotton", seersucker: "cotton", satin: "silk", chiffon: "silk", lace: "silk", tulle: "silk", organza: "silk", sequin: "sequin", cashmere: "knit", mohair: "knit", tweed: "wool", flannel: "wool", fleece: "synthetic", corduroy: "cotton", patent: "fauxleather", elastic: "synthetic", mixed: "other" };
const KNOWN = new Set<string>(Object.values(FABRIC_GROUPS).flat());
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
/** All year = the four seasons (older pieces have none: it means the same). */
export const allYear = (s: string[]) => s.length === 0 || s.length === 4;
/** The occasions of a member's own piece: those of the shop and a few more; others are written by her. */
export const CLOSET_OCCASIONS = ["everyday", "office", "study", "date", "dinner", "party", "wedding", "ceremony", "theatre", "travel", "weekend", "beach", "sport", "home"] as const;
export type Feel = "cold" | "mild" | "warm";
export type ClosetItem = { id: string; name: string; kind: ClosetKind; colors: string[]; fabric: string | null; /** The precise type: a key of CLOSET_TYPES or her own words. */ type?: string | null; seasons: string[]; occasions: string[]; venus: string[]; thumb: string | null; slug: string | null; worn: string[]; cared_at: string | null; created_at: string };
/** The colours to choose from, by hex (names are said by the swatch itself). */
export const SWATCHES = ["#111113", "#5b5b60", "#b9b6b1", "#f7f4ee", "#e9dcc3", "#b98a55", "#5e3b26", "#7a1e2e", "#c3222f", "#e4703a", "#e2b33c", "#6d7b3a", "#1f5a43", "#2f8f94", "#7fb1dc", "#1f3b77", "#5b3a8c", "#b98cc9", "#e8a9b8", "#c9386f"];
/** Only to say the name of a colour (messages › Closet.hues, same order): the basic ones and a few more. */
const NAMED = [...SWATCHES, "#2fce99", "#a8e0c6", "#a9d63a", "#ff7f6a", "#f7c3a0", "#a9472a", "#f6e99a", "#00a9dc", "#2f62e8", "#d5e0f2", "#9a7285", "#cfa0a0", "#f3ead2", "#9aa588", "#4d2a3a", "#7a1e4e", "#cfa638"];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const near = (a: string, b: string) => { const [r, g, bl] = rgb(a), [x, y, z] = rgb(b), m = (r + x) / 2; return Math.sqrt((2 + m / 256) * (r - x) ** 2 + 4 * (g - y) ** 2 + (2 + (255 - m) / 256) * (bl - z) ** 2); };
export const closest = (h: string) => SWATCHES.reduce((a, b) => (near(h, b) < near(h, a) ? b : a));
/** Which name of Closet.hues is nearest. */
export const hueIndex = (h: string) => NAMED.indexOf(NAMED.reduce((a, b) => (near(h, b) < near(h, a) ? b : a)));
const neutral = (h: string) => { const c = rgb(h), d = Math.max(...c) - Math.min(...c); return d < 30 || Math.max(...c) < 70 || h === "#e9dcc3" || h === "#5e3b26" || h === "#1f3b77"; };

export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const daysSince = (iso: string) => Math.round((Date.parse(`${dayOf()}T12:00:00Z`) - Date.parse(`${iso}T12:00:00Z`)) / 864e5);
export const lastWorn = (x: ClosetItem) => (x.worn.length ? [...x.worn].sort().at(-1)! : null);
export const feelNow = (m = new Date().getMonth()): Feel => (m <= 1 || m >= 10 ? "cold" : m >= 5 && m <= 7 ? "warm" : "mild");
const FITS: Record<Feel, string[]> = { cold: ["winter", "autumn"], mild: ["spring", "autumn"], warm: ["summer", "spring"] };

export type Outfit = { items: ClosetItem[]; why: { k: "venus" | "sky" | "rest" | "never" | "calm"; name?: string; n?: number }[] };
/** Every outfit the wardrobe can make today, best first: season and occasion, colours of the two Venuses, what has rested longest. */
export function outfits(all: ClosetItem[], o: { feel: Feel; occasion: string; mine: string[]; sky: string[]; day: string }): Outfit[] {
  const fit = all.filter((x) => (!x.seasons.length || x.seasons.some((s) => FITS[o.feel].includes(s))) && (!o.occasion || !x.occasions.length || x.occasions.includes(o.occasion)));
  const of = (k: ClosetKind) => { const a = fit.filter((x) => x.kind === k); return a.length ? a : all.filter((x) => x.kind === k); };
  const like = (h: string, set: string[]) => set.some((s) => near(h, s) < 130);
  // A piece: its rest (up to 3), its colours for the member's Venus (2) and for the sky (1); worn in the last three days counts against.
  const one = (x: ClosetItem) => { const l = lastWorn(x), n = l ? daysSince(l) : 60; return Math.min(3, n / 14) + (n <= 3 ? -3 : 0) + (x.colors.some((c) => like(c, o.mine)) ? 2 : 0) + (x.colors.some((c) => like(c, o.sky)) ? 1 : 0) + (fit.includes(x) ? 1.5 : 0) + (o.occasion && x.occasions.includes(o.occasion) ? 1 : 0); };
  const jitter = (id: string) => { let h = 0; for (const c of o.day + id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 100) / 125; };
  const top = (k: ClosetKind, n: number) => of(k).map((x) => ({ x, s: one(x) + jitter(x.id) })).sort((a, b) => b.s - a.s).slice(0, n).map((y) => y.x);
  const bodies: ClosetItem[][] = [...top("dress", 6).map((x) => [x]), ...top("top", 6).flatMap((a) => top("bottom", 6).map((b) => [a, b]))];
  const hues = (xs: ClosetItem[]) => { const out: string[] = []; for (const c of xs.flatMap((x) => x.colors.slice(0, 1))) if (!neutral(c) && !out.some((y) => near(c, y) < 90)) out.push(c); return out.length; };
  const best = (base: ClosetItem[], k: ClosetKind) => top(k, 6).map((x) => ({ x, s: one(x) - Math.max(0, hues([...base, x]) - 2) * 2.5 })).sort((a, b) => b.s - a.s)[0]?.x;
  return bodies.map((body) => {
    let items = body;
    for (const k of [...(o.feel === "warm" ? [] : ["outer"]), "shoes", "bag", "accessory"] as ClosetKind[]) { const x = best(items, k); if (x) items = [...items, x]; }
    const s = items.reduce((a, x) => a + one(x), 0) / items.length - Math.max(0, hues(items) - 2) * 1.6 + jitter(body.map((x) => x.id).join());
    const why: Outfit["why"] = [];
    if (items.some((x) => x.colors.some((c) => like(c, o.mine)))) why.push({ k: "venus" });
    if (items.some((x) => x.colors.some((c) => like(c, o.sky)))) why.push({ k: "sky" });
    const rest = items.map((x) => ({ x, l: lastWorn(x) })).map((y) => ({ ...y, n: y.l ? daysSince(y.l) : null })).sort((a, b) => (b.n ?? 999) - (a.n ?? 999))[0];
    if (rest && rest.n === null) why.push({ k: "never", name: rest.x.name }); else if (rest && rest.n! > 20) why.push({ k: "rest", name: rest.x.name, n: rest.n! });
    if (!why.length || hues(items) <= 1) why.push({ k: "calm" });
    return { items, why: why.slice(0, 3), s };
  }).sort((a, b) => b.s - a.s).map(({ items, why }) => ({ items, why }));
}

/** After how many wears a piece asks for care, by fabric. */
const WEARS: Record<string, number> = { cotton: 2, linen: 2, wool: 8, knit: 5, silk: 2, velvet: 8, denim: 8, leather: 20, suede: 12, fur: 15, synthetic: 2, technical: 3, fauxleather: 15, straw: 15, metal: 30, sequin: 4, other: 4 };
/** «100% silk, silk lining»: a piece bought here, or a fabric written by hand. */
const ownWords = (f: string) => { const k = fabricOf(f); return !k ? "other" : k === "beads" ? "sequin" : (CARE_AS[k] ?? k); };
const family = (f: string | null) => (!f ? "other" : (CARE_AS[f] ?? (f in WEARS || KNOWN.has(f) ? f : ownWords(f))));
export const careKey = (x: ClosetItem) => (x.kind === "shoes" ? "shoes" : family(x.fabric));
export const wearsSince = (x: ClosetItem) => x.worn.filter((d) => !x.cared_at || d > x.cared_at).length;
export const careLimit = (x: ClosetItem) => (x.kind === "shoes" ? 10 : x.kind === "bag" || x.kind === "accessory" ? 30 : x.kind === "under" || x.kind === "sport" ? 1 : x.kind === "outer" ? Math.max(12, WEARS[family(x.fabric)] ?? 4) : (WEARS[family(x.fabric)] ?? 4));
export const careDue = (x: ClosetItem) => wearsSince(x) >= careLimit(x);

/** A small picture (longest side 360 px) and its main colours, worked out on the device. The corners give the background. */
export async function shrink(file: Blob): Promise<{ thumb: string; colors: string[] } | null> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bmp) return null;
  const k = Math.min(1, 360 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  let thumb = ""; for (const q of [0.8, 0.65, 0.5, 0.35]) { thumb = c.toDataURL("image/jpeg", q); if (thumb.length < 80_000) break; }
  if (thumb.length >= 90_000) return null;
  const { data } = g.getImageData(0, 0, c.width, c.height), hex = (i: number) => `#${[0, 1, 2].map((j) => data[i + j]!.toString(16).padStart(2, "0")).join("")}`, W = c.width, H = c.height;
  const px = (x: number, y: number) => hex((Math.min(H - 1, Math.round(y)) * W + Math.min(W - 1, Math.round(x))) * 4), back = [px(3, 3), px(W - 4, 3), px(3, H - 4), px(W - 4, H - 4)], count = new Map<string, number>(); let n = 0;
  for (let y = H * 0.18; y < H * 0.82; y += 4) for (let x = W * 0.25; x < W * 0.75; x += 4) { const h = px(x, y); if (back.some((b) => near(h, b) < 45)) continue; const s = closest(h); count.set(s, (count.get(s) ?? 0) + 1); n++; }
  if (!n) count.set(closest(px(W / 2, H / 2)), n = 1);
  return { thumb, colors: [...count].sort((a, b) => b[1] - a[1]).filter(([, v], i) => !i || v / n > 0.22).slice(0, 2).map(([h]) => h) };
}
export type Tones = Record<Sign, string[]>;

/** How far one of her pieces agrees with a Venus: written for that sign, one of its colours, one of its fabrics. */
export function venusFit(x: Pick<ClosetItem, "venus" | "colors" | "fabric">, sign: Sign, colours: string[]): { score: number; why: ("named" | "colour" | "fabric")[] } {
  const why: ("named" | "colour" | "fabric")[] = [], hex = (c: string) => /^#[0-9a-f]{6}/i.test(c);
  if (x.venus.includes(sign)) why.push("named");
  if (x.colors.some((c) => hex(c) && colours.some((k) => hex(k) && near(c, k.slice(0, 7)) < 64))) why.push("colour");
  if (x.fabric && (SIGN_FABRICS[sign] as readonly string[]).includes(x.fabric)) why.push("fabric");
  return { score: (why.includes("named") ? 3 : 0) + (why.includes("colour") ? 2 : 0) + (why.includes("fabric") ? 2 : 0), why };
}
