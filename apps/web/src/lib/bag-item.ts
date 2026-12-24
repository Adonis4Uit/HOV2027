import type { BagItem } from "@/components/bag/BagProvider";
import type { Product } from "@/lib/catalog";
import { productImage } from "@/lib/media";

/** A piece as the bag keeps it. */
export const bagOf = (r: Product): BagItem => { const im = productImage(r); return { id: r.id ?? r.slug, slug: r.slug, title: r.title, price: r.price, priceEur: r.priceEur, image: typeof im === "string" ? im : (im?.src ?? null), meta: `${r.era} · ${r.origin} · ${r.size}` }; };
