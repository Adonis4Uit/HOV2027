"use client";
// N89: small pieces shared by the pages «The Matrix in depth», «Twenty-two days» and the numbers.
import { useLocale, useTranslations } from "next-intl";
import { MiniCard, useCardName } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** Puts a text inside a sentence: the full stop of the quotation goes when the sentence brings its own. */
export const put = (tpl: string, x: string, key = "x") => tpl.replace(new RegExp(`\\{${key}\\}(»|”)?([.,]?)`), (_, q: string | undefined, end: string) => `${end || q ? (end ? x.replace(/[.]$/, "") : x) : x}${q ?? ""}${end}`);
export const full = (s: string) => (/[.!?…»”]$/.test(s) ? s : `${s}.`);
/** «The role: …»: the words before the colon are the title. */
export const split = (s: string): [string, string] => { const i = s.indexOf(": "); return i > 0 && i < 24 ? [s.slice(0, i), s.slice(i + 2).replace(/^./, (c) => c.toUpperCase())] : ["", s]; };

/** A card that opens its page (on the site). */
export function DoorCard({ n, app, className, sizes }: { n: number; app?: boolean; className?: string; sizes?: string }) {
  const { arcanum, lang } = useCardName(), c = <MiniCard c={{ n }} sizes={sizes} alt={false} className={cn(!app && "transition-transform duration-500 group-hover:-translate-y-1")} />;
  return app ? <span className={cn("block", className)}>{c}</span> : <Link href={`/tarot/${n}`} aria-label={`${n}. ${arcanum(n).title[lang]}`} className={cn("group block", className)}>{c}</Link>;
}
/** «9 · The Hermit». */
export function useArc() { const { arcanum, lang } = useCardName(); return { name: (n: number) => arcanum(n).title[lang], old: (n: number) => arcanum(n).name[lang], label: (n: number) => `${n} · ${arcanum(n).title[lang]}` }; }

/** The chapters of a long page: a column that stays in view on a computer, a row that scrolls on a phone. */
export function Chapters<K extends string>({ list, now, go, label, app }: { list: { k: K; name: string }[]; now: K; go: (k: K) => void; label: string; app?: boolean }) {
  return (
    <nav aria-label={label} className={cn("-mx-5 lg:mx-0", !app && "lg:sticky lg:top-28 lg:self-start")}>
      <ul className="flex gap-1 overflow-x-auto px-5 pb-1 lg:block lg:overflow-visible lg:px-0 lg:pb-0">{list.map(({ k, name }) => (
        <li key={k} className="shrink-0"><button type="button" aria-current={now === k ? "true" : undefined} onClick={(e) => { go(k); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }}
          className={cn("relative min-h-12 px-3 text-left text-[17px] leading-tight whitespace-nowrap transition-colors lg:w-full lg:px-0 lg:py-2 lg:pl-5 lg:text-[18px] lg:whitespace-normal", now === k ? "text-gold after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:bg-gold lg:after:inset-x-auto lg:after:inset-y-2 lg:after:left-0 lg:after:h-auto lg:after:w-[2px]" : "opacity-75 hover:opacity-100")}>{name}</button></li>))}</ul>
    </nav>
  );
}
/** «9 March 2026» in the language of the page. */
export function useDay() { const locale = useLocale(); return (d: Date | string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) => new Intl.DateTimeFormat(locale, o).format(typeof d === "string" ? new Date(`${d.slice(0, 10)}T12:00:00`) : d); }
export function Quiet({ children }: { children: React.ReactNode }) { return <p className="mt-10 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{children}</p>; }
export function useRole() { const t = useTranslations("MatrixPro.roles"); return (r: string) => t(`${r}.title` as "centre.title"); }
