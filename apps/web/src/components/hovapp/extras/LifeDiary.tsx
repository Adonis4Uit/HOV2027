"use client";
// «One diary» (old idea 81, 22/12): notes of the cards, readings, reports, saved looks and orders on one thread, month by month.
import { Mood } from "@/components/icons/Mood";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { pickLang } from "@/lib/tarot";

type Kind = "card" | "reading" | "report" | "deep" | "save" | "order";
type Row = { id: string; kind: Kind; at: string; title: string; text?: string | null; href?: string; mood?: number };
const ICON: Record<Kind, IconName> = { card: "tarot", reading: "reading", report: "journal", deep: "star", save: "eye", order: "orders" };

export function LifeDiary() {
  const t = useTranslations("LifeDiary");
  const tr = useTranslations("Readings.kinds");
  const lang = pickLang(useLocale());
  const fmt = useFormatter();
  const on = useFeature("lifeDiary");
  const { user } = useAuth();
  const { arcanum } = useOracle();
  const [raw, setRaw] = useState<Record<Kind, Record<string, unknown>[]> | null>(null);
  const [only, setOnly] = useState<Kind | "all">("all"), [max, setMax] = useState(30);
  useEffect(() => {
    if (!user || !on) return;
    const sb = supabaseBrowser(), id = user.id; let stop = false;
    void Promise.all([
      sb.from("card_diary").select("id, day, card, mood, note").eq("user_id", id).order("day", { ascending: false }).limit(400),
      sb.from("readings").select("id, kind, status, created_at").eq("user_id", id).eq("status", "paid").order("created_at", { ascending: false }).limit(100),
      sb.from("gen_orders").select("id, title, created_at").eq("user_id", id).eq("status", "ready").order("created_at", { ascending: false }).limit(200),
      sb.from("app_deep_readings").select("id, title, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(200),
      sb.from("app_saves").select("id, kind, title, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(200),
      sb.from("orders").select("id, number, created_at").eq("user_id", id).neq("status", "cancelled").order("created_at", { ascending: false }).limit(100),
    ]).then(([a, b, c, d, e, f]) => { if (!stop) setRaw({ card: a.data ?? [], reading: b.data ?? [], report: c.data ?? [], deep: d.data ?? [], save: e.data ?? [], order: f.data ?? [] }); });
    return () => { stop = true; };
  }, [user, on]);
  const rows = useMemo<Row[]>(() => {
    if (!raw) return [];
    const s = (v: unknown) => String(v ?? ""), out: Row[] = [];
    for (const r of raw.card) { const n = Number(r.card), a = Number.isFinite(n) && n > 0 ? arcanum(n) : null; out.push({ id: `c${r.id}`, kind: "card", at: `${s(r.day)}T12:00:00`, title: a?.full[lang] ?? t("k.card"), mood: Number(r.mood) || 0, text: r.note as string | null }); }
    for (const r of raw.reading) out.push({ id: `r${r.id}`, kind: "reading", at: s(r.created_at), title: tr(`${r.kind}.title` as "complete.title"), href: `/readings/view/${r.id}` });
    for (const r of raw.report) out.push({ id: `g${r.id}`, kind: "report", at: s(r.created_at), title: s(r.title) || t("k.report"), href: `/hovapp/reports/${r.id}` });
    for (const r of raw.deep) out.push({ id: `d${r.id}`, kind: "deep", at: s(r.created_at), title: s(r.title) || t("k.deep"), href: "/hovapp/me" });
    for (const r of raw.save) out.push({ id: `s${r.id}`, kind: "save", at: s(r.created_at), title: s(r.title) || t("k.save"), href: "/hovapp/me" });
    for (const r of raw.order) out.push({ id: `o${r.id}`, kind: "order", at: s(r.created_at), title: t("order", { n: s(r.number) }), href: "/account/orders" });
    return out.sort((a, b) => b.at.localeCompare(a.at));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw, lang]);
  if (!on || !user || !raw || !rows.length) return null;
  const kinds = (Object.keys(ICON) as Kind[]).filter((k) => raw[k].length), list = rows.filter((r) => only === "all" || r.kind === only), shown = list.slice(0, max);
  let month = "";
  const chip = (a: boolean) => cn("min-h-11 shrink-0 rounded-full border px-4 text-[14px]", a ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15" : "border-white/15");
  return (
    <section id="story" className="scroll-mt-28 border-t border-white/10 pt-10">
      <h2 className="font-display text-3xl leading-tight">{t("title")}</h2>
      <p className="mt-2 text-[15px] leading-relaxed opacity-75">{t("lead")}</p>
      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <button type="button" aria-pressed={only === "all"} onClick={() => setOnly("all")} className={chip(only === "all")}>{t("all")} · {rows.length}</button>
        {kinds.map((k) => <button key={k} type="button" aria-pressed={only === k} onClick={() => { setOnly(k); setMax(30); }} className={chip(only === k)}>{t(`k.${k}`)} · {raw[k].length}</button>)}
      </div>
      <ol className="relative mt-6 space-y-3 before:absolute before:inset-y-2 before:left-[19px] before:w-px before:bg-[linear-gradient(transparent,var(--app-gold)_8%,var(--app-gold)_92%,transparent)] before:opacity-50">
        {shown.map((r) => {
          const d = new Date(r.at), m = fmt.dateTime(d, { month: "long", year: "numeric" }), head = m !== month; month = m;
          const body = (
            <span className="flex items-start gap-4">
              <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[color:var(--app-gold)]/60 bg-[color:var(--app-bg)] text-[color:var(--app-gold)]"><Icon name={ICON[r.kind]} className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <span className="block text-[13px] opacity-60">{fmt.dateTime(d, { day: "numeric", month: "short" })} · {t(`k.${r.kind}`)}</span>
                <span className="mt-0.5 block font-display text-lg leading-snug">{r.title}{!!r.mood && <Mood n={r.mood} className="ml-2 inline-block h-5 w-5 align-[-3px] text-[color:var(--app-gold)]" />}</span>
                {r.text && <span className="mt-1 block text-[15px] leading-relaxed whitespace-pre-line opacity-80">{r.text}</span>}
              </span>
            </span>
          );
          return <li key={r.id}>{head && <p className="mt-6 mb-3 pl-14 font-display text-xl text-[color:var(--app-gold)] first-letter:uppercase">{m}</p>}{r.href ? <Link href={r.href} className="block transition-transform active:scale-[.99]">{body}</Link> : body}</li>;
        })}
      </ol>
      {list.length > max && <button type="button" onClick={() => setMax((v) => v + 30)} className="mt-5 min-h-12 w-full rounded-full border border-white/20 text-[15px]">{t("more")}</button>}
    </section>
  );
}
