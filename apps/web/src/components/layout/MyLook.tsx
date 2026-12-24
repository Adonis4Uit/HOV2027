"use client";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { allowedLook, myFontCss, normalizeMyLook, type MemberLook, type MyLook as Look } from "@/lib/my-look";
import { supabaseBrowser } from "@/lib/supabase/client";

/* The look of the member who is signed in: read once from the profile, kept in this browser (`hov.look`, a setting she chose
   herself) with its stylesheet so the next page wears it before the first paint (script in app/[locale]/layout.tsx). */
const KEY = "hov.look", NONE: Look = {};
let now: Look = NONE, asked = "";
const subs = new Set<() => void>();
const put = (n: Look) => { now = n; subs.forEach((f) => f()); };
export const useMyLook = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => now, () => NONE);

/** The site wears it; the dashboard never does and the app has colours of its own (it takes only the typefaces, in AppShell). */
const wears = (path: string) => !/^\/(pl|en|it)\/(admin|hovapp)(\/|$)/.test(path);
async function dress(look: Look, path: string) {
  // The palettes are fetched only by who chose one.
  const css = (look.skin ? (await import("@/lib/site-themes")).memberSkinCss(look.skin) : "") + myFontCss(look.font);
  try { if (css) localStorage.setItem(KEY, JSON.stringify({ ...look, css })); else localStorage.removeItem(KEY); } catch {}
  let el = document.getElementById("hov-mine");
  if (!css || !wears(path)) return void el?.remove();
  if (!el) { el = document.createElement("style"); el.id = "hov-mine"; document.head.appendChild(el); }
  if (el.textContent !== css) el.textContent = css;
}

/** Shows a choice at once; saving it is the job of the caller (lib/actions/account.ts › setMyLook). */
export function wearLook(look: Look) { put(look); void dress(look, location.pathname); }

export function MyLook({ allowed }: { allowed: MemberLook }) {
  const on = useFeature("personalLook"), { user, loading } = useAuth(), path = usePathname(), look = useMyLook(), uid = user?.id ?? "";
  useEffect(() => {
    if (loading) return;
    if (!on || !uid) { asked = ""; put(NONE); return void dress(NONE, location.pathname); }
    if (asked === uid) return;
    asked = uid;
    void supabaseBrowser().from("profiles").select("look" as never).eq("id", uid).maybeSingle().then(({ data, error }) => {
      if (error) return void (asked = "");
      const mine = allowedLook(normalizeMyLook((data as { look?: unknown } | null)?.look), allowed);
      put(mine); void dress(mine, location.pathname);
    });
  }, [on, uid, loading, allowed]);
  useEffect(() => { if (!loading && uid) void dress(look, path); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
