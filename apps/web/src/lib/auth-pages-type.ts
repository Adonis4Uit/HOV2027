/**
 * Login, sign-up and password pages (Admin › Site editor › «Login and account»).
 * pic = the picture beside the form on a computer; band = a picture band above the form on a phone;
 * kicker = the small line above the title; lead = the sentence under the title. Texts are in Admin › Texts (Auth.*).
 */
export type AuthPages = { pic: boolean; band: boolean; kicker: boolean; lead: boolean };
export const AUTH_PAGES_DEFAULT: AuthPages = { pic: true, band: true, kicker: true, lead: true };

export function normalizeAuthPages(v: unknown): AuthPages {
  const o = (v && typeof v === "object" ? v : {}) as Partial<Record<keyof AuthPages, unknown>>;
  return { pic: o.pic !== false, band: o.band !== false, kicker: o.kicker !== false, lead: o.lead !== false };
}

