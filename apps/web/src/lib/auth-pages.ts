import { cache } from "react";
import { normalizeAuthPages, AUTH_PAGES_DEFAULT, type AuthPages } from "./auth-pages-type";
import { createPublicClient } from "./supabase/public";

export { normalizeAuthPages, AUTH_PAGES_DEFAULT, type AuthPages };

export const getAuthPages = cache(async (): Promise<AuthPages> => {
  try {
    const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "auth_pages").maybeSingle();
    return normalizeAuthPages(data?.value);
  } catch {
    return AUTH_PAGES_DEFAULT;
  }
});
