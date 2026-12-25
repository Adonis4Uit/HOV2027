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
/** Giving Venus Points to a friend (B34): the size of a present, how much in a month, how long the link waits. Same limits in point_gift_rules(). */
export type PointGiftsCfg = { min: number; max: number; month: number; days: number };
export const POINT_GIFTS: PointGiftsCfg = { min: 5, max: 100, month: 200, days: 30 };
/** Joining two accounts (N51): days before the closed one is removed. The database reads the same setting (account_join_days). */
export type AccountJoinCfg = { days: number };
export const ACCOUNT_JOIN: AccountJoinCfg = { days: 30 };
export const normalizeAccountJoin = (v: unknown): AccountJoinCfg => ({ days: n(o(v).days, 30, 1, 365) });
export const normalizePointGifts = (v: unknown): PointGiftsCfg => { const min = n(o(v).min, 5, 1, 1000), max = Math.max(min, n(o(v).max, 100, 1, 5000)); return { min, max, month: Math.max(max, n(o(v).month, 200, 1, 20000)), days: n(o(v).days, 30, 1, 180) }; };
/** «Capricorn, it's your turn» (C23): the discount of the sign the Sun is in. The codes are written by saveSignFeast() and are good from ingress to ingress; «until» = the last day covered. */
export type SignFeastCfg = { on: boolean; percent: number; until: string };
export const SIGN_FEAST: SignFeastCfg = { on: false, percent: 10, until: "" };
export const normalizeSignFeast = (v: unknown): SignFeastCfg => ({ on: o(v).on === true, percent: n(o(v).percent, 10, 1, 50), until: typeof o(v).until === "string" ? (o(v).until as string).slice(0, 30) : "" });
export const feastCode = (sign: string, percent: number) => `${sign.toUpperCase()}-${percent}`;
