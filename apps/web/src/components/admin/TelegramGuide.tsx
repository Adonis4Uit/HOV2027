"use client";
/** The Telegram guide, step by step, with every word to write ready to be copied. The text lives in lib/telegram-guide.ts. */
import { useLocale } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { ChatIcon } from "@/components/icons/SocialIcons";
import { Link } from "@/i18n/navigation";
import { type L3, TG_GUIDE } from "@/lib/telegram-guide";

const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const T = {
  title: l("Telegram od zera", "Telegram from zero", "Telegram da zero"),
  lead: l("Dziesięć minut, jeden raz. Potem House of Venus pisze do Ciebie na telefon, a Ty pytasz ją jednym słowem.", "Ten minutes, once. After that House of Venus writes to your phone, and you ask it things with one word.", "Dieci minuti, una volta sola. Poi House of Venus ti scrive sul telefono e tu le chiedi le cose con una parola."),
  all: l("Przewodniki", "Guides", "Guide"), copy: l("Kopiuj", "Copy", "Copia"), copied: l("Skopiowane", "Copied", "Copiato"), go: l("Spis treści", "Contents", "Indice"),
};
const LINE = "border-black/10 dark:border-white/12", BTN = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1F6F9A] px-6 text-[16px] text-white transition-opacity hover:opacity-90";

function Say({ text, L }: { text: string; L: "pl" }) {
  const [ok, setOk] = useState(false);
  return (
    <span className={`mt-3 flex max-w-md items-center gap-2 rounded-2xl border bg-black/[0.03] py-1.5 pr-1.5 pl-4 dark:bg-white/[0.05] ${LINE}`}>
      <code className="min-w-0 flex-1 font-mono text-[15px] break-all">{text}</code>
      <button type="button" onClick={() => void navigator.clipboard?.writeText(text).then(() => { setOk(true); window.setTimeout(() => setOk(false), 1800); })} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[15px] hover:bg-black/5 dark:hover:bg-white/10" aria-live="polite">{ok && <Icon name="check" className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}{T[ok ? "copied" : "copy"][L]}</button>
    </span>
  );
}

export function TelegramGuide() {
  const lang = useLocale(), L = (["pl", "en", "it"].includes(lang) ? lang : "en") as "pl", t = (x: L3) => x[L];
  return (
    <div className="max-w-5xl">
      <Link href="/admin/guides" className="inline-flex min-h-11 items-center gap-2 text-[15.5px] opacity-75 hover:opacity-100"><Icon name="arrow" className="h-4 w-4 rotate-180" />{t(T.all)}</Link>
      <header className="mt-3 flex items-start gap-5"><span aria-hidden className="mt-1 hidden h-14 w-14 shrink-0 place-items-center rounded-full bg-[#1F6F9A] text-white sm:grid"><ChatIcon on="telegram" className="h-7 w-7" /></span><div><h1 className="font-display text-[clamp(2.4rem,7vw,3.8rem)] leading-none text-balance">{t(T.title)}</h1><p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t(T.lead)}</p></div></header>
      <nav aria-label={t(T.go)} className="mt-7 flex flex-wrap gap-2">{TG_GUIDE.map((p) => <a key={p.id} href={`#${p.id}`} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] transition-colors hover:border-[#1F6F9A] ${LINE}`}>{t(p.t)}</a>)}</nav>
      {TG_GUIDE.map((p) => (
        <section key={p.id} id={p.id} className={`mt-12 scroll-mt-24 border-t pt-8 ${LINE}`}>
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1"><h2 className="font-display text-[clamp(1.7rem,4.5vw,2.3rem)] leading-tight">{t(p.t)}</h2>{p.time && <p className="text-[15.5px] text-[#8A6A33] dark:text-[#D9BC8A]">{t(p.time)}</p>}</div>
          {p.lead && <p className="mt-3 max-w-3xl text-[16.5px] leading-relaxed opacity-85">{t(p.lead)}</p>}
          {p.steps && <ol className="mt-6 space-y-7">{p.steps.map((s, i) => (
            <li key={i} className="flex gap-4"><span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#1F6F9A] text-[16px] text-white tabular-nums">{i + 1}</span>
              <div className="min-w-0 flex-1 pt-1"><p className="max-w-3xl text-[17px] leading-relaxed">{t(s.do)}</p>{s.say && <Say text={s.say} L={L} />}{s.see && <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed opacity-70">{t(s.see)}</p>}
                {s.href && s.hrefT && <p className="mt-3.5">{s.href.startsWith("/") ? <Link href={s.href} className={BTN}>{t(s.hrefT)}</Link> : <a href={s.href} target="_blank" rel="noopener noreferrer" className={BTN}>{t(s.hrefT)}</a>}</p>}</div></li>
          ))}</ol>}
          {p.cmds && <TelegramCommands className="mt-6" />}
          {p.list && <ul className="mt-5 max-w-3xl space-y-3">{p.list.map((x, i) => <li key={i} className="flex gap-3 text-[16.5px] leading-relaxed"><Icon name="check" className="mt-1.5 h-4 w-4 shrink-0 text-[#1F6F9A] dark:text-[#7CC4EA]" />{t(x)}</li>)}</ul>}
          {p.qa && <div className={`mt-5 max-w-3xl divide-y border-y divide-black/10 dark:divide-white/12 ${LINE}`}>{p.qa.map((x, i) => <details key={i} className="group"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] leading-snug">{t(x.q)}<Icon name="plus" className="h-5 w-5 shrink-0 transition-transform group-open:rotate-45" /></summary><p className="pb-5 text-[16.5px] leading-relaxed opacity-85">{t(x.a)}</p></details>)}</div>}
        </section>
      ))}
    </div>
  );
}

/** Every command with what it does, also on the card of the panels. */
export function TelegramCommands({ className = "" }: { className?: string }) {
  const lang = useLocale(), L = (["pl", "en", "it"].includes(lang) ? lang : "en") as "pl", c = TG_GUIDE.find((p) => p.cmds)!.cmds!;
  return <dl className={`max-w-3xl divide-y divide-black/10 border-y border-black/10 dark:divide-white/12 dark:border-white/12 ${className}`}>{c.map((x) => <div key={x.c} className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[8.5rem_minmax(0,1fr)]"><dt className="font-mono text-[16px] text-[#1F6F9A] dark:text-[#7CC4EA]">{x.c}</dt><dd className="text-[16px] leading-relaxed">{x.d[L]}{x.who && <span className="opacity-60"> ({x.who[L]})</span>}</dd></div>)}</dl>;
}
