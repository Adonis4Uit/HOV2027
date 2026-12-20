/** Phone menu groups (Astrology and oracle, Boutique, House and community, More): open or closed when a visitor first sees them. */
export const MENU_GROUP_KEYS = ["grpOracle", "grpBoutique", "grpHouse", "grpMore"] as const;
export type MenuGroupKey = (typeof MENU_GROUP_KEYS)[number];
export type MenuGroups = { open: Record<MenuGroupKey, boolean>; remember: boolean };
export const MENU_GROUPS_DEFAULT: MenuGroups = { open: { grpOracle: true, grpBoutique: true, grpHouse: true, grpMore: true }, remember: true };
export function normalizeMenuGroups(v: unknown): MenuGroups {
  const o = (v && typeof v === "object" ? v : {}) as { open?: Record<string, unknown>; remember?: unknown };
  const open = { ...MENU_GROUPS_DEFAULT.open };
  for (const k of MENU_GROUP_KEYS) if (typeof o.open?.[k] === "boolean") open[k] = o.open[k] as boolean;
  return { open, remember: o.remember !== false };
}
