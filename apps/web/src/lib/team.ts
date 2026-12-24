/**
 * The three narrow roles (idea 56): a person who sees only one part of the dashboard.
 * In the database the account stays «customer» and carries `team_scope`; the database rules (has_scope) open only that
 * part. Here the scope becomes a role name of its own, so every check of the dashboard refuses the rest by itself.
 */
export const SCOPE_ROLES = { readings_only: "readings", shop_only: "shop", social_only: "social" } as const;
export type ScopeRole = keyof typeof SCOPE_ROLES;
export const isScopeRole = (r: string | null | undefined): r is ScopeRole => !!r && Object.hasOwn(SCOPE_ROLES, r);

type P = { role?: string | null; team_scope?: string | null; blocked?: boolean | null } | null | undefined;
/** The role to use for the dashboard: the real one, or the narrow one of a client account with a scope. */
export function roleOf(p: unknown): string {
  const x = p as P;
  const role = x?.role ?? "customer";
  if (role !== "customer" || !x?.team_scope || x.blocked) return role;
  return (Object.keys(SCOPE_ROLES) as ScopeRole[]).find((k) => SCOPE_ROLES[k] === x.team_scope) ?? "customer";
}
/** Somebody who may open the dashboard, whole or in part. */
export const isTeam = (p: unknown) => roleOf(p) !== "customer";
