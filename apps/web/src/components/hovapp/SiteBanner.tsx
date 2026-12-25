"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * The call to the site inside the HOV APP: a small banner at the top of Me, a band at the end of Today and the link
 * next to the languages. Texts, address, picture and switches: Admin › HOV APP › Design › «Link to the site»
 * (app_brand.site); empty texts fall back to the words below. The link opens the site, outside the app.
 */
import { lightImg } from "@/lib/light-img";
import { useLocale } from "next-intl";
import { say3 } from "@/lib/app-brand";
import { useAppConfig } from "./AppConfig";

const T = {
  en: { label: "The House of Venus Site", title: "House of Venus", text: "The boutique of one-of-a-kind vintage pieces, the magazine and the readings.", go: "Visit the site" },
  it: { label: "The House of Venus Site", title: "House of Venus", text: "La boutique di pezzi vintage unici, il magazine e le letture.", go: "Vai al sito" },
  pl: { label: "The House of Venus Site", title: "House of Venus", text: "Butik z jedynymi w swoim rodzaju rzeczami vintage, magazyn i odczyty.", go: "Przejdź na stronę" },
};

export function SiteBanner({ place }: { place: "profile" | "home" | "link" }) {
  const locale = useLocale();
  const { brand } = useAppConfig();
  const s = brand.site;
  const t = T[(locale in T ? locale : "en") as keyof typeof T];
  if (!s || !s[place]) return null;
  const href = s.url || `/${locale}`;
  const label = say3(s.label, locale) || t.label;
  const title = say3(s.title, locale) || t.title;
  const text = say3(s.text, locale) || t.text;
  const ext = { href, target: "_blank", rel: "noopener" } as const;
  if (place === "link") {
    return (
      <a {...ext} className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-center text-[11px] leading-snug tracking-[0.14em] uppercase transition-colors hover:border-[color:var(--app-gold)]">
        <span className="min-w-0 break-words">{label}</span><span aria-hidden>↗</span>
      </a>
    );
  }
  if (place === "profile") {
    return (
      <a {...ext} className="flex min-w-0 items-center gap-3 rounded-2xl border border-[color:var(--app-gold)]/35 bg-[linear-gradient(120deg,rgb(var(--app-tint)/.35),rgb(var(--app-deep)/.6))] px-4 py-3 transition-colors hover:border-[color:var(--app-gold)]">
        {s.img ? <img {...lightImg(s.img, 64)} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" /> : <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[color:var(--app-gold)]/50 font-display text-lg text-[color:var(--app-glow)]">V</span>}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[11px] tracking-[0.16em] text-[color:var(--app-gold)] uppercase">{label}</span>
          <span className="block text-xs leading-snug break-words text-[color:var(--app-ink)]/70">{text}</span>
        </span>
        <span aria-hidden className="shrink-0 text-[color:var(--app-glow)]">↗</span>
      </a>
    );
  }
  return (
    <a {...ext} className="relative block overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(150deg,rgb(var(--app-tint)/.45),rgb(var(--app-deep)/.85))] p-6">
      {s.img && <img {...lightImg(s.img, 390)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />}
      <span className="relative block">
        <span className="block text-[11px] tracking-[0.21em] text-[color:var(--app-gold)] uppercase">{label}</span>
        <span className="mt-2 block font-display text-3xl leading-tight break-words">{title}</span>
        <span className="mt-2 block max-w-md text-sm leading-relaxed text-[color:var(--app-ink)]/70">{text}</span>
        <span className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-[color:var(--app-gold)]/60 px-5 py-2 text-[11px] tracking-[0.16em] text-[color:var(--app-glow)] uppercase">{t.go} <span aria-hidden>↗</span></span>
      </span>
    </a>
  );
}
