import type { L3 } from "./whats-new";

/**
 * The menu of the dashboard, editable from Admin › Admin Panel Editor: order, groups, names, icons, hidden entries and a few
 * looks. Two copies: for everyone (site_settings «admin_nav») and for one administrator (admin_prefs.nav), which wins.
 * Hiding an entry only tidies the menu: who may open what is still decided by the roles and by the Master options.
 */
export type AdminNavGroup = { id: string; name: Partial<L3>; items: string[]; closed?: boolean };
export type AdminNavCfg = {
  groups: AdminNavGroup[];
  hidden: string[];
  labels: Record<string, Partial<L3>>;
  icons: Record<string, string>;
  /** Colour of the active entry and of the group names. */
  accent: string;
  /** Background of the side menu. */
  rail: string;
  compact: boolean;
  showIcons: boolean;
  /** My favourites (up to five pages) on top of the menu. */
  favs: boolean;
  /** Section opened by the «Admin» link instead of the overview. */
  start: string;
};
export const ADMIN_NAV_DEFAULT: AdminNavCfg = { groups: [], hidden: [], labels: {}, icons: {}, accent: "#C6A15B", rail: "#111014", compact: false, showIcons: true, favs: true, start: "overview" };
/** Never hidden: without them one could not come back. */
export const NAV_KEEP = ["overview", "paneleditor"];

const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
/** A ready order in groups, offered by the editor. */
export const ADMIN_NAV_GROUPED: AdminNavGroup[] = [
  { id: "g-home", name: l("Na co dzień", "Every day", "Ogni giorno"), items: ["overview", "today", "control", "many", "plan", "inbox", "news", "options", "interactive", "stats", "orders", "readings", "reports", "users", "desks"] },
  { id: "g-shop", name: l("Sklep", "Shop", "Negozio"), items: ["products", "categories", "discounts", "extras", "tailoring"] },
  { id: "g-write", name: l("Treści", "Contents", "Contenuti"), items: ["astro", "journal", "zine", "podcast", "pages", "content", "venustraits", "oracle", "help", "media", "files"] },
  { id: "g-talk", name: l("Kontakt z klientami", "Talking to clients", "Contatto con i clienti"), items: ["notifications", "emails", "letters", "newsletter", "social", "community"] },
  { id: "g-ai", name: l("AI i aplikacja", "AI and app", "IA e app"), items: ["aieasy", "ai", "aistudio", "hovapp", "plus", "lab"] },
  { id: "g-look", name: l("Wygląd strony", "Look of the site", "Aspetto del sito"), items: ["site", "sections", "menus", "theme", "notices", "sitemap"] },
  { id: "g-tech", name: l("Ustawienia i testy", "Settings and tests", "Impostazioni e prove"), items: ["settings", "legal", "labtest", "combos", "paneleditor", "guides", "master"] },
];

const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
const names = (v: unknown): Partial<L3> => Object.fromEntries((["pl", "en", "it"] as const).map((k) => [k, String((v as L3 | null)?.[k] ?? "").trim().slice(0, 40)]).filter(([, x]) => x));
const key = (v: unknown) => typeof v === "string" && /^[a-z0-9-]{1,30}$/i.test(v);

export function normalizeAdminNav(v: unknown): AdminNavCfg {
  const o = (v && typeof v === "object" ? v : {}) as Partial<AdminNavCfg>;
  const rec = <T,>(r: unknown, f: (x: unknown) => T): Record<string, T> => Object.fromEntries(Object.entries((r && typeof r === "object" ? r : {}) as Record<string, unknown>).filter(([k]) => key(k)).slice(0, 80).map(([k, x]) => [k, f(x)]));
  return {
    groups: (Array.isArray(o.groups) ? o.groups : []).slice(0, 20).map((g, i) => ({ id: key(g?.id) ? g.id : `g${i}`, name: names(g?.name), items: [...new Set((Array.isArray(g?.items) ? g.items : []).filter(key))].slice(0, 80), closed: g?.closed === true })),
    hidden: (Array.isArray(o.hidden) ? o.hidden : []).filter((x) => key(x) && !NAV_KEEP.includes(x)),
    labels: rec(o.labels, names),
    icons: rec(o.icons, (x) => String(x ?? "").slice(0, 40)),
    accent: hex(o.accent, ADMIN_NAV_DEFAULT.accent),
    rail: hex(o.rail, ADMIN_NAV_DEFAULT.rail),
    compact: o.compact === true,
    showIcons: o.showIcons !== false,
    favs: o.favs !== false,
    start: key(o.start) ? o.start! : "overview",
  };
}

/**
 * The groups to draw for the sections this person may open: the saved ones first (each section once), then the sections
 * added to the site after the menu was saved, at the end of the group that holds their neighbour, or in a last group.
 */
export function navGroups(cfg: AdminNavCfg, sections: string[], withHidden = false): AdminNavGroup[] {
  if (!cfg.groups.length) return [{ id: "all", name: {}, items: sections.filter((s) => withHidden || !cfg.hidden.includes(s)) }];
  const left = new Set(sections);
  const out = cfg.groups.map((g) => ({ ...g, items: g.items.filter((s) => left.delete(s)) }));
  for (const s of [...left]) {
    const before = sections.slice(0, sections.indexOf(s)).reverse().find((x) => out.some((g) => g.items.includes(x)));
    const g = out.find((x) => before && x.items.includes(before)) ?? out[out.length - 1]!;
    g.items = before && g.items.includes(before) ? g.items.flatMap((x) => (x === before ? [x, s] : [x])) : [...g.items, s];
  }
  return withHidden ? out : out.map((g) => ({ ...g, items: g.items.filter((s) => !cfg.hidden.includes(s)) })).filter((g) => g.items.length);
}
