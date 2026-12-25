import { cleanL3, type L3p } from "./l3";
/** The entrance page for Instagram (C44), setting «links_page»: buttons in the order chosen in Admin › Social. Two of them fill themselves. */
export type LinkItem = { id: string; kind: "link" | "pieces" | "article"; on: boolean; star?: boolean; href?: string; icon?: string; label: L3p; /** The house text of a ready button. */ text?: string };
export type LinksPage = { title: L3p; note: L3p; items: LinkItem[] };
export const LINK_ICONS = ["shop", "drops", "venus", "matrix", "tarot", "numerology", "calculator", "sun", "moon", "star", "journal", "gift", "heart", "account", "social", "globe"] as const;
export const LINKS_DEFAULT: LinksPage = {
  title: {}, note: {},
  items: [
    { id: "new", kind: "pieces", on: true, label: {}, text: "pieces" },
    { id: "shop", kind: "link", on: true, star: true, href: "/shop", icon: "shop", label: {}, text: "shop" },
    { id: "quiz", kind: "link", on: true, href: "/venus-quiz", icon: "venus", label: {}, text: "quiz" },
    { id: "matrix", kind: "link", on: true, href: "/matrix", icon: "matrix", label: {}, text: "matrix" },
    { id: "tarot", kind: "link", on: true, href: "/tarot", icon: "tarot", label: {}, text: "tarot" },
    { id: "article", kind: "article", on: true, label: {}, text: "article" },
    { id: "app", kind: "link", on: true, href: "/hovapp", icon: "star", label: {}, text: "app" },
  ],
};
export function normalizeLinks(v: unknown): LinksPage {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  if (!Array.isArray(o.items)) return LINKS_DEFAULT;
  const seen = new Set<string>();
  const items = o.items.slice(0, 24).map((r, i): LinkItem | null => {
    const x = (r ?? {}) as Record<string, unknown>, id = String(x.id ?? `l${i}`).replace(/[^\w-]/g, "").slice(0, 24) || `l${i}`;
    if (seen.has(id)) return null;
    seen.add(id);
    const kind = x.kind === "pieces" || x.kind === "article" ? x.kind : "link", href = typeof x.href === "string" ? x.href.trim().slice(0, 400) : "";
    if (kind === "link" && href && !/^(\/(?!\/)|https:\/\/)/.test(href)) return null;
    const house = LINKS_DEFAULT.items.find((d) => d.id === id);
    return { id, kind, on: x.on !== false, star: x.star === true, href, icon: (LINK_ICONS as readonly string[]).includes(String(x.icon)) ? String(x.icon) : "star", label: cleanL3(x.label, 80), ...(house?.text && { text: house.text }) };
  }).filter((x): x is LinkItem => !!x);
  return { title: cleanL3(o.title, 80), note: cleanL3(o.note, 240), items };
}
