// D34: many pieces photographed one after the other. What the reading of a photo says (English words) becomes the type, the fabric and the seasons of the wardrobe;
// and the order of the wardrobe by colour. Pure functions, no network.
import { CLOSET_TYPES, FABRIC_GROUPS, SEASONS, type ClosetItem, type ClosetKind } from "./closet";
import type { VisionGarment } from "./vision";

const KIND: Record<string, ClosetKind> = { top: "top", knitwear: "top", bottom: "bottom", dress: "dress", outerwear: "outer", shoes: "shoes", bag: "bag", accessory: "accessory", jewellery: "accessory" };
/** English words → our key; the first that fits wins, so the precise ones come first. */
const WORDS: [RegExp, ClosetKind, string | null][] = [
  [/jump ?suit|playsuit/, "dress", "jumpsuit"], [/shirt ?dress/, "dress", "shirtdress"], [/slip ?dress/, "dress", "slipdress"], [/(knit|sweater|jumper)\w* dress/, "dress", "knitdress"], [/(evening|cocktail|ball) ?(dress|gown)|\bgown/, "dress", "evening"],
  [/night(dress|gown|ie)/, "under", "nightdress"], [/pyjama|pajama/, "under", "pyjamas"], [/bath ?robe|dressing gown|kimono/, "under", "robe"], [/\bbra\b|bralette/, "under", "bra"], [/lingerie/, "under", "lingerie"], [/panties|briefs|boxer/, "under", "briefs"],
  [/bikini/, "sport", "bikini"], [/swim ?suit|bathing suit|one-piece swim/, "sport", "swimsuit"], [/ski /, "sport", "skiwear"],
  [/(trouser|pant|skirt|two-piece)[ -]?suit|^suit\b/, "dress", "suit"], [/dress(?! ?(shirt|shoe|boot|pant|trouser|coat))/, "dress", "daydress"],
  [/trench/, "outer", "trench"], [/blazer|sport coat/, "outer", "blazer"], [/denim jacket|jean jacket/, "outer", "denimjacket"], [/biker|leather jacket|motorcycle/, "outer", "biker"], [/puffer|down jacket|quilted/, "outer", "puffer"], [/fur coat|fur jacket/, "outer", "furcoat"], [/\bcape\b|poncho/, "outer", "cape"], [/rain ?coat|anorak/, "outer", "raincoat"], [/coat\b/, "outer", "coat"], [/jacket|bomber|parka/, "outer", "jacket"],
  [/t-?shirt|tee\b/, "top", "tshirt"], [/blouse/, "top", "blouse"], [/polo/, "top", "polo"], [/sweat ?shirt|hoodie/, "top", "sweatshirt"], [/turtle ?neck|roll ?neck/, "top", "turtleneck"], [/cardigan/, "top", "cardigan"], [/sweater|pullover|jumper|knit top/, "top", "sweater"], [/waistcoat|\bvest\b|gilet/, "top", "vest"], [/corset|bustier/, "top", "corset"], [/bodysuit/, "top", "body"], [/tank|camisole|crop top|halter/, "top", "tank"], [/shirt/, "top", "shirt"],
  [/jeans/, "bottom", "jeans"], [/leggings/, "bottom", "leggings"], [/jogger|sweat ?pants|track ?pants/, "bottom", "joggers"], [/shorts/, "bottom", "shorts"], [/mini ?skirt/, "bottom", "miniskirt"], [/maxi ?skirt|long skirt/, "bottom", "maxiskirt"], [/skirt/, "bottom", "midiskirt"], [/trouser|pants|chinos|culotte/, "bottom", "trousers"],
  [/sneaker|trainer|running shoe/, "shoes", "sneakers"], [/ankle boot|chelsea|bootie/, "shoes", "ankleboots"], [/boot/, "shoes", "boots"], [/espadrille/, "shoes", "espadrilles"], [/sandal|flip-?flop/, "shoes", "sandals"], [/pump|heel|stiletto|slingback|mary jane/, "shoes", "heels"], [/loafer|moccasin/, "shoes", "loafers"], [/oxford|derby|brogue|lace-?up/, "shoes", "laceups"], [/ballet|ballerina|\bflats?\b/, "shoes", "flats"], [/slipper|mule|clog/, "shoes", "slippers"], [/shoe/, "shoes", null],
  [/back ?pack/, "bag", "backpack"], [/belt bag|fanny|bum bag/, "bag", "beltbag"], [/clutch|pochette/, "bag", "clutch"], [/cross-?body/, "bag", "crossbody"], [/shoulder bag/, "bag", "shoulderbag"], [/tote|shopper/, "bag", "tote"], [/travel|duffle|weekender|suitcase/, "bag", "travelbag"], [/hand ?bag|top handle/, "bag", "handbag"], [/\bbag\b|purse/, "bag", null],
  [/silk scarf|foulard|bandana|neckerchief/, "accessory", "silkscarf"], [/scarf|shawl|stole/, "accessory", "scarf"], [/belt/, "accessory", "belt"], [/\bhat\b|beret|\bcap\b|beanie|fedora/, "accessory", "hat"], [/glove/, "accessory", "gloves"], [/glasses/, "accessory", "sunglasses"], [/watch/, "accessory", "watch"], [/tights|stockings/, "accessory", "tights"], [/sock/, "accessory", "socks"], [/\btie\b|bow ?tie/, "accessory", "tie"], [/umbrella/, "accessory", "umbrella"], [/headband|hair/, "accessory", "hairpiece"], [/necklace|earring|ring\b|bracelet|brooch|jewel|pendant/, "accessory", "jewellery"],
];
const FAB = Object.values(FABRIC_GROUPS).flat() as string[], COLD = new Set(["coat", "puffer", "furcoat", "boots", "gloves", "scarf", "turtleneck", "skiwear", "cape"]), HOT = new Set(["shorts", "sandals", "swimsuit", "bikini", "coverup", "espadrilles", "tank"]);

export type Read = Pick<ClosetItem, "kind" | "fabric" | "seasons"> & { type: string | null; colors: string[] };
/** What a reading becomes in the wardrobe; null when there is no garment in the photo. */
export function fromReading(v: VisionGarment): Read | null {
  if (!v.is_garment) return null;
  const said = (v.type ?? "").toLowerCase(), hit = WORDS.find(([r]) => r.test(said)), byGroup = KIND[v.category ?? ""];
  const kind = hit?.[1] ?? byGroup ?? "other", type = hit?.[2] && CLOSET_TYPES[kind].includes(hit[2]) ? hit[2] : null;
  const m = `${v.material ?? ""} ${said}`.toLowerCase(), flat = m.replace(/[^a-z]/g, "");
  const fabric = flat.includes("denim") ? "denim" : ([...FAB].sort((a, b) => b.length - a.length).find((f) => flat.includes(f.toLowerCase())) ?? (/polyester|nylon|acrylic|polyamide|spandex|elastane|synthetic/.test(m) ? "synthetic" : null));
  const colors = (v.colors ?? []).filter((c, i) => /^#[0-9a-f]{6}$/i.test(c.hex) && (!i || c.share >= 0.15)).slice(0, 3).map((c) => c.hex.toLowerCase());
  return { kind, type, fabric, colors, seasons: seasonsOf(type) };
}
export const seasonsOf = (type: string | null): string[] => (type && COLD.has(type) ? ["autumn", "winter"] : type && HOT.has(type) ? ["spring", "summer"] : [...SEASONS]);

/** The place of a colour in the wardrobe: white → grey → black, then beige and brown, then round the wheel from red to pink. */
export function colourRank(hex?: string): number {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return 9999;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number], hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
  if (d < 0.09 || hi < 0.16) return 100 - l * 100;
  let h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  const s = d / (1 - Math.abs(2 * l - 1) || 1);
  if (h >= 12 && h < 55 && (s < 0.5 || l < 0.32)) return 200 + (100 - l * 100);
  return 400 + (h >= 345 ? h - 360 + 15 : h + 15);
}
