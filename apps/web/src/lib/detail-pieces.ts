import "server-only";
import type { Product } from "./catalog";
import { productImage } from "./media";
import { type DetailPiece, hasOf } from "./venus-detail";

/** The free pieces of the shop, light, with the details their words name. */
export const detailPieces = (list: Product[]): DetailPiece[] => list.filter((p) => !p.reserved && !p.velvet).slice(0, 60).map((p) => { const im = productImage(p); return { slug: p.slug, title: p.title, img: typeof im === "string" ? im : (im?.src ?? null), venus: p.venus, has: hasOf(`${p.title} ${p.fabric} ${p.note} ${p.condition} ${p.color} ${p.words ?? ""}`), price: p.price, priceEur: p.priceEur }; });
