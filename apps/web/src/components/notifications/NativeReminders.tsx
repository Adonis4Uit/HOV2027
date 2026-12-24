"use client";
import { useLocale } from "next-intl";
import { useEffect } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBirth } from "@/components/auth/useBirth";
import { useOracle } from "@/components/matrix/OracleProvider";
import { dayCard, dayKey } from "@/lib/day-card";
import { isSitePath, nativeShell, openOutside } from "@/lib/native";
import { clearNative, localPlugin, readKept } from "@/lib/push";
import { reminderHref, reminderText, type ReminderKey, type ReminderTexts } from "@/lib/reminder-texts";
import { supabaseBrowser } from "@/lib/supabase/client";
import { arcanumIn, pickLang } from "@/lib/tarot";

type Row = { kind: string; label: string | null; at_time: string; days: number[]; is_on: boolean; opts: { show?: boolean } | null };
const AHEAD = 30, MOST = 400;

/**
 * Android «HOV Venus App» (1.0.3 or newer): the reminders ring from the phone itself, also without internet. Each time the app opens (and
 * after every change) the next thirty days are planned again; the morning card already carries its name. A touch opens its page.
 */
export function NativeReminders() {
  const { user, loading } = useAuth(), locale = useLocale(), { date } = useBirth(), { arcana } = useOracle();
  const seed = date || "guest", id = user?.id;
  useEffect(() => {
    if (nativeShell() !== "android") return;
    let off: (() => void) | undefined, gone = false;
    void localPlugin()?.addListener("localNotificationActionPerformed", (e) => {
      const href = e.notification?.extra?.href;
      if (!href?.startsWith("/")) return;
      const to = `/${locale}${href}`;
      if (isSitePath(new URL(to, location.origin).pathname)) openOutside(to); else window.location.assign(to);
    }).then((h) => { if (gone) h.remove(); else off = h.remove; }).catch(() => {});
    return () => { gone = true; off?.(); };
  }, [locale]);
  useEffect(() => {
    if (loading || !id || nativeShell() !== "android") return;
    let timer = 0;
    const plan = async () => {
      const p = localPlugin(), kept = readKept();
      if (!p || !kept || kept.u !== id || (await p.checkPermissions()).display !== "granted") return;
      const sb = supabaseBrowser(), l = pickLang(locale);
      const [{ data, error }, { data: s }] = await Promise.all([
        sb.from("member_reminders" as never).select("*").eq("is_on", true),
        sb.from("site_settings").select("value").eq("key", "reminder_texts").maybeSingle(),
      ]);
      if (error) return; // no network: what is already planned stays
      const own = (s?.value ?? null) as ReminderTexts | null, rows = (data as unknown as Row[] | null) ?? [], now = Date.now();
      const out: { at: Date; title: string; body: string; href: string }[] = [];
      for (let d = 0; d < AHEAD; d++) for (const r of rows) {
        const at = new Date(); at.setDate(at.getDate() + d);
        const [h, m] = r.at_time.split(":").map(Number); at.setHours(h!, m!, 0, 0);
        if (at.getTime() < now + 30_000 || !r.days.includes(((at.getDay() + 6) % 7) + 1)) continue;
        const show = r.kind === "card" && r.opts?.show === true, a = show ? arcanumIn(arcana, dayCard(dayKey(at), seed)) : null;
        const title = r.kind === "own" ? r.label ?? "" : reminderText(own, a ? "show" : (r.kind as ReminderKey), l, a?.title[l]);
        out.push({ at, title, body: r.kind !== "own" && r.label ? r.label : a ? a.style[l] : "", href: reminderHref(r.kind, show) });
      }
      out.sort((x, y) => x.at.getTime() - y.at.getTime());
      await clearNative();
      await p.createChannel?.({ id: "reminders", name: { pl: "Przypomnienia", en: "Reminders", it: "Promemoria" }[l], importance: 4, visibility: 0 }).catch(() => {});
      if (out.length) await p.schedule({ notifications: out.slice(0, MOST).map((n, i) => ({ id: 1000 + i, title: n.title || "House of Venus", body: n.body, largeBody: n.body || undefined, channelId: "reminders", smallIcon: "ic_stat_hov", iconColor: "#7A1E4E", schedule: { at: n.at, allowWhileIdle: true }, extra: { href: n.href } })) });
    };
    const soon = () => { clearTimeout(timer); timer = window.setTimeout(() => void plan().catch(() => {}), 1500); };
    soon();
    window.addEventListener("hov:push", soon); window.addEventListener("hov:reminders", soon);
    return () => { clearTimeout(timer); window.removeEventListener("hov:push", soon); window.removeEventListener("hov:reminders", soon); };
  }, [id, loading, locale, seed, arcana]);
  return null;
}
