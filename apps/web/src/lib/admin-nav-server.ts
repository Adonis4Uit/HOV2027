import { cache } from "react";
import { getAdmin } from "./admin";
import { ACCESS } from "./admin-i18n";
import { normalizeAdminNav } from "./admin-nav";
import { getMaster, masterBinds } from "./master";
import { getSettings } from "./settings";

/** The sections this person may open, their original names and the two menus (shared and own). Used by layout and editor. */
export const getAdminNav = cache(async () => {
  const { supabase, user, profile, role, d, lang } = await getAdmin();
  const isSuper = !!(profile as { super?: boolean } | null)?.super;
  // Master options: sections the super admin turned off disappear for everyone else (the super admin still sees them).
  const master = await getMaster();
  const off = master.off.filter((s) => s !== "overview");
  const bound = masterBinds(master, isSuper);
  const ft = (await getSettings()).features, gone = [ft.manyAtOnce === false && "many", ft.adminCombos === false && "combos"];
  const sections = [...(Object.keys(ACCESS) as string[]).filter((s) => !gone.includes(s)).filter((s) => (role === "admin" || (ACCESS[s] as string[]).includes(role)) && (!bound || !off.includes(s))), ...(isSuper ? ["master"] : [])];
  const names: Record<string, string> = { ...(d.nav as Record<string, string>), master: lang === "it" ? "Opzioni master" : lang === "pl" ? "Opcje master" : "Master options" };
  const [a, b] = await Promise.all([
    supabase.from("site_settings").select("value").eq("key", "admin_nav").maybeSingle(),
    user ? supabase.from("admin_prefs").select("*").eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const own = (b.data as { nav?: unknown } | null)?.nav;
  return { sections, names, off, bound, isSuper, shared: normalizeAdminNav((a.data as { value?: unknown } | null)?.value), phrases: (b.data as { phrases?: unknown } | null)?.phrases ?? null, combos: (b.data as { combos?: unknown } | null)?.combos ?? null, favs: (b.data as { favs?: unknown } | null)?.favs ?? null, mine: own ? normalizeAdminNav(own) : null };
});
