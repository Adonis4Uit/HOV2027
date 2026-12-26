import "server-only";
import { cache } from "react";
import { getAdmin } from "./admin";
import { deskItems, DESKS, normalizeDesks, type DeskId, type DeskItem, type L3 } from "./desks";
import { desksOf } from "./team";

export type MyDesk = { id: DeskId; name: string; lead: string; note: string; color: string; icon: DeskItem["icon"]; items: { id: string; name: string; icon: DeskItem["icon"]; admin?: string; todo?: string }[] };
/** The panels of who is signed in, with the words, colours and entries chosen in the administration. */
export const getDesks = cache(async () => {
  const { supabase, user, profile, role, lang } = await getAdmin(), k = (lang === "en" || lang === "it" ? lang : "pl") as keyof L3;
  if (!user) return { supabase, user: null, profile, role, lang: k, mine: [] as MyDesk[] };
  const { data } = await supabase.from("site_settings").select("value").eq("key", "desks").maybeSingle(), cfg = normalizeDesks((data as { value?: unknown } | null)?.value);
  const mine: MyDesk[] = desksOf(profile).map((d) => ({ id: d, icon: DESKS[d].icon, color: cfg[d].color || DESKS[d].color, name: cfg[d].name[k] || DESKS[d].name[k], lead: DESKS[d].lead[k], note: cfg[d].note[k] || cfg[d].note.pl || cfg[d].note.it || cfg[d].note.en || "", items: deskItems(d, cfg).map((i) => ({ id: i.id, icon: i.icon, name: i.name[k], admin: i.admin, todo: i.todo })) }));
  return { supabase, user, profile, role, lang: k, mine };
});
