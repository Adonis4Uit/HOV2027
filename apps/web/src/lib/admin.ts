import { getLocale } from "next-intl/server";
import { adminDict, can, type ACCESS } from "./admin-i18n";
import { roleOf } from "./team";
import { getSession } from "./supabase/server";

/** Session, role and dashboard copy for an admin page (the layout already checked access). */
export async function getAdmin() {
  const { supabase, user, profile } = await getSession();
  const lang = await getLocale();
  const role = roleOf(profile);
  return { supabase, user, profile, role, lang, d: adminDict(lang), allowed: (s: keyof typeof ACCESS) => can(role, s) };
}
