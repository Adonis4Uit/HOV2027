/** How the people of the team appear on the site (N90): titles given by an administrator, name, photo and words written by them. */
import type { L3 } from "./desks";
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export const TITLES = ["astrologer", "tarot", "numerology", "matrix", "stylist", "host"] as const;
export type Title = (typeof TITLES)[number];
export const TITLE_NAME: Record<Title, L3> = {
  astrologer: l("Astrologia", "Astrology", "Astrologia"), tarot: l("Tarot", "Tarot", "Tarocchi"), numerology: l("Numerologia", "Numerology", "Numerologia"),
  matrix: l("Matryca Przeznaczenia", "Destiny Matrix", "Matrice del Destino"), stylist: l("Styl i moda", "Style and fashion", "Stile e moda"), host: l("Opieka nad klientkami", "Client care", "Accoglienza"),
};
export type StaffCard = { user_id: string; titles: Title[]; name: string; photo: string | null; /** Her profile picture, kept by the database: seen when there is no photo. */ face?: string | null; bio: Partial<L3>; shown: boolean; live: boolean; at_table: string | null; sort: number };
export const STAFF_COLS = "user_id, titles, name, photo, face, bio, shown, live, at_table, sort";
export const titlesOf = (c: { titles?: string[] | null }, lang: string) => (c.titles ?? []).flatMap((x) => (x in TITLE_NAME ? [TITLE_NAME[x as Title][lang as "pl"] ?? TITLE_NAME[x as Title].en] : []));
export const bioOf = (c: { bio?: Partial<L3> | null }, lang: string) => c.bio?.[lang as "pl"] || c.bio?.pl || c.bio?.it || c.bio?.en || "";
/** At the table now: she said so in her panel, for two hours at a time. */
export const atTable = (c: { live?: boolean; at_table?: string | null }) => !!c.live && !!c.at_table && +new Date(c.at_table) > Date.now();
