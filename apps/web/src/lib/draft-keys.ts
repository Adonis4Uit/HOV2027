/**
 * E23 «Draft and publish»: what goes into the draft instead of straight onto the site while the draft is open.
 * Texts and pictures always; of the settings only those that change how the site looks. Prices, switches, payments and the rest are saved at once, as always.
 */
import type { L3 } from "@/lib/admin-index";
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });

export const DRAFT_SETTINGS: Record<string, { name: L3; href: string }> = {
  site_theme: { name: l("Kolory i wygląd strony", "Colours and look of the site", "Colori e aspetto del sito"), href: "/admin/theme" },
  page_look: { name: l("Wygląd pojedynczych stron", "Look of single pages", "Aspetto delle singole pagine"), href: "/admin/menus" },
  header_style: { name: l("Styl nagłówka", "Style of the header", "Stile della testata"), href: "/admin/menus" },
  zodiac_style: { name: l("Styl znaków zodiaku", "Style of the zodiac signs", "Stile dei segni zodiacali"), href: "/admin/astro" },
  announcement: { name: l("Pasek z ogłoszeniem", "Announcement strip", "Striscia degli annunci"), href: "/admin/settings" },
  hero_video: { name: l("Film na początku strony głównej", "Video at the top of the home page", "Video in cima alla home"), href: "/admin/media" },
  page_videos: { name: l("Filmy na stronach", "Videos of the pages", "Video delle pagine"), href: "/admin/media" },
  media_defaults: { name: l("Zestaw obrazów", "Set of pictures", "Set di immagini"), href: "/admin/media" },
  home_blocks: { name: l("Układ strony głównej", "Layout of the home page", "Composizione della home"), href: "/admin/sections" },
  nav: { name: l("Menu główne", "Main menu", "Menu principale"), href: "/admin/menus" },
  nav_extra: { name: l("Menu dodatkowe", "Extra menu", "Menu extra"), href: "/admin/menus" },
  menu_groups: { name: l("Grupy w menu", "Groups in the menu", "Gruppi del menu"), href: "/admin/menus" },
  mobile_menu: { name: l("Menu na telefonie", "Menu on the phone", "Menu sul telefono"), href: "/admin/menus" },
  bottom_nav: { name: l("Dolny pasek na telefonie", "Bottom bar on the phone", "Barra in basso sul telefono"), href: "/admin/menus" },
  bottom_icon_set: { name: l("Ikony dolnego paska", "Icons of the bottom bar", "Icone della barra in basso"), href: "/admin/menus" },
  float_dock: { name: l("Wachlarz skrótów", "Fan of shortcuts", "Ventaglio delle scorciatoie"), href: "/admin/menus" },
  footer: { name: l("Stopka", "Footer", "Piè di pagina"), href: "/admin/menus" },
};
export const draftable = (key: string) => key in DRAFT_SETTINGS;

export type Drafts = { text: Record<string, Record<string, string | null>>; setting: Record<string, unknown>; media: Record<string, string | null> };
/** Filled by lib/drafts.ts on the server (it needs next/headers, which files shared with the browser can't import). */
type G = typeof globalThis & { __hovDrafts?: () => Promise<Drafts | null> };
export const setDraftReader = (f: () => Promise<Drafts | null>) => { (globalThis as G).__hovDrafts = f; };
/** The draft, only for the administrator who has opened it; null for everybody else. */
export const readDrafts = async (): Promise<Drafts | null> => { try { return (await (globalThis as G).__hovDrafts?.()) ?? null; } catch { return null; } };
