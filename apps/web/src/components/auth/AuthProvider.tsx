"use client";
import { ViewAsBar } from "@/components/admin/ViewAsBar";
import { applyViewAs, viewCookie } from "@/lib/view-as";
import { dropBirth, setBirthOwner } from "./useBirth";
import { useTheme } from "next-themes";
import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { forgetMine, keepMe, onAppPage, readMe, sendWaiting } from "@/lib/offline/net";
import { saveAstroProfile } from "@/lib/actions/account";
import { supabaseBrowser } from "@/lib/supabase/client";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: "customer" | "editor" | "admin";
  venus_sign: string | null;
  sun_sign: string | null;
  birth_date?: string | null;
  birth_time?: string | null;
  birth_city_id?: number | null;
  birth_city_name?: string | null;
  birth_tz?: string | null;
  mobile_nav?: string | null;
  blocked?: boolean | null;
  /** "joined" = everything moved into another account of hers. */
  blocked_reason?: string | null;
};

type AuthState = {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthState>({ user: null, profile: null, loading: true, refresh: async () => {}, signOut: async () => {} });

/** The signed-in visitor, read in the browser so public pages stay cacheable. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [boss, setBoss] = useState(false);
  const { setTheme } = useTheme();
  // next-themes gives a new setTheme on every theme change: keep it in a ref so `load` (and the auth
  // subscription) does not re-run on a toggle and put the old saved theme back.
  const setThemeRef = useRef(setTheme);
  setThemeRef.current = setTheme;
  const themeAppliedFor = useRef<string | null>(null);

  const load = useCallback(async (u: User | null) => {
    setUser(u);
    // The birth date remembered in this browser belongs to this account only (see useBirth).
    setBirthOwner(u?.id ?? "");
    // What the app keeps for working without internet belongs to one account only.
    const kept = readMe();
    if (kept && kept.user.id !== u?.id) await forgetMine();
    if (!u) {
      dropBirth();
      setProfile(null);
      setLoading(false);
      return;
    }
    const { data } = await supabaseBrowser()
      .from("profiles")
      .select("id, email, full_name, role, team_scope, desks, super, venus_sign, sun_sign, theme, birth_date, birth_time, birth_city_id, birth_city_name, birth_tz, mobile_nav")
      .eq("id", u.id)
      .single();
    // Paused accounts (column added by the user_flags migration; ignored if it is not there yet).
    const { data: b } = await supabaseBrowser().from("profiles").select("blocked, blocked_reason").eq("id", u.id).maybeSingle();
    const mine = data ? ({ ...(data as Profile), blocked: !!(b as { blocked?: boolean } | null)?.blocked, blocked_reason: (b as { blocked_reason?: string | null } | null)?.blocked_reason ?? null }) : null;
    setBoss((data as { role?: string } | null)?.role === "admin");
    setProfile(applyViewAs(mine, viewCookie()));
    if (mine && onAppPage()) keepMe({ user: { id: u.id, email: u.email }, profile: mine });
    // Birth data given at sign-up (user_metadata): turn it into the chart once, at the first sign-in.
    const m = u.user_metadata as { birth_date?: string; birth_time?: string | null; birth_city_id?: number | null; birth_city_name?: string | null };
    if (data && !(data as Profile).birth_date && m?.birth_date) {
      const r = await saveAstroProfile({ date: m.birth_date, time: m.birth_time ?? undefined, cityId: m.birth_city_id ?? null, cityName: m.birth_city_name ?? undefined });
      if (r.ok) {
        const { data: fresh } = await supabaseBrowser().from("profiles").select("id, email, full_name, role, team_scope, desks, super, venus_sign, sun_sign, theme, birth_date, birth_time, birth_city_id, birth_city_name, birth_tz, mobile_nav").eq("id", u.id).single();
        if (fresh) setProfile((p) => applyViewAs({ ...(p ?? {}), ...(fresh as Profile) } as Profile, viewCookie()));
      }
    }
    // The saved theme follows the account across devices.
    // The saved theme is applied once per signed-in account, not on every token refresh.
    const th = (data as { theme?: string } | null)?.theme;
    if ((th === "light" || th === "dark") && themeAppliedFor.current !== u.id) setThemeRef.current(th);
    themeAppliedFor.current = u.id;
    setLoading(false);
  }, []);

  useEffect(() => {
    // The app without internet: the member who was signed in on this phone, as last seen.
    const away = () => {
      const m = onAppPage() ? readMe() : null;
      if (!m) return false;
      setUser(m.user as User);
      setBirthOwner(m.user.id);
      setProfile(m.profile as Profile);
      setLoading(false);
      return true;
    };
    const noNet = (e: unknown) => navigator.onLine === false || (e as { name?: string } | null)?.name === "AuthRetryableFetchError";
    let stop = () => {};
    const begin = () => {
      const sb = supabaseBrowser();
      sb.auth.getUser().then(({ data, error }) => { if (data.user || !(error && noNet(error) && away())) return load(data.user); });
      const { data: sub } = sb.auth.onAuthStateChange((e, session) => {
        if (e === "SIGNED_OUT") void forgetMine(true);
        else if (!session && navigator.onLine === false && readMe()) return;
        void load(session?.user ?? null);
      });
      stop = () => sub.subscription.unsubscribe();
      if (onAppPage()) void sendWaiting(async () => { const { data } = await sb.auth.getSession(); return data.session ? { id: data.session.user.id, token: data.session.access_token } : null; });
    };
    const back = () => { window.removeEventListener("online", back); setTimeout(begin, 800); };
    if (navigator.onLine === false && away()) window.addEventListener("online", back);
    else {
      begin();
      if (onAppPage()) window.addEventListener("online", resend);
    }
    function resend() { void sendWaiting(async () => { const { data } = await supabaseBrowser().auth.getSession(); return data.session ? { id: data.session.user.id, token: data.session.access_token } : null; }); }
    return () => { stop(); window.removeEventListener("online", back); window.removeEventListener("online", resend); };
  }, [load]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      profile,
      loading,
      refresh: async () => load((await supabaseBrowser().auth.getUser()).data.user),
      signOut: async () => {
        // Browser session, server cookies, then a clean reload: nothing can bring the old session back.
        await forgetMine();
        // The notifications of this phone go with the account.
        try { if (localStorage.getItem("hov.push")) await (await import("@/lib/push")).pushOff(); } catch { /* none here */ }
        await supabaseBrowser().auth.signOut({ scope: "global" }).catch(() => undefined);
        await fetch("/api/auth/signout", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
        for (const c of document.cookie.split(";")) {
          const name = c.split("=")[0]!.trim();
          if (name.startsWith("sb-")) document.cookie = `${name}=; Max-Age=0; path=/`;
        }
        await load(null);
        const locale = location.pathname.split("/")[1];
        window.location.replace(["pl", "en", "it"].includes(locale ?? "") ? `/${locale}` : "/");
      },
    }),
    [user, profile, loading, load],
  );
  return <Ctx.Provider value={value}>{children}{boss && <ViewAsBar admin />}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
