"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";

const FRIENDS: Record<string, string> = { fire: "air", air: "fire", earth: "water", water: "earth" };
/** Harmony of two Venus signs from their elements and their distance on the wheel (a style reading, not a verdict). */
export function harmony(a: Sign, b: Sign) {
  const d = Math.min((SIGNS.indexOf(a) - SIGNS.indexOf(b) + 12) % 12, (SIGNS.indexOf(b) - SIGNS.indexOf(a) + 12) % 12);
  const ea = ELEMENT_OF[a], eb = ELEMENT_OF[b];
  const kind = a === b ? "twin" : d === 6 ? "opposite" : ea === eb ? "element" : FRIENDS[ea] === eb ? "friends" : d === 3 ? "tension" : "contrast";
  const score = { twin: 88, opposite: 79, element: 93, friends: 86, tension: 61, contrast: 72 }[kind];
  return { kind, score };
}

/** Two Venus signs side by side: how their tastes meet, and how to dress the pair. */
export function VenusCompat({ signs, cover, extra }: { signs: Record<string, string>; cover?: string; /** Something more under the result for the chosen pair (the couple styling). */ extra?: (a: Sign, b: Sign) => React.ReactNode }) {
  const t = useTranslations("VenusCompat");
  const { profile } = useAuth();
  const [a, setA] = useState<Sign>("libra");
  const [b, setB] = useState<Sign>("aries");
  useEffect(() => {
    if (profile?.venus_sign && (SIGNS as readonly string[]).includes(profile.venus_sign)) setA(profile.venus_sign as Sign);
  }, [profile?.venus_sign]);
  const h = harmony(a, b);
  const pick = (v: Sign, set: (s: Sign) => void, label: string) => (
    <div>
      <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{label}</p>
      <div className="mt-3 grid grid-cols-6 gap-1.5">
        {SIGNS.map((s) => (
          <button key={s} type="button" title={signs[s]} aria-pressed={v === s} onClick={() => set(s)} className={cn("flex aspect-square items-center justify-center rounded-full border transition-all duration-300", v === s ? "scale-110 border-gold bg-ink text-gold" : "border-hairline text-muted hover:border-ink hover:text-ink")}>
            <Icon name={ZODIAC_ICONS[s]} className="h-4 w-4" />
          </button>
        ))}
      </div>
      <p className="mt-2 font-display text-xl">{signs[v]}</p>
    </div>
  );
  return (
    <div className="relative overflow-hidden rounded-3xl border border-hairline">
      {cover && <Image src={cover} alt="" fill sizes="100vw" className="object-cover opacity-15" />}
      <div className="relative grid gap-10 p-7 md:p-12 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            {pick(a, setA, t("you"))}
            {pick(b, setB, t("them"))}
          </div>
        </div>
        <div key={`${a}${b}`} className="flex animate-[hov-fade-in_.5s_both] flex-col justify-center">
          <div className="flex items-center gap-6">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
                <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeOpacity=".1" strokeWidth="6" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-gold)" strokeWidth="6" strokeLinecap="round" strokeDasharray={326.7} strokeDashoffset={326.7 * (1 - h.score / 100)} className="transition-[stroke-dashoffset] duration-1000" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-display text-4xl">{h.score}<span className="text-lg text-gold">%</span></span>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.24em] text-gold uppercase">{t(`kind.${h.kind}.label` as "kind.twin.label")}</p>
              <p className="mt-2 text-[15px] leading-relaxed">{t(`kind.${h.kind}.text` as "kind.twin.text")}</p>
            </div>
          </div>
          <p className="mt-6 text-sm leading-relaxed text-muted">{t("dress", { a: signs[a]!, b: signs[b]! })} {t(`pair.${ELEMENT_OF[a]}.${ELEMENT_OF[b]}` as "pair.fire.fire")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/shop?venus=${a}`} className="inline-flex h-11 items-center bg-ink px-5 text-[11px] tracking-[0.2em] text-bg uppercase hover:bg-plum">{t("shopFor", { sign: signs[a]! })}</Link>
            <Link href={`/shop?venus=${b}`} className="inline-flex h-11 items-center border border-ink px-5 text-[11px] tracking-[0.2em] uppercase hover:bg-ink hover:text-bg">{t("shopFor", { sign: signs[b]! })}</Link>
          </div>
        </div>
      </div>
      {extra && <div className="relative border-t border-hairline p-7 md:p-12">{extra(a, b)}</div>}
    </div>
  );
}
