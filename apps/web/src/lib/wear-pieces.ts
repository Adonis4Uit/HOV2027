import "server-only";
import type { WearPiece } from "@/components/matrix-deep/MatrixWear";
import { available, isRoped } from "@/lib/catalog";
/** The pieces for sale with a picture and a colour, as small as the page of the day needs them. */
export const wearPieces = async (locale: string): Promise<WearPiece[]> => (await available(locale)).filter((p) => p.images?.[0] && p.color && !isRoped(p) && !p.reserved).slice(0, 200).map((p) => ({ slug: p.slug, title: p.title, image: p.images![0]!, color: p.color, pln: p.price, eur: p.priceEur }));
