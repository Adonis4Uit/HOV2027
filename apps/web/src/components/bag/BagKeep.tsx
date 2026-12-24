"use client";
// Idea 34, the bag that waits. Nothing is sent to our side until the member ticks the box (save_bag refuses without her yes);
// then the ids of the pieces go with the account, and bag_tick writes one e-mail if the bag is left alone.
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { supabaseBrowser } from "@/lib/supabase/client";
import { type BagItem, useBag } from "./BagProvider";

type Keep = { ready: boolean; on: boolean; hours: number; busy: boolean; set: (v: boolean) => void };
const uuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

/** The member's choice. `ask` = when it is worth a question to the database (the bag is open, or has something in it). */
export function useBagChoice(ask: boolean): Keep & { user: string | null } {
  const feature = useFeature("bagReminder"), { user } = useAuth(), locale = useLocale(), { items } = useBag(), id = user?.id ?? null;
  const [st, setSt] = useState<{ for: string; on: boolean; hours: number } | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!feature || !id || !ask || st?.for === id) return;
    const sb = supabaseBrowser(); let live = true;
    void Promise.all([sb.from("profiles").select("bag_reminders" as never).eq("id", id).maybeSingle(), sb.from("site_settings").select("value").eq("key", "bag_mail").maybeSingle()]).then(([p, s]) => {
      if (!live || p.error || !p.data) return;
      setSt({ for: id, on: !!(p.data as { bag_reminders?: boolean }).bag_reminders, hours: Math.min(72, Math.max(1, Number((s.data?.value as { hours?: number } | null)?.hours) || 24)) });
    });
    return () => { live = false; };
  }, [feature, id, ask, st?.for]);
  const set = useCallback((v: boolean) => {
    setBusy(true); setSt((x) => (x ? { ...x, on: v } : x));
    void supabaseBrowser().rpc("save_bag" as never, { p_ids: items.map((i) => i.id).filter(uuid), p_locale: locale, p_on: v } as never).then(({ data, error }) => { setBusy(false); setSt((x) => (x ? { ...x, on: error ? !v : !!data } : x)); });
  }, [items, locale]);
  const mine = st && st.for === id ? st : null;
  return { user: id, ready: feature && !!mine, on: !!mine?.on, hours: mine?.hours ?? 24, busy, set };
}

/** Keeps the saved bag equal to the one on this device while the member wants it, and refills it from the link of the e-mail (?bag=1). */
export function useBagKeep(): Keep {
  const { items, open, setOpen, add } = useBag(), locale = useLocale(), k = useBagChoice(open || items.length > 0), sent = useRef<string | null>(null), asked = useRef(false);
  const ids = items.map((i) => i.id).filter(uuid).sort().join(",");
  useEffect(() => {
    if (!k.ready || !k.on || sent.current === ids || (!ids && sent.current === null)) return;
    const t = setTimeout(() => { sent.current = ids; void supabaseBrowser().rpc("save_bag" as never, { p_ids: ids ? ids.split(",") : [], p_locale: locale } as never); }, 1200);
    return () => clearTimeout(t);
  }, [ids, k.ready, k.on, locale]);
  useEffect(() => {
    if (asked.current || !k.user || new URLSearchParams(location.search).get("bag") !== "1") return;
    asked.current = true;
    void (async () => {
      const { data } = await supabaseBrowser().from("saved_bags" as never).select("product_ids").eq("user_id", k.user!).maybeSingle(), saved = ((data as { product_ids?: string[] } | null)?.product_ids ?? []).filter((x) => !ids.includes(x));
      if (saved.length) for (const i of (await fetch(`/api/bag?ids=${saved.join(",")}&locale=${locale}`).then((r) => r.json()).catch(() => [])) as BagItem[]) add(i);
      setOpen(true);
    })();
  }, [k.user, ids, add, setOpen, locale]);
  return k;
}

export function BagKeepBox({ keep }: { keep: Keep }) {
  const t = useTranslations("BagKeep");
  if (!keep.ready) return null;
  return (
    <label className="mt-4 flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
      <input type="checkbox" checked={keep.on} disabled={keep.busy} onChange={(e) => keep.set(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#B08D57]" />
      <span>{t("label")}<span className="mt-1 block text-[14px] leading-relaxed text-muted">{t("hint", { h: keep.hours })}</span></span>
    </label>
  );
}

/** The same choice in Account › Settings. */
export function BagReminderChoice() {
  const t = useTranslations("BagKeep"), k = useBagChoice(true);
  if (!k.ready) return null;
  return (
    <label id="bag" className="flex scroll-mt-32 cursor-pointer items-start gap-3 text-sm md:col-span-2">
      <input type="checkbox" checked={k.on} disabled={k.busy} onChange={(e) => k.set(e.target.checked)} className="mt-1" />
      <span>{t("settings")}<span className="mt-1 block text-xs text-muted">{t("settingsHint")}</span></span>
    </label>
  );
}
