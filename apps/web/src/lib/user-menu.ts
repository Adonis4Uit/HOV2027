import type { IconName } from "@/components/icons/Icon";

/**
 * The member menu (avatar in the header) and the account part of the phone menu.
 * Edited in Admin › Menus › Member menu (settings key `user_menu`). No server imports here:
 * the header (client) reads it.
 */
export type UL = "pl" | "en" | "it";
export type ULabel = Partial<Record<UL, string>>;
/** list = ordinary line · dark = like Admin dashboard · soft = pale highlighted bar · pill = rounded like HOV APP */
export type UMStyle = "list" | "dark" | "soft" | "pill";
export type UMItem = {
  id: string;
  href: string;
  /** Built-in text (AccountMenu.<key>); a custom label wins. */
  key?: string;
  label?: ULabel;
  icon?: IconName;
  iconUrl?: string;
  visible: boolean;
  style: UMStyle;
  /** Only staff (editors, managers, admins) see it. */
  staff?: boolean;
  /** Also shown in the phone menu (burger), under the Admin bar. */
  mobile?: boolean;
  /** Shown only when the HOV APP is linked from the account menu (Admin › HOV APP). */
  hovapp?: boolean;
  newTab?: boolean;
  custom?: boolean;
};
export type UserMenu = {
  items: UMItem[];
  /** Name, avatar and role at the top. */
  head: boolean;
  role: boolean;
  sign: boolean;
  admin: { visible: boolean; label?: ULabel; style: "dark" | "soft"; mobile: boolean };
  logout: { visible: boolean; label?: ULabel };
  /** Width of the drop-down on computers, px. */
  width: number;
  /** Item text size, px. */
  size: number;
};

export const UM_STYLES: UMStyle[] = ["list", "dark", "soft", "pill"];

export const USER_MENU_DEFAULT: UserMenu = {
  head: true,
  role: true,
  sign: true,
  width: 300,
  size: 13,
  admin: { visible: true, style: "dark", mobile: true },
  logout: { visible: true },
  items: [
    { id: "overview", href: "/account", key: "overview", icon: "dashboard", visible: true, style: "soft", mobile: true },
    { id: "orders", href: "/account/orders", key: "orders", icon: "orders", visible: true, style: "list" },
    { id: "profile", href: "/account/profile", key: "profile", icon: "venus", visible: true, style: "list" },
    { id: "passports", href: "/account/passports", key: "passports", icon: "calculator", visible: true, style: "list" },
    { id: "readings", href: "/account/readings", key: "readings", icon: "reading", visible: true, style: "list" },
    { id: "reports", href: "/account/reports", key: "reports", icon: "journal", visible: true, style: "list" },
    { id: "wishlist", href: "/account/wishlist", key: "wishlist", icon: "heart", visible: true, style: "list" },
    { id: "matrix", href: "/matrix", key: "matrix", icon: "matrix", visible: true, style: "list" },
    { id: "salon", href: "/salon", key: "salon", icon: "users", visible: true, style: "list" },
    { id: "settings", href: "/account/settings", key: "settings", icon: "settings", visible: true, style: "list" },
    { id: "hovapp", href: "/hovapp", label: { pl: "HOV APP", en: "HOV APP", it: "HOV APP" }, icon: "venus", visible: true, style: "pill", hovapp: true },
  ],
};

const str = (v: unknown) => (typeof v === "string" ? v : undefined);
const lab = (v: unknown): ULabel | undefined => {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const r: ULabel = {};
  for (const l of ["pl", "en", "it"] as UL[]) if (typeof o[l] === "string" && (o[l] as string).trim()) r[l] = (o[l] as string).slice(0, 60);
  return Object.keys(r).length ? r : undefined;
};
const num = (v: unknown, d: number, a: number, b: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : d);

/** Reads what the dashboard saved; new built-in entries (added later) are put back where they belong. */
export function normalizeUserMenu(v: unknown): UserMenu {
  const d = USER_MENU_DEFAULT;
  if (!v || typeof v !== "object") return structuredClone(d);
  const o = v as Record<string, unknown>;
  const raw = Array.isArray(o.items) ? (o.items as Record<string, unknown>[]) : [];
  const items: UMItem[] = [];
  for (const x of raw) {
    if (!x || typeof x !== "object") continue;
    const id = str(x.id);
    const href = str(x.href);
    if (!id || !href || items.some((i) => i.id === id)) continue;
    const base = d.items.find((i) => i.id === id);
    items.push({
      id,
      href: href.slice(0, 300),
      key: base?.key,
      label: lab(x.label),
      icon: str(x.icon) as IconName | undefined,
      iconUrl: str(x.iconUrl),
      visible: x.visible !== false,
      style: (UM_STYLES as string[]).includes(x.style as string) ? (x.style as UMStyle) : base?.style ?? "list",
      staff: x.staff === true,
      mobile: x.mobile === true,
      hovapp: base?.hovapp,
      newTab: x.newTab === true,
      custom: !base,
    });
  }
  // built-in entries missing from the saved list go back after their neighbour
  d.items.forEach((b, i) => {
    if (items.some((x) => x.id === b.id)) return;
    const prev = d.items[i - 1];
    const at = prev ? items.findIndex((x) => x.id === prev.id) : -1;
    items.splice(at + 1, 0, { ...b });
  });
  const a = (o.admin ?? {}) as Record<string, unknown>;
  const lo = (o.logout ?? {}) as Record<string, unknown>;
  return {
    items,
    head: o.head !== false,
    role: o.role !== false,
    sign: o.sign !== false,
    width: num(o.width, d.width, 240, 420),
    size: num(o.size, d.size, 11, 17),
    admin: { visible: a.visible !== false, label: lab(a.label), style: a.style === "soft" ? "soft" : "dark", mobile: a.mobile !== false },
    logout: { visible: lo.visible !== false, label: lab(lo.label) },
  };
}
