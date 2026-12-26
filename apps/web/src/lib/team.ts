import type { DeskId } from "./desks";

/**
 * Who works with us. Administrators have the administration; the others have one or more panels (profiles.desks, lib/desks.ts) and never see the
 * administration. The roles of before (moderator, editor, shop manager, astrologer) and the three narrow ones keep working: each opens its panel.
 */
export const SCOPE_ROLES = { readings_only: "readings", shop_only: "shop", social_only: "social" } as const;
export type ScopeRole = keyof typeof SCOPE_ROLES;
export const isScopeRole = (r: string | null | undefined): r is ScopeRole => !!r && Object.hasOwn(SCOPE_ROLES, r);

type P = { role?: string | null; team_scope?: string | null; blocked?: boolean | null; desks?: string[] | null; super?: boolean | null } | null | undefined;
/** The role with which the tools of a panel check what may be done; the rules of the database say the same (has_role, has_scope). */
const AS: Record<DeskId, string> = { reader: "readings_only", moderator: "moderator", shop: "shop_manager", content: "editor" };
const OLD: Record<string, DeskId> = { moderator: "moderator", editor: "content", shop_manager: "shop", astrologer: "reader", readings_only: "reader", shop_only: "shop", social_only: "content" };
const ORDER: DeskId[] = ["reader", "moderator", "shop", "content"];

const single = (x: P): string => {
  const role = x?.role ?? "customer";
  if (role !== "customer" || !x?.team_scope || x.blocked) return role;
  return (Object.keys(SCOPE_ROLES) as ScopeRole[]).find((k) => SCOPE_ROLES[k] === x.team_scope) ?? "customer";
};
/** «admin», «customer», or what the person may do, joined with a plus («moderator+shop_manager»): read it with can() of lib/admin-i18n.ts. */
export function roleOf(p: unknown): string {
  const x = p as P, one = single(x);
  if (one === "admin" || !x?.desks?.length || x.blocked) return one;
  return [...new Set([...(one === "customer" ? [] : [one]), ...ORDER.filter((d) => x.desks!.includes(d)).map((d) => AS[d])])].join("+");
}
/** The panels of a person. The super administrator has every role; an administrator those ticked, or all when none is ticked (roles add up: N91b). */
export function desksOf(p: unknown): DeskId[] {
  const x = p as P, one = single(x);
  if (one === "admin") { const own = ORDER.filter((d) => x?.desks?.includes(d)); return x?.super || !own.length ? ORDER : own; }
  return ORDER.filter((d) => OLD[one] === d || (!x?.blocked && !!x?.desks?.includes(d)));
}
/** Somebody who may open the administration or a panel. */
export const isTeam = (p: unknown) => roleOf(p) !== "customer";
/** Where the «work» button leads: the administration, or one's own panel. */
export const workHref = (p: unknown) => (roleOf(p) === "admin" ? "/admin" : "/desk");
