import { SITE_URL } from "./site-url";

const GEN_FAR = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/media\/gen\//;
/**
 * The house's own pictures always go through /gen (server copy first): an address of Storage saved in a setting or in a deck would be
 * fetched from Supabase again after every deploy, and the free plan has 5 GB a month (24/12/2026).
 */
export const homeUrl = <T extends string | null | undefined>(u: T): T => (typeof u === "string" ? (u.replace(GEN_FAR, `${SITE_URL}/gen/`) as T) : u);
export const homeUrls = (o: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(o).map(([k, u]) => [k, homeUrl(u)]));
