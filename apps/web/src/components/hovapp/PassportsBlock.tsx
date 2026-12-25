"use client";
import { PassportBook } from "@/components/account/PassportBook";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { isSign, nextBirthday, passportQs, signAspect, type PassportCard } from "@/lib/passports";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SiteLink } from "@/components/hovapp/SiteLink";

type Row = { id: string; label: string; relation: string; birth_date: string; birth_time: string | null; birth_city_id: number | null; venus_sign: string | null; sun_sign: string | null };

/** The Venus Passports kept on the account (in the app), with the next birthdays and the sky for them today. */
export function PassportsBlock({ moonSign, compact = false }: { moonSign: Sign; compact?: boolean }) {
  const t = useTranslations("HovApp.passports");
  const tin = useTranslations("SignsIn");
  const ty = useTranslations("YourDay");
  const { user, profile } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    if (!user) return setRows([]);
    supabaseBrowser().from("saved_charts").select("id, label, relation, birth_date, birth_time, birth_city_id, venus_sign, sun_sign").order("created_at", { ascending: false }).limit(40).then(({ data }) => setRows((data ?? []) as Row[]));
  }, [user]);
  if (!user) {
    return compact ? null : (
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
        <p className="mt-2 font-display text-2xl leading-tight">{t("guestTitle")}</p>
        <p className="mt-1 text-sm text-[color:var(--app-ink)]/65">{t("guestText")}</p>
        <Link href="/hovapp/login?mode=login&next=%2Fhovapp" className="mt-4 inline-flex min-h-10 items-center rounded-full border border-white/20 px-4 text-[11px] tracking-[0.14em] uppercase">{t("signIn")} →</Link>
      </section>
    );
  }
  if (rows === null) return <div className="h-40 animate-pulse rounded-3xl bg-white/5" />;
  const cards: PassportCard[] = [
    ...(profile?.birth_date ? [{ id: "me", me: true, name: profile.full_name?.split(" ")[0] || t("you"), relation: "me", date: profile.birth_date, time: profile.birth_time ?? null, cityId: profile.birth_city_id ?? null, venus: profile.venus_sign ?? null, sun: null, moon: null, asc: null }] : []),
    ...rows.map((r) => ({ id: r.id, name: r.label, relation: r.relation, date: r.birth_date, time: r.birth_time, cityId: r.birth_city_id, venus: r.venus_sign, sun: r.sun_sign, moon: null, asc: null })),
  ];
  const soon = cards.filter((c) => !c.me).map((c) => ({ c, ...nextBirthday(c.date) })).filter((x) => x.days <= 45).sort((a, b) => a.days - b.days).slice(0, 3);
  return (
    <>
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
          <p className="mt-1 font-display text-2xl leading-tight">{t("title", { n: cards.length })}</p>
        </div>
        <SiteLink href="/account/passports" className="shrink-0 text-[11px] tracking-[0.14em] text-[color:var(--app-glow)] uppercase">{t("all")} →</SiteLink>
      </div>
      {cards.length === 0 ? (
        <p className="mt-3 text-sm text-[color:var(--app-ink)]/65">{t("empty")}</p>
      ) : (
        <ul className="hov-noscrollbar -mx-1 mt-4 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1">
          {cards.map((c) => {
            const v = isSign(c.venus) ? c.venus : null;
            return (
              <li key={c.id} className="w-[8.5rem] shrink-0 snap-start">
                <SiteLink keep href={`/calculator?${passportQs(c)}`} className="block h-full rounded-2xl border border-white/10 bg-[linear-gradient(160deg,rgb(var(--app-tint)/.35),rgb(var(--app-deep)/.7))] p-3 transition-colors hover:border-[color:var(--app-gold)]/60">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[color:var(--app-gold)]/50 text-[color:var(--app-glow)]">{v ? <Icon name={ZODIAC_ICONS[v]} className="h-5 w-5" /> : "♀"}</span>
                  <span className="mt-2 block truncate font-display text-lg leading-tight">{c.name}</span>
                  <span className="block truncate text-[11px] text-[color:var(--app-ink)]/55">{v ? tin(v) : "—"}</span>
                </SiteLink>
              </li>
            );
          })}
          <li className="w-[8.5rem] shrink-0 snap-start">
            <SiteLink href="/calculator?for=other" className="flex h-full min-h-[7.5rem] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 p-3 text-center text-[11px] tracking-[0.13em] text-[color:var(--app-ink)]/70 uppercase">
              <Icon name="plus" className="h-5 w-5" /> {t("new")}
            </SiteLink>
          </li>
        </ul>
      )}
      {soon.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-white/10 pt-4">
          {soon.map(({ c, days, turns }) => {
            const v = isSign(c.venus) ? c.venus : null;
            const asp = v ? signAspect(moonSign, v) : "quiet";
            return (
              <li key={c.id} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]"><Icon name="gift" className="h-4 w-4" /></span>
                <span className="min-w-0">
                  <span className="block text-sm"><b className="font-medium">{c.name}</b> · {days === 0 ? t("today", { n: turns }) : t("inDays", { d: days, n: turns })}</span>
                  <span className="block text-[12px] leading-snug text-[color:var(--app-ink)]/60">{ty(`aspect.${asp}.title` as "aspect.same.title")}: {ty(`aspect.${asp}.text` as "aspect.same.text")}</span>
                </span>
              </li>
            );
          })}
          <li><SiteLink href="/account/passports" className="text-[11px] tracking-[0.14em] text-[color:var(--app-glow)] uppercase">{t("gift")} →</SiteLink></li>
        </ul>
      )}
    </section>
    {!compact && <PassportBook cards={cards} dark />}
    </>
  );
}
