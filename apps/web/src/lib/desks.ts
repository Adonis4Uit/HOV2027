/**
 * The working panels (N90, 26/12/2026). The administration is one panel and only administrators have it. Whoever works with us gets a panel of
 * her own, with its own address, menu and colours: /desk/reader, /desk/moderator, /desk/shop, /desk/content. A person can have more than one
 * (profiles.desks, ticks in Admin, Users). What each panel contains, its name and its colour: Admin, Panels of the team (setting «desks»).
 */
import type { IconName } from "@/components/icons/Icon";

export type DeskId = "reader" | "moderator" | "shop" | "content";
export type L3 = { pl: string; en: string; it: string };
export const DESK_IDS: DeskId[] = ["reader", "moderator", "shop", "content"];
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
/** An entry of a panel. `admin`: the section of the administration it shows (same tools, inside this panel); without it, a page made for the panel. `off`: hidden until switched on. */
export type DeskItem = { id: string; icon: IconName; name: L3; admin?: string; off?: boolean; /** Always there: the panel cannot work without it. */ fixed?: boolean; /** Where the number of things waiting comes from (desk_todo). */ todo?: string };
export type DeskDef = { id: DeskId; name: L3; lead: L3; color: string; icon: IconName; items: DeskItem[] };

export const DESKS: Record<DeskId, DeskDef> = {
  reader: {
    id: "reader", icon: "tarot", color: "#4A1733", name: l("Panel astrologii", "Astrologer's panel", "Pannello Astrologia"),
    lead: l("Czytania do napisania, stół na żywo i osoby, dla których czytasz.", "The readings to write, the live table and the people you read for.", "Le letture da scrivere, il tavolo dal vivo e le persone per cui leggi."),
    items: [
      { id: "queue", icon: "reading", fixed: true, name: l("Do napisania", "To write", "Da scrivere"), todo: "write" },
      { id: "live", icon: "users", name: l("Stół na żywo", "Live table", "Tavolo dal vivo"), todo: "live" },
      { id: "style", icon: "star", admin: "style", name: l("Konsultacje stylu", "Consultations of style", "Consulenze di stile") },
      { id: "clients", icon: "venus", name: l("Klientki", "Clients", "Clienti") },
      { id: "phrases", icon: "edit", name: l("Gotowe zdania", "Ready phrases", "Frasi pronte") },
      { id: "readings", icon: "tarot", admin: "readings", fixed: true, name: l("Wszystkie odczyty", "All the readings", "Tutte le letture") },
      { id: "after", icon: "journal", name: l("Po czytaniu", "After the reading", "Dopo la lettura") },
      { id: "card", icon: "star", name: l("Moja wizytówka", "My card", "La mia scheda") },
      { id: "stats", icon: "chart", name: l("Moje liczby", "My figures", "Le mie statistiche") },
      { id: "guides", icon: "journal", admin: "guides", name: l("Przewodniki", "Guides", "Guide"), off: true },
    ],
  },
  moderator: {
    id: "moderator", icon: "shield", color: "#1F4A42", name: l("Panel moderacji", "Moderator's panel", "Pannello Moderazione"),
    lead: l("Opinie, pytania, wiadomości i zgłoszenia, wszystko, na co czeka odpowiedź.", "Reviews, questions, messages and reports: all that waits for an answer.", "Recensioni, domande, messaggi e segnalazioni: tutto quello che aspetta una risposta."),
    items: [
      { id: "community", icon: "users", admin: "community", name: l("Opinie i ściana", "Reviews and the wall", "Recensioni e muro"), todo: "reviews" },
      { id: "inbox", icon: "mail", admin: "inbox", name: l("Wiadomości", "Messages", "Messaggi"), todo: "messages" },
      { id: "help", icon: "reading", admin: "help", name: l("Pomoc i pytania", "Help and questions", "Aiuto e domande"), todo: "questions" },
      { id: "guides", icon: "journal", admin: "guides", name: l("Przewodniki", "Guides", "Guide") },
      { id: "users", icon: "venus", admin: "users", name: l("Osoby", "People", "Persone"), off: true },
      { id: "newsletter", icon: "mail", admin: "newsletter", name: l("Newsletter", "Newsletter", "Newsletter"), off: true },
    ],
  },
  shop: {
    id: "shop", icon: "shop", color: "#23324F", name: l("Panel sklepu", "Shop panel", "Pannello Negozio"),
    lead: l("Rzeczy, zdjęcia, zamówienia i zwroty.", "Pieces, photos, orders and returns.", "Capi, foto, ordini e resi."),
    items: [
      { id: "orders", icon: "orders", admin: "orders", name: l("Zamówienia", "Orders", "Ordini"), todo: "ship" },
      { id: "products", icon: "shop", admin: "products", name: l("Rzeczy", "Pieces", "Capi"), todo: "drafts" },
      { id: "categories", icon: "filter", admin: "categories", name: l("Kategorie", "Categories", "Categorie") },
      { id: "discounts", icon: "gift", admin: "discounts", name: l("Zniżki", "Discounts", "Sconti") },
      { id: "inbox", icon: "mail", admin: "inbox", name: l("Wiadomości", "Messages", "Messaggi") },
      { id: "media", icon: "upload", admin: "media", name: l("Zdjęcia strony", "Pictures of the site", "Immagini del sito"), off: true },
      { id: "stats", icon: "chart", admin: "stats", name: l("Statystyki", "Figures", "Statistiche"), off: true },
      { id: "letters", icon: "mail", admin: "letters", name: l("Listy do grup", "Letters to groups", "Lettere ai gruppi"), off: true },
      { id: "guides", icon: "journal", admin: "guides", name: l("Przewodniki", "Guides", "Guide") },
    ],
  },
  content: {
    id: "content", icon: "journal", color: "#6B3420", name: l("Panel treści i social mediów", "Contents and social panel", "Pannello Contenuti e social"),
    lead: l("Journal, teksty strony, newsletter i social media.", "The journal, the words of the site, newsletter and social networks.", "Il journal, i testi del sito, newsletter e social."),
    items: [
      { id: "journal", icon: "journal", admin: "journal", name: l("Journal", "Journal", "Journal"), todo: "articles" },
      { id: "social", icon: "social", admin: "social", name: l("Social media", "Social networks", "Social") },
      { id: "content", icon: "edit", admin: "content", name: l("Teksty strony", "Words of the site", "Testi del sito") },
      { id: "letters", icon: "mail", admin: "letters", name: l("Newsletter i listy", "Newsletter and letters", "Newsletter e lettere") },
      { id: "plan", icon: "sun", admin: "plan", name: l("Program", "Plan", "Programma") },
      { id: "media", icon: "upload", admin: "media", name: l("Obrazy", "Pictures", "Immagini") },
      { id: "zine", icon: "journal", admin: "zine", name: l("Magazyn", "Magazine", "Rivista"), off: true },
      { id: "podcast", icon: "journal", admin: "podcast", name: l("Podcast", "Podcast", "Podcast"), off: true },
      { id: "pages", icon: "reading", admin: "pages", name: l("Strony", "Pages", "Pagine"), off: true },
      { id: "guides", icon: "journal", admin: "guides", name: l("Przewodniki", "Guides", "Guide") },
    ],
  },
};

/** What an administrator changed in a panel: name, colour, words on its first page, entries switched away from their starting state. */
export type DeskCfg = { name: Partial<L3>; color: string; note: Partial<L3>; flip: string[] };
export type DesksCfg = Record<DeskId, DeskCfg>;
const words = (v: unknown, max: number): Partial<L3> => Object.fromEntries((["pl", "en", "it"] as const).map((k) => [k, String((v as L3 | null)?.[k] ?? "").trim().slice(0, max)]).filter(([, x]) => x));
export function normalizeDesks(v: unknown): DesksCfg {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, Partial<DeskCfg> | undefined>;
  return Object.fromEntries(DESK_IDS.map((d) => {
    const x = o[d] ?? {}, ids = DESKS[d].items.map((i) => i.id);
    return [d, { name: words(x.name, 50), color: /^#[0-9a-f]{6}$/i.test(x.color ?? "") ? x.color! : "", note: words(x.note, 1200), flip: (Array.isArray(x.flip) ? x.flip : []).filter((i) => ids.includes(i)) }];
  })) as DesksCfg;
}
export const deskItems = (d: DeskId, cfg: DesksCfg) => DESKS[d].items.filter((i) => i.fixed || !!i.off === cfg[d].flip.includes(i.id));
export const isDesk = (v: unknown): v is DeskId => typeof v === "string" && (DESK_IDS as string[]).includes(v);

/** «/admin/journal/new» seen from a panel becomes «/desk/content/journal/new»; null when none of these panels has that section. */
export function toDesk(path: string, desks: { id: DeskId; items: string[] }[], now?: DeskId): string | null {
  const m = /^\/admin(?:\/([a-z0-9-]+))?([^?#]*)?(\?[^#]*)?(#.*)?$/.exec(path); if (!m) return null;
  const order = [...desks].sort((a, b) => Number(b.id === now) - Number(a.id === now)), tail = `${m[2] ?? ""}${m[3] ?? ""}${m[4] ?? ""}`;
  if (!m[1]) return order[0] ? `/desk/${order[0].id}` : null;
  const d = order.find((x) => DESKS[x.id].items.some((i) => i.admin === m[1] && x.items.includes(i.id)));
  return d ? `/desk/${d.id}/${m[1]}${tail}` : null;
}
/** For the tools shared with the administration that open a page by themselves: stays in the panel where one is working. */
export function hereAdmin(path: string): string {
  const m = typeof location === "undefined" ? null : /\/desk\/(reader|moderator|shop|content)(\/|$)/.exec(location.pathname);
  return m ? toDesk(path, [{ id: m[1] as DeskId, items: DESKS[m[1] as DeskId].items.map((i) => i.id) }]) ?? path : path;
}
