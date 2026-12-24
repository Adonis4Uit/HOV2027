/** Admin › Venus Lab › Look, bag and club: the numbers of the whole-look price, of the bag reminder and of the club presents.
 *  The database reads the same settings (look_price, bag_mail, club_gifts) and keeps the same limits. */
export type LookPrice = { percent: number; pieces: number };
export type BagMail = { hours: number };
export type ClubGiftsCfg = { percent: number[]; points: number[]; days: number };
export const LOOK_PRICE: LookPrice = { percent: 8, pieces: 3 };
export const BAG_MAIL: BagMail = { hours: 24 };
export const CLUB_GIFTS: ClubGiftsCfg = { percent: [5, 7, 10, 15], points: [20, 40, 80, 150], days: 180 };

const n = (v: unknown, d: number, lo: number, hi: number) => (v !== "" && v != null && Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : d);
const o = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
const four = (v: unknown, d: number[], hi: number) => d.map((x, i) => n(Array.isArray(v) ? v[i] : undefined, x, 0, hi));
export const normalizeLookPrice = (v: unknown): LookPrice => ({ percent: n(o(v).percent, 8, 1, 50), pieces: n(o(v).pieces, 3, 2, 6) });
export const normalizeBagMail = (v: unknown): BagMail => ({ hours: n(o(v).hours, 24, 1, 72) });
export const normalizeClubGifts = (v: unknown): ClubGiftsCfg => ({ percent: four(o(v).percent, CLUB_GIFTS.percent, 50), points: four(o(v).points, CLUB_GIFTS.points, 2000), days: n(o(v).days, 180, 7, 730) });
