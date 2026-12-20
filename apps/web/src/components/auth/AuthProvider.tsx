"use client";
import { setBirthOwner } from "./useBirth";
import { useTheme } from "next-themes";
import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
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
    if (!u) {
      setProfile(null);
      setLoading(false);
      return;
    }
    const { data } = await supabaseBrowser()
      .from("profiles")
      .select("id, email, full_name, role, super, venus_sign, sun_sign, theme, birth_date, birth_time, birth_city_id, birth_city_name, birth_tz, mobile_nav")
      .eq("id", u.id)
      .single();
    // Paused accounts (column added by the user_flags migration; ignored if it is not there yet).
    const { data: b } = await supabaseBrowser().from("profiles").select("blocked").eq("id", u.id).maybeSingle();
    setProfile(data ? ({ ...(data as Profile), blocked: !!(b as { blocked?: boolean } | null)?.blocked }) : null);
    // Birth data given at sign-up (user_metadata): turn it into the chart once, at the first sign-in.
    const m = u.user_metadata as { birth_date?: string; birth_time?: string | null; birth_city_id?: number | null; birth_city_name?: string | null };
    if (data && !(data as Profile).birth_date && m?.birth_date) {
      const r = await saveAstroProfile({ date: m.birth_date, time: m.birth_time ?? undefined, cityId: m.birth_city_id ?? null, cityName: m.birth_city_name ?? undefined });
      if (r.ok) {
        const { data: fresh } = await supabaseBrowser().from("profiles").select("id, email, full_name, role, super, venus_sign, sun_sign, theme, birth_date, birth_time, birth_city_id, birth_city_name, birth_tz, mobile_nav").eq("id", u.id).single();
        if (fresh) setProfile((p) => ({ ...(p ?? {}), ...(fresh as Profile) }));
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
    const sb = supabaseBrowser();
    sb.auth.getUser().then(({ data }) => load(data.user));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      void load(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      profile,
      loading,
      refresh: async () => load((await supabaseBrowser().auth.getUser()).data.user),
      signOut: async () => {
        // Browser session, server cookies, then a clean reload: nothing can bring the old session back.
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
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
