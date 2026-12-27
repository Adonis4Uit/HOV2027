// G20 · See with their eyes. An administrator looks at the site, the app, the dashboard and the panels as another role or as another person of the team: menus, doors and permissions of the pages follow.
// It only ever takes away: the database keeps checking the real account. Kept in a session cookie of this browser, gone when it closes.
export const VIEW_COOKIE = "hov_as";
export type ViewAs = { role: string; scope?: string; desks?: string[]; super?: boolean; name?: string };
const ROLES = ["admin", "customer", "moderator", "editor", "shop_manager", "astrologer"], SCOPES = ["readings", "shop", "social"], DESKS = ["reader", "moderator", "shop", "content"];
export const writeViewAs = (v: ViewAs) => encodeURIComponent([v.role, v.scope ?? "", (v.desks ?? []).join(","), v.super ? "1" : "", (v.name ?? "").replace(/\|/g, " ").slice(0, 60)].join("|"));
export function readViewAs(raw: string | null | undefined): ViewAs | null {
  if (!raw) return null; let s = raw; try { s = decodeURIComponent(raw); } catch { return null; }
  const [role = "", scope = "", desks = "", sup = "", name = ""] = s.split("|"); if (!ROLES.includes(role)) return null;
  return { role, ...(SCOPES.includes(scope) && { scope }), desks: desks.split(",").filter((d) => DESKS.includes(d)), super: sup === "1", name: name.slice(0, 60) };
}
/** The profile as seen: only for a real administrator, and never more than she has. */
export function applyViewAs<T>(profile: T, raw: string | null | undefined): T {
  const p = profile as { role?: string | null; super?: boolean | null; blocked?: boolean | null } | null, v = readViewAs(raw);
  if (!p || p.role !== "admin" || p.blocked || !v) return profile;
  return { ...(profile as object), role: v.role, team_scope: v.scope ?? null, desks: v.desks ?? [], super: !!v.super && !!p.super } as T;
}
export const viewCookie = () => (typeof document === "undefined" ? null : (document.cookie.split("; ").find((c) => c.startsWith(`${VIEW_COOKIE}=`))?.slice(VIEW_COOKIE.length + 1) ?? null));
/** Starts (or with null ends) the look and opens the first page of that person. */
export function setViewAs(v: ViewAs | null, locale: string) {
  document.cookie = v ? `${VIEW_COOKIE}=${writeViewAs(v)}; path=/; samesite=lax` : `${VIEW_COOKIE}=; path=/; max-age=0; samesite=lax`;
  const team = v && (v.role !== "customer" || v.scope || v.desks?.length); location.assign(`/${locale}${!v || v.role === "admin" ? "/admin" : team ? "/desk" : "/"}`);
}
