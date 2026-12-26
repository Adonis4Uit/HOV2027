"use client";
/** My favourites on top of the menu of the dashboard (idea E29): up to five precise pages, also an inner tab. Kept in admin_prefs.favs and, as a copy, on this device. */
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ADMIN_TOOLS } from "./admin-index";

export type AdminFav = { h: string; n: string };
export const FAVS_MAX = 5;
const KEY = "hov.admin.favs";
export const normalizeFavs = (v: unknown): AdminFav[] => {
  const seen = new Set<string>();
  return (Array.isArray(v) ? v : []).flatMap((x) => {
    const h = String(x?.h ?? ""), n = String(x?.n ?? "").trim().slice(0, 60);
    return /^\/(admin|aistudio)([/?#][\w\-/?=&.%#]*)?$/.test(h) && h.length <= 160 && !seen.has(h) && seen.add(h) ? [{ h, n }] : [];
  }).slice(0, FAVS_MAX);
};
/** The name in the language in use: that of the tool with the same address, that of the section, otherwise the title read when the page was starred. */
export function favName(f: AdminFav, L: "pl" | "en" | "it", nav: Record<string, string>) {
  // The plain address of a section has its name; an inner page that of its tool.
  const sec = /^\/admin\/([\w-]+)$/.exec(f.h)?.[1];
  if (sec && nav[sec]) return nav[sec]!;
  const tool = ADMIN_TOOLS.find((t) => t.href === f.h);
  if (tool) return tool.title[L];
  return f.n || f.h.replace(/^\/admin\/?/, "");
}
export function useAdminFavs(uid: string, first: unknown) {
  const [favs, setFavs] = useState<AdminFav[]>(() => normalizeFavs(first));
  useEffect(() => {
    if (Array.isArray(first)) return;
    try { const mine = normalizeFavs(JSON.parse(localStorage.getItem(`${KEY}.${uid}`) ?? "[]")); if (mine.length) setFavs(mine); } catch { /* private window */ }
  }, [first, uid]);
  const save = useCallback(async (next: AdminFav[]) => {
    const v = normalizeFavs(next);
    setFavs(v);
    try { localStorage.setItem(`${KEY}.${uid}`, JSON.stringify(v)); } catch { /* private window */ }
    if (uid) await supabaseBrowser().from("admin_prefs").upsert({ user_id: uid, favs: v, updated_at: new Date().toISOString() });
  }, [uid]);
  return { favs, save };
}
