/**
 * HOV APP promotions (Admin › HOV APP › Promotions), saved in `site_settings.app_promo` and read by the database
 * functions `app_promo_join` (trial days), `app_birthday_gift` and `app_invite_redeem`. 0 = switched off.
 */
export type AppPromo = {
  /** Premium days given once, at the first visit of a new member. */ trialDays: number;
  /** Venus Point given once a year, from the birthday (on the first visit of the day or later, within 7 days). */ birthdayVp: number;
  /** Venus Point to the member who invited. */ inviteVp: number;
  /** Venus Point to the friend who joined with the code. */ friendVp: number;
  /** How many friends can bring Venus Point to one member. */ inviteMax: number;
};
export const APP_PROMO_DEFAULT: AppPromo = { trialDays: 0, birthdayVp: 0, inviteVp: 0, friendVp: 0, inviteMax: 10 };
const int = (v: unknown, max: number, f: number) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Math.max(0, Math.min(max, Math.round(Number(v)))) : f);
export function normalizeAppPromo(v: unknown): AppPromo {
  const o = (v ?? {}) as Partial<AppPromo>;
  return { trialDays: int(o.trialDays, 90, 0), birthdayVp: int(o.birthdayVp, 500, 0), inviteVp: int(o.inviteVp, 500, 0), friendVp: int(o.friendVp, 500, 0), inviteMax: int(o.inviteMax, 100, 10) };
}
/** The invite code of a member: the first 10 characters of the account id, upper case. */
export const inviteCode = (id: string) => id.replace(/-/g, "").slice(0, 10).toUpperCase();
