"use client";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { allowedLook, isVoice, myFontCss, normalizeMyLook, type MemberLook, type MyLook as Look, type Voice } from "@/lib/my-look";
import { supabaseBrowser } from "@/lib/supabase/client";

/* The look of the member who is signed in: read once from the profile, kept in this browser (`hov.look`, a setting she chose
   herself) with its stylesheet so the next page wears it before the first paint (script in app/[locale]/layout.tsx). */
const KEY = "hov.look", VOICE = "hov.voice", NONE: Look = {};
let now: Look = NONE, asked = "";
const subs = new Set<() => void>();
const put = (n: Look) => { now = n; subs.forEach((f) => f()); };
export const useMyLook = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => now, () => NONE);

/** The voice of the texts (idea 36) is also for who has no account: then it is a setting of this browser. */
export function wearVoice(voice?: Voice) { try { if (voice) localStorage.setItem(VOICE, voice); else localStorage.removeItem(VOICE); } catch {} put({ ...now, voice }); }
const ownVoice = (): Voice | undefined => { try { const v = localStorage.getItem(VOICE); return isVoice(v) ? v : undefined; } catch { return undefined; } };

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
  const on = useFeature("personalLook"), speaks = useFeature("myVoice"), { user, loading } = useAuth(), path = usePathname(), look = useMyLook(), uid = user?.id ?? "";
  useEffect(() => {
    if (loading) return;
    const here = speaks ? ownVoice() : undefined, bare = here ? { voice: here } : NONE;
    if ((!on && !speaks) || !uid) { asked = ""; put(bare); return void dress(NONE, location.pathname); }
    if (here && now.voice !== here) put({ ...now, voice: here });
    if (asked === uid) return;
    asked = uid;
    void supabaseBrowser().from("profiles").select("look" as never).eq("id", uid).maybeSingle().then(({ data, error }) => {
      if (error) return void (asked = "");
      const all = allowedLook(normalizeMyLook((data as { look?: unknown } | null)?.look), allowed), voice = speaks ? all.voice ?? here : undefined, mine: Look = on ? { ...all, voice } : { voice };
      put(mine); void dress(mine, location.pathname);
    });
  }, [on, speaks, uid, loading, allowed]);
  useEffect(() => { if (!loading && uid) void dress(look, path); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
