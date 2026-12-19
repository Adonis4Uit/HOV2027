import type { IconName } from "@/components/icons/Icon";

/** Navigation and footer, editable in the dashboard (Site editor). Labels fall back to the site texts. */
export type L = "pl" | "en" | "it";
export type Label = Partial<Record<L, string>>;
/** `children`: a sub-menu that opens under the entry on hover (computer); the phone menu lists them as ordinary entries after it. */
export type NavItem = { href: string; key?: string; label?: Label; icon?: IconName; /** The owner's own icon (a picture in Storage); it wins over `icon`. */ iconUrl?: string; visible: boolean; shopOnly?: boolean; children?: NavItem[] };
export type FooterCol = { key?: string; title?: Label; links: NavItem[]; visible: boolean; shopOnly?: boolean };
export type PaymentMethod = { name: string; image?: string; visible: boolean };

export const NAV_DEFAULT: NavItem[] = [
  { href: "/shop", key: "shop", icon: "shop", visible: true, shopOnly: true },
  { href: "/venus", key: "venus", icon: "venus", visible: true },
  { href: "/astrology", key: "astrology", icon: "star", visible: true, children: [
    { href: "/matrix", key: "matrix", icon: "matrix", visible: true },
    { href: "/numerology", key: "numerology", icon: "numerology", visible: true },
  ] },
  { href: "/extra", key: "extra", icon: "plus", visible: true },
  { href: "/drops", key: "drops", icon: "drops", visible: true, shopOnly: true },
  { href: "/atelier", key: "atelier", icon: "atelier", visible: true },
  { href: "/journal", key: "journal", icon: "journal", visible: true },
  { href: "/social", key: "social", icon: "social", visible: true, children: [
    { href: "/salon", key: "salon", icon: "users", visible: true },
  ] },
];

export const NAV_EXTRA_DEFAULT: NavItem[] = [
  { href: "/calculator", key: "calculator", icon: "calculator", visible: true },
  { href: "/calculators", key: "calculators", icon: "calculator", visible: true },
  { href: "/matrix/energy", key: "energies", icon: "matrix", visible: true },
  { href: "/numbers", key: "numbers", icon: "search", visible: true },
  { href: "/numerology", key: "numerology", icon: "numerology", visible: true },
  { href: "/tarot", key: "tarot", icon: "tarot", visible: true },
  { href: "/readings", key: "readings", icon: "reading", visible: true },
  { href: "/reports", key: "reports", icon: "journal", visible: true },
  { href: "/gifts", key: "gifts", icon: "gift", visible: true },
  { href: "/scanner", key: "scanner", icon: "search", visible: true },
  { href: "/fitting", key: "fitting", icon: "atelier", visible: true },
  { href: "/about", key: "about", icon: "heart", visible: true },
  { href: "/social", key: "social", icon: "social", visible: true },
  { href: "/salon", key: "salon", icon: "users", visible: true },
  { href: "/account", key: "account", icon: "account", visible: true },
];

const l = (href: string, key: string): NavItem => ({ href, key, visible: true });
export const FOOTER_DEFAULT: FooterCol[] = [
  { key: "boutique", visible: true, shopOnly: true, links: [l("/shop", "shopAll"), l("/shop/sold", "sold"), l("/drops", "drops"), l("/gifts", "gifts"), l("/scanner", "scanner"), l("/fitting", "fitting"), l("/account/wishlist", "wishlist")] },
  { key: "house", visible: true, links: [l("/about", "about"), l("/venus", "guide"), l("/journal", "journal"), l("/zine", "zine"), l("/atelier", "atelier"), l("/calculator", "calculator"), l("/social", "social"), l("/salon", "salon"), l("/help", "help")] },
  { key: "oracle", visible: true, links: [l("/astrology", "astrology"), l("/matrix", "matrix"), l("/numerology", "numerology"), l("/tarot", "tarot"), l("/readings", "readings"), l("/reports", "reports"), l("/calculators", "calculators"), l("/matrix/energy", "energies"), l("/numbers", "numbers"), l("/hovapp", "hovapp")] },
  { key: "care", visible: true, links: [l("/account", "account"), l("/shipping", "shipping"), l("/privacy", "privacy"), l("/terms", "terms")] },
];

/** Marks bundled in /public/payments (official files), by lowercase name. */
export const PAYMENT_FILES: Record<string, string> = {
  visa: "/payments/visa.svg", mastercard: "/payments/mastercard.svg", maestro: "/payments/maestro.svg", paypal: "/payments/paypal.svg",
  amex: "/payments/amex.svg", "american express": "/payments/amex.svg", "apple pay": "/payments/applepay.svg", applepay: "/payments/applepay.svg",
  "google pay": "/payments/googlepay.svg", googlepay: "/payments/googlepay.svg",
};
export const PAYMENT_DEFAULT: PaymentMethod[] = ["Visa", "Mastercard", "BLIK", "Przelewy24", "PayPal", "Apple Pay", "Google Pay"].map((name) => ({ name, visible: true }));

/** Old settings kept the methods as plain names. */
export const normalizeMethods = (v: unknown): PaymentMethod[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === "string" ? { name: x, visible: true } : (x as PaymentMethod))).filter((x) => x?.name) : PAYMENT_DEFAULT;

export const labelOf = (item: { key?: string; label?: Label; href?: string }, locale: string, t: (k: string) => string) =>
  item.label?.[locale as L]?.trim() || (item.key ? safe(t, item.key) : "") || item.label?.en || item.href || "";
function safe(t: (k: string) => string, k: string) {
  try {
    return t(k);
  } catch {
    return k;
  }
}
