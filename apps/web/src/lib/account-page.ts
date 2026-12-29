import type { IconName } from "@/components/icons/Icon";

/** The sections of the member's account: address, name (Account.nav), icon, group in the menu. */
export type AccountGroup = "home" | "sky" | "texts" | "shop" | "people" | "me";
export const ACCOUNT_TABS: { href: string; key: string; icon: IconName; group: AccountGroup }[] = [
  { href: "/account", key: "overview", icon: "dashboard", group: "home" },
  { href: "/account/venus", key: "venus", icon: "venus", group: "sky" },
  { href: "/account/profile", key: "profile", icon: "globe", group: "sky" },
  { href: "/account/passports", key: "passports", icon: "calculator", group: "sky" },
  { href: "/account/calendar", key: "calendar", icon: "moon", group: "sky" },
  { href: "/account/sky", key: "sky", icon: "sun", group: "sky" },
  { href: "/account/year", key: "year", icon: "star", group: "sky" },
  { href: "/account/reports", key: "reports", icon: "journal", group: "texts" },
  { href: "/account/readings", key: "readings", icon: "reading", group: "texts" },
  { href: "/account/tarot", key: "tarot", icon: "tarot", group: "texts" },
  { href: "/account/matrix", key: "matrix", icon: "matrix", group: "texts" },
  { href: "/account/found", key: "found", icon: "search", group: "texts" },
  { href: "/account/documents", key: "documents", icon: "orders", group: "texts" },
  { href: "/account/orders", key: "orders", icon: "bag", group: "shop" },
  { href: "/account/closet", key: "closet", icon: "shop", group: "shop" },
  { href: "/account/saved", key: "saved", icon: "filter", group: "texts" },
  { href: "/account/wishlist", key: "wishlist", icon: "heart", group: "shop" },
  { href: "/account/size", key: "size", icon: "atelier", group: "shop" },
  { href: "/account/style", key: "style", icon: "journal", group: "shop" },
  { href: "/account/style-consult", key: "consult", icon: "star", group: "shop" },
  { href: "/account/colours", key: "colours", icon: "venus", group: "shop" },
  { href: "/account/certificates", key: "certificates", icon: "shield", group: "shop" },
  { href: "/account/messages", key: "messages", icon: "mail", group: "people" },
  { href: "/account/community", key: "community", icon: "users", group: "people" },
  { href: "/account/club", key: "club", icon: "fire", group: "people" },
  { href: "/account/addresses", key: "addresses", icon: "truck", group: "me" },
  { href: "/account/devices", key: "devices", icon: "lock", group: "me" },
  { href: "/account/reminders", key: "reminders", icon: "moon", group: "me" },
  { href: "/account/privacy", key: "privacy", icon: "shield", group: "me" },
  { href: "/account/trash", key: "trash", icon: "trash", group: "me" },
  { href: "/account/settings", key: "settings", icon: "settings", group: "me" },
];
export const ACCOUNT_GROUPS: AccountGroup[] = ["home", "sky", "texts", "shop", "people", "me"];

/** The section an address belongs to (the longest match wins). */
export const accountTab = (path: string) =>
  ACCOUNT_TABS.filter((x) => (x.href === "/account" ? path === x.href : path === x.href || path.startsWith(`${x.href}/`))).sort((a, b) => b.href.length - a.href.length)[0] ?? ACCOUNT_TABS[0]!;

// The blocks of the overview: order and visibility from Admin › Sections (site_settings «account_page»).
export const ACCOUNT_BLOCK_KEYS = ["todo", "day", "week", "reports", "orders", "astro", "transits", "tiles", "points", "referral"] as const;
export type AccountBlockKey = (typeof ACCOUNT_BLOCK_KEYS)[number];
export type AccountBlock = { key: AccountBlockKey; visible: boolean };
export const ACCOUNT_BLOCKS_DEFAULT: AccountBlock[] = ACCOUNT_BLOCK_KEYS.map((key) => ({ key, visible: true }));
/** Saved order first; blocks added later go to the end; unknown keys dropped. */
export function normalizeAccountBlocks(v: unknown): AccountBlock[] {
  const seen = new Set<string>();
  const saved = (Array.isArray(v) ? (v as AccountBlock[]) : [])
    .filter((b) => b && (ACCOUNT_BLOCK_KEYS as readonly string[]).includes(b.key) && !seen.has(b.key) && !!seen.add(b.key))
    .map((b) => ({ key: b.key, visible: b.visible !== false }));
  return [...saved, ...ACCOUNT_BLOCKS_DEFAULT.filter((b) => !seen.has(b.key))];
}
