"use client";
// The week in one page (old idea 82, 23/12): the cards, the moods and the Moon of the last seven days, and what the next seven bring.
// Who wants it gets a notification on Sunday (profiles.week_recap, public.week_tick).
import { Mood } from "@/components/icons/Mood";
import { CardName } from "@/components/matrix/CardName";
import { moonPhase } from "@hov/astro";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { BODY_GLYPH, weekAhead } from "@/lib/sky";
import { supabaseBrowser } from "@/lib/supabase/client";
import { pickLang } from "@/lib/tarot";

type Day = { iso: string; at: Date; card: number | null; mood: number | null; note: string | null };

export function WeekRecap() {
  const t = useTranslations("WeekRecap");
  const tw = useTranslations("WeekAhead");
  const tb = useTranslations("Astrology.bodies");
  const tin = useTranslations("SignsIn");
  const lang = pickLang(useLocale()), fmt = useFormatter();
  const { user, loading } = useAuth();
  const { arcanum } = useOracle();
  const [days, setDays] = useState<Day[] | null>(null), [now, setNow] = useState<Date | null>(null), [on, setOn] = useState<boolean | null>(null), [pick, setPick] = useState<number | null>(null);
  useEffect(() => {
    if (loading) return;
    const d0 = new Date(); setNow(d0);
    const list: Day[] = Array.from({ length: 7 }, (_, i) => { const at = new Date(d0.getTime() - (6 - i) * 864e5); return { iso: at.toISOString().slice(0, 10), at, card: null, mood: null, note: null }; });
    if (!user) return setDays(list);
    const sb = supabaseBrowser(), from = list[0]!.iso; let stop = false;
    void Promise.all([
      sb.from("app_daily_cards").select("day, card").eq("user_id", user.id).gte("day", from),
      sb.from("card_diary").select("day, card, mood, note").eq("user_id", user.id).gte("day", from),
      sb.from("profiles").select("week_recap").eq("id", user.id).single(),
    ]).then(([a, b, p]) => {
      if (stop) return;
      for (const r of a.data ?? []) { const d = list.find((x) => x.iso === r.day); if (d) d.card = Number(r.card) || null; }
      for (const r of b.data ?? []) { const d = list.find((x) => x.iso === r.day); if (d) { d.card = Number(r.card) || d.card; d.mood = r.mood as number | null; d.note = r.note as string | null; } }
      setDays(list); setOn(!!p.data?.week_recap);
      const last = list.map((x) => !!x.card).lastIndexOf(true); setPick(last < 0 ? null : last);
    });
    return () => { stop = true; };
  }, [user, loading]);
  const ahead = useMemo(() => (now ? weekAhead(now, 7) : []), [now]);
  if (!days) return <p className="py-16 text-center text-[15px] opacity-60">{t("wait")}</p>;
  const cards = days.filter((d) => d.card), moods = days.filter((d) => d.mood), avg = moods.length ? moods.reduce((a, d) => a + d.mood!, 0) / moods.length : null, cur = pick != null ? days[pick] : null, a = cur?.card ? arcanum(cur.card) : null;
  return (
    <div className="space-y-10">
      <section>
        <ol className="grid grid-cols-7 gap-1.5">
          {days.map((d, i) => {
            const c = d.card ? arcanum(d.card) : null;
            return (
              <li key={d.iso}>
                <button type="button" disabled={!c} aria-pressed={i === pick} onClick={() => setPick(i)} className="block w-full text-center">
                  <span className="block text-[12px] opacity-65 first-letter:uppercase">{fmt.dateTime(d.at, { weekday: "short" })}</span>
                  <span className={cn("relative mt-1 block aspect-[2/3] overflow-hidden rounded-md border transition-transform", i === pick ? "-translate-y-1.5 border-[color:var(--app-gold)] shadow-[0_8px_18px_-6px_var(--app-gold)]" : "border-white/15", !c && "border-dashed")}>{c && <CardImage src={c.image} alt={c.full[lang]} sizes="60px" />}</span>
                  <span className="mt-1.5 flex h-5 justify-center">{d.mood ? <Mood n={d.mood} className="h-5 w-5" /> : null}</span>
                  <MoonGlyph angle={moonPhase(d.at).angle} className="mx-auto mt-1 h-5 w-5" />
                </button>
              </li>
            );
          })}
        </ol>
        {a && cur ? (
          <div key={cur.iso} className="mt-5 animate-[hov-fade-in_.4s_both] rounded-3xl border border-white/12 bg-white/[0.04] p-5">
            <p className="text-[14px] opacity-65 first-letter:uppercase">{fmt.dateTime(cur.at, { weekday: "long", day: "numeric", month: "long" })}</p>
            <p className="mt-1 font-display text-2xl leading-tight"><CardName t={a.full[lang]} /></p>
            <p className="mt-2 text-[16px] leading-relaxed opacity-85">{cur.note || a.style[lang]}</p>
          </div>
        ) : !cards.length && <div className="mt-6 rounded-3xl border border-dashed border-white/20 p-6 text-center"><p className="text-[16px] leading-relaxed">{t(user ? "empty" : "guest")}</p><Link href={user ? "/hovapp/oracle#tarot" : "/login?next=/hovapp/week"} className="mt-4 inline-flex min-h-12 items-center rounded-full border border-[color:var(--app-gold)] px-6 text-[15px]">{t(user ? "draw" : "login")}</Link></div>}
        {(cards.length > 0 || avg != null) && <p className="mt-4 text-center text-[15px] opacity-80">{t("cards", { n: cards.length })}{avg != null && <> · {t("mood")} <Mood n={avg} className="ml-0.5 inline-block h-5 w-5 align-[-4px]" /></>}</p>}
      </section>
      <section>
        <h2 className="font-display text-3xl leading-tight">{t("next")}</h2>
        {ahead.length ? (
          <ol className="mt-4 space-y-2.5">{ahead.map((e) => (
            <li key={`${e.kind}${e.date}`} className="flex items-center gap-4 rounded-2xl border border-white/12 px-4 py-3">
              {e.kind === "ingress" ? <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[color:var(--app-gold)]/60 text-xl text-[color:var(--app-gold)]">{BODY_GLYPH[e.body!]}</span> : <MoonGlyph angle={{ new: 0, quarter1: 90, full: 180, quarter3: 270 }[e.kind]} className="h-10 w-10 shrink-0" />}
              <span className="min-w-0"><span className="block text-[14px] opacity-65 first-letter:uppercase">{fmt.dateTime(new Date(e.date), { weekday: "long", day: "numeric", month: "long" })}</span><span className="block font-display text-lg leading-snug">{e.kind === "ingress" ? tw("ingress", { body: tb(e.body!), sign: e.sign ? tin(e.sign) : "" }) : tw(e.kind)}</span></span>
            </li>))}</ol>
        ) : <p className="mt-3 text-[16px] opacity-80">{t("quiet")}</p>}
        <Link href="/hovapp/diary" className="mt-5 flex min-h-14 items-center justify-between rounded-2xl border border-white/15 px-5 text-[16px]">{t("diary")} <span aria-hidden>→</span></Link>
      </section>
      {user && (
        <label className="flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border border-white/15 px-5 py-3">
          <span className="min-w-0 flex-1"><span className="block text-[16px] leading-snug">{t("remind")}</span><span className="block text-[14px] leading-snug opacity-65">{t("remindD")}</span></span>
          <input type="checkbox" role="switch" disabled={on === null} checked={!!on} onChange={async (e) => { const v = e.target.checked; setOn(v); const { error } = await supabaseBrowser().from("profiles").update({ week_recap: v }).eq("id", user.id); if (error) setOn(!v); }} className="h-6 w-6 shrink-0 accent-[#C9A46A]" />
        </label>
      )}
    </div>
  );
}
