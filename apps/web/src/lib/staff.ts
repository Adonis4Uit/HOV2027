/** How the people of the team appear on the site (N90): titles given by an administrator, name, photo and words written by them. */
import type { L3 } from "./desks";
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export const TITLES = ["astrologer", "tarot", "numerology", "matrix", "stylist", "host"] as const;
export type Title = (typeof TITLES)[number];
export const TITLE_NAME: Record<Title, L3> = {
  astrologer: l("Astrologia", "Astrology", "Astrologia"), tarot: l("Tarot", "Tarot", "Tarocchi"), numerology: l("Numerologia", "Numerology", "Numerologia"),
  matrix: l("Matryca Przeznaczenia", "Destiny Matrix", "Matrice del Destino"), stylist: l("Styl i moda", "Style and fashion", "Stile e moda"), host: l("Opieka nad klientkami", "Client care", "Accoglienza"),
};
export type StaffCard = { user_id: string; titles: Title[]; name: string; photo: string | null; /** Her profile picture, kept by the database: seen when there is no photo. */ face?: string | null; bio: Partial<L3>; shown: boolean; live: boolean; at_table: string | null; sort: number; /** Her own page: /readers/<slug> (N96). */ slug?: string | null; langs?: string[] | null; /** How a reading with her goes, in her words. */ how?: Partial<L3> | null; page?: boolean; /** A short pause: she is back then. */ back_at?: string | null };
export const STAFF_COLS = "user_id, titles, name, photo, face, bio, shown, live, at_table, sort, slug, langs, how, page, back_at";
export const titlesOf = (c: { titles?: string[] | null }, lang: string) => (c.titles ?? []).flatMap((x) => (x in TITLE_NAME ? [TITLE_NAME[x as Title][lang as "pl"] ?? TITLE_NAME[x as Title].en] : []));
/** The address of her page, when she has one. */
export const pageOf = (c: { slug?: string | null; shown?: boolean; page?: boolean }, app?: boolean) => (c.slug && c.shown !== false && c.page !== false ? `${app ? "/hovapp" : ""}/readers/${c.slug}` : null);
/** Languages somebody of the team can read in. */
export const TEAM_LANGS = ["pl", "en", "it", "de", "fr", "es", "uk", "ru", "pt"] as const;
export const langName = (code: string, locale: string) => { try { return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code; } catch { return code; } };
export const bioOf = (c: { bio?: Partial<L3> | null }, lang: string) => c.bio?.[lang as "pl"] || c.bio?.pl || c.bio?.it || c.bio?.en || "";
/** At the table now: she said so in her panel, for two hours at a time. */
export const atTable = (c: { live?: boolean; at_table?: string | null }) => !!c.live && !!c.at_table && +new Date(c.at_table) > Date.now();
