"use client";
import Image from "next/image";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBirth } from "@/components/auth/useBirth";
import { ForWhomBar, useForWhom } from "@/components/auth/ForWhom";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { DigitsFall } from "./DigitsFall";
import { useScrollToResult } from "@/lib/useScrollToResult";
import { NUMBER_PLANET, numerology, reduce, SIGN_NUMBER } from "@/lib/numerology";
import { supabaseBrowser } from "@/lib/supabase/client";
import { pickLang } from "@/lib/tarot";
import { useOracle } from "./OracleProvider";
import { SheetBand } from "@/components/sheet/SheetBand";
import { SideButtons, sideOf, SideSwitch, useSide } from "./Side";
import type { Gate } from "@/lib/app-access";
import { sheetWho, type SheetCfg } from "@/lib/sheet";

/** What the pages pass when the classic reading of the numbers or of the Matrix is on (N67): it takes the place of the locked cards. */
export type SheetSlot = { cfg: SheetCfg; /** The same for clothes, when its reading is on. */ wear?: SheetCfg; other: boolean; gates?: Record<string, Gate>; app?: boolean; /** Anchor of the twelve months further down the page. */ below?: string };

export function NumerologyExperience({ signNames, sheet }: { signNames: Record<string, string>; sheet?: SheetSlot }) {
  const t = useTranslations("Numerology");
  const { meaning } = useOracle(), { side, set } = useSide(), couture = side === "couture";
  const lang = pickLang(useLocale());
  const params = useSearchParams();
  const { user, profile } = useAuth();
  const [date, setDate] = useState(params.get("d") ?? "");
  const birth = useBirth();
  // Guests: the last date typed on the site is ready in the field (signed-in users get their profile below).
  useEffect(() => {
    if (birth.ready && birth.date && !birth.fromProfile) setDate((d) => d || birth.date);
  }, [birth.ready, birth.date, birth.fromProfile]);
  const [name, setName] = useState((params.get("n") ?? "").slice(0, 120));
  const [shown, setShown] = useState<{ date: string; name: string } | null>(/^\d{4}-\d{2}-\d{2}$/.test(params.get("d") ?? "") ? { date: params.get("d")!, name: (params.get("n") ?? "").slice(0, 120) } : null);

  // Coming from Numerology Couture: the same person, already read.
  useEffect(() => { if (!sheet) return; const w = sheetWho(); if (w) { setDate(w.date); setName(w.name); setShown((s) => s ?? w); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (shown || !user) return;
    supabaseBrowser().from("profiles").select("birth_date, full_name").eq("id", user.id).single().then(({ data }) => {
      if (data?.birth_date) {
        setDate(data.birth_date);
        setName(data.full_name ?? "");
        setShown({ date: data.birth_date, name: data.full_name ?? "" });
      }
    });
  }, [user, shown]);

  const fw = useForWhom((p) => {
    setDate(p.date);
    setName(p.name);
    setShown(p.date ? { date: p.date, name: p.name } : null);
  });
  const [resultRef, scrollToResult] = useScrollToResult<HTMLDivElement>();
  const n = useMemo(() => (shown ? numerology(shown.date, shown.name) : null), [shown]);
  const venus = profile?.venus_sign as Sign | null;

  const { wear: wearCfg, cfg, ...rest } = sheet ?? ({ other: false } as SheetSlot), cur = couture ? wearCfg : cfg, { wear } = useSide();
  const { media } = useSiteUi(), fall = useFeature("digitsFall");
  const NumberCard = ({ k, value, locked }: { k: string; value: number | null; locked?: boolean }) => {
    if (value == null) return null;
    const m = meaning(value);
    return (
      <div className={cn("relative border border-hairline p-6", value === 6 || value === 33 ? "border-gold" : "")} data-reveal="rise">
        <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t(`numbers.${k}.title`)}</p>
        {media?.[`number.${value}`] ? (
          <span className="relative mt-4 block h-24 w-24 animate-[hov-float_7s_ease-in-out_infinite] drop-shadow-[0_10px_24px_rgba(201,164,106,.35)]">
            <Image src={media[`number.${value}`]!} alt={String(value)} fill sizes="96px" className="object-contain" />
          </span>
        ) : (
          <p className="mt-4 font-display text-7xl leading-none">{value}</p>
        )}
        <p className="mt-3 font-display text-xl italic">{m.title[lang]}</p>
        {locked ? (
          <p className="mt-4 flex items-start gap-2 text-sm text-muted"><Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {t("locked")}</p>
        ) : (
          <>
            <p className="mt-4 text-[16px] leading-relaxed">{couture ? m.style[lang] : m.essence[lang]}</p>
          </>
        )}
        <p className="mt-4 text-[11px] tracking-[0.16em] text-muted uppercase">{t(`numbers.${k}.hint`)}</p>
      </div>
    );
  };

  return (
    <div>
      <ForWhomBar fw={fw} className="mx-auto mb-6 max-w-3xl" />
      <form
        className="mx-auto grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-2 sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            setShown({ date, name }); set(sideOf(e));
            void fw.after({ date, time: "", city: null, name }, { dateOnly: true });
            scrollToResult();
          }
        }}
      >
        <label className="block">
          <span className="block text-[16px] text-muted">{t("date")}</span>
          <input type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
        </label>
        <label className="block">
          <span className="block text-[16px] text-muted">{t("name")}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder={t("namePlaceholder")} className="h-12 w-full border-b border-ink bg-transparent text-lg placeholder:text-muted/60 focus:outline-none" />
        </label>
        <SideButtons about="number" app={sheet?.app} className="sm:col-span-2" />
      </form>

      {n && (
        <div ref={resultRef} key={`${shown?.date}${shown?.name}`} className="mt-16 scroll-mt-[var(--hov-header-h)] space-y-6">
          {shown && fall && <DigitsFall date={shown.date} result={n.lifePath} title={t("fall")} replay={t("fallAgain")} />}
          <SideSwitch app={sheet?.app} />
          {cur && shown ? <SheetBand key={side} about="number" couture={couture} who={shown} {...rest} cfg={cur} below={couture ? undefined : rest.below} onFlip={wear && wearCfg ? () => { set(couture ? "classic" : "couture"); scrollToResult(); } : undefined} fold={sheet!.app} className="-mx-2 sm:mx-0" /> : <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <NumberCard k="lifePath" value={n.lifePath} />
            <NumberCard k="birthday" value={n.birthday} />
            <NumberCard k="personalYear" value={n.personalYear} />
          </div>
          {n.expression != null && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <NumberCard k="expression" value={n.expression} locked />
              <NumberCard k="soulUrge" value={n.soulUrge} locked />
              <NumberCard k="personality" value={n.personality} locked />
            </div>
          )}
          <div className="grid grid-cols-1 items-center gap-8 bg-ink p-8 text-bg md:grid-cols-[1fr_auto] md:p-12">
            <div>
              <p className="text-[11px] tracking-[0.22em] text-bg/60 uppercase">{t("venusKicker")}</p>
              <p className="mt-3 font-display text-3xl leading-snug">{t(`resonance.${n.venusResonance}`)}</p>
              <p className="mt-3 max-w-xl text-sm text-bg/70">{t("venusText")}</p>
            </div>
            <div className="flex gap-2" aria-label={`${n.venusResonance}/5`}>
              {[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="venus" className={cn("h-8 w-8", i <= n.venusResonance ? "text-[#C6A15B]" : "text-bg/20")} />)}
            </div>
          </div>
          </>}
          <div className="flex flex-col items-start justify-between gap-6 border border-gold/50 bg-gold/5 p-8 md:flex-row md:items-center">
            <p className="max-w-xl font-display text-2xl leading-snug">{t("deepTitle")}</p>
            <Link href="/readings?kind=numerology#reading-numerology" className="inline-flex h-12 shrink-0 items-center gap-3 bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("deepCta")} <Icon name="arrow" className="h-4 w-4" /></Link>
          </div>
        </div>
      )}

      <section className="mt-28">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("signsKicker")}</p>
        <h2 className="mt-4 max-w-3xl font-display text-[clamp(2rem,4vw,3.4rem)] leading-[1.02]">{t("signsTitle")}</h2>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{t("signsLead")}</p>
        <div className="mt-12 grid grid-cols-2 gap-px bg-hairline sm:grid-cols-3 lg:grid-cols-4" data-stagger>
          {SIGNS.map((s: Sign, i) => {
            const num = SIGN_NUMBER[s]!;
            const mine = venus === s;
            return (
              <Link key={s} href={`/venus/${s}`} style={{ ["--i" as string]: i }} className={cn("group bg-bg p-6 transition-colors hover:bg-gold/5", mine && "bg-gold/10")}>
                <div className="flex items-center justify-between">
                  <Icon name={ZODIAC_ICONS[s]} className="h-7 w-7 text-gold" />
                  <span className="font-display text-5xl leading-none">{num}</span>
                </div>
                <p className="mt-6 font-display text-xl">{signNames[s]}</p>
                <p className="mt-1 text-[11px] tracking-[0.18em] text-muted uppercase">{t(`planets.${NUMBER_PLANET[num]}`)} · {meaning(num).title[lang]}</p>
                {mine && <p className="mt-3 text-[11px] tracking-[0.18em] text-gold uppercase">{t("yourVenus")}</p>}
                {num === 6 && <p className="mt-3 text-[11px] tracking-[0.18em] text-gold uppercase">♀ {t("venusRuled")}</p>}
              </Link>
            );
          })}
        </div>
        <p className="mt-6 text-xs text-muted">{t("reduceNote", { example: reduce(1990) })}</p>
      </section>
    </div>
  );
}
