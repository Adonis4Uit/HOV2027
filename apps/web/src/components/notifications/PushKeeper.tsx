"use client";
import { useLocale } from "next-intl";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { nativeShell } from "@/lib/native";

const NativeReminders = dynamic(() => import("./NativeReminders").then((m) => m.NativeReminders), { ssr: false });

/**
 * Keeps the phone notifications of this device in order (nothing happens where they were never switched on):
 * - nobody signed in: they stop here, so nothing personal rings on a phone left to somebody else; they come back when the same member signs in;
 * - another member signed in: they are switched off (each decides for herself);
 * - once a day: the address is checked, because browsers change it from time to time. Removed from her list on another device = off here too.
 */
export function PushKeeper({ app = false }: { /** The HOV APP: inside the Android app the reminders are planned on the phone. */ app?: boolean }) {
  const { user, loading } = useAuth(), locale = useLocale();
  const [android, setAndroid] = useState(false);
  useEffect(() => setAndroid(app && nativeShell() === "android"), [app]);
  const id = user?.id;
  useEffect(() => {
    if (loading) return;
    let kept: { u: string; at: string; all?: boolean } | null = null;
    try { kept = JSON.parse(localStorage.getItem("hov.push") ?? "null"); } catch { /* storage blocked */ }
    if (!kept) return;
    const { u, at, all } = kept;
    void (async () => {
      const p = await import("@/lib/push");
      if (!id) {
        if (navigator.onLine === false) return;
        if (p.pushWay() === "native") return p.clearNative();
        const reg = await navigator.serviceWorker?.getRegistration();
        await (await reg?.pushManager?.getSubscription())?.unsubscribe();
        return;
      }
      if (id !== u) return p.pushOff();
      if (p.pushWay() !== "web" || Notification.permission !== "granted") return;
      const mine = await p.thisEndpoint();
      if (mine && at === new Date().toISOString().slice(0, 10)) return;
      if (mine) {
        const { supabaseBrowser } = await import("@/lib/supabase/client");
        const { data, error } = await supabaseBrowser().from("push_devices" as never).select("id").eq("endpoint", mine).maybeSingle();
        if (error) return;
        if (!data) return p.pushOff();
      }
      await p.pushOn(u, locale, all);
    })().catch(() => {});
  }, [id, loading, locale]);
  return android ? <NativeReminders /> : null;
}
