import { getTranslations } from "next-intl/server";
import { DeckFace } from "@/components/matrix/DeckBits";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import cross from "@/lib/brain/tarot-cross.json";
import { classicPatches, classicWith, elementOf } from "@/lib/brain/tarot-read";
import { tieOf } from "@/lib/brain/tarot-ties";
import { cn } from "@/lib/cn";
import { arcana as fold } from "@/lib/numerology";
import { getOracleHelpers } from "@/lib/oracle";
import type { Lang } from "@/lib/tarot";

type T = Record<Lang, string>;
const X = cross as unknown as { pairs: Record<string, T>; element: Record<string, { name: T }>; mix: Record<string, T>; fabric: Record<string, T> };
/** «6-19» → [6, 19]; nothing for anything else. Always the smaller number first: one page for one pair. */
export const readPair = (s: string): [number, number] | null => { const m = /^(\d{1,2})-(\d{1,2})$/.exec(s), a = Number(m?.[1]), b = Number(m?.[2]); return m && a >= 1 && a < b && b <= 22 ? [a, b] : null; };
export const pairSays = (a: number, b: number, l: Lang) => X.pairs[`${a}-${b}`]?.[l] ?? "";

/** One pair of the book (H9): the sentence, who comes first, love, work and money, the elements, the third card, what to wear. */
export async function PairView({ a, b, lang, app }: { a: number; b: number; lang: Lang; app?: boolean }) {
  const [t, tr, p, o] = await Promise.all([getTranslations("PairPages"), getTranslations("TarotRoom"), classicPatches(), getOracleHelpers()]), A = classicWith(a, lang, p[String(a)]), B = classicWith(b, lang, p[String(b)]), name = (n: number) => o.arcanum(n).full[lang];
  const ea = elementOf(a), eb = elementOf(b), tie = tieOf(ea, eb), mix = ea === eb ? null : X.mix[[ea, eb].sort().join("-")]?.[lang], third = fold(a + b), base = app ? "/hovapp/pairs" : "/tarot/pairs", card = (n: number) => (app ? "/hovapp/library" : `/tarot/${n}`), line = app ? "border-white/15" : "border-hairline";
  const seq = a * 22 + b, all: [number, number][] = []; for (let i = 1; i < 22; i++) for (let j = i + 1; j <= 22; j++) all.push([i, j]); const at = all.findIndex(([i, j]) => i * 22 + j === seq), prev = all[(at + 230) % 231]!, next = all[(at + 1) % 231]!;
  const first = (x: number, cx: typeof A, y: number, cy: typeof A) => <div className={cn("border-t pt-7", line)}><h3 className="font-display text-[1.7rem] leading-tight">{t("first", { name: name(x) })}</h3><p className="mt-4 text-[17.5px] leading-relaxed">{cx.up}</p><p className="mt-4 text-[17.5px] leading-relaxed"><span className="text-gold">{t("answers", { name: name(y) })}</span> {cy.tip}</p></div>;
  return (
    <article className="space-y-16 md:space-y-24">
      <div className="overflow-hidden rounded-[26px] p-6 text-[#F3E9DD] sm:p-10 lg:p-14" style={{ background: "radial-gradient(110% 90% at 20% 20%, #4a1838 0%, #160d14 64%)" }}>
        <div className="grid items-center gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="mx-auto flex w-full max-w-[420px] justify-center gap-4 sm:gap-6">{[a, b].map((n, i) => <Link key={n} href={card(n)} aria-label={name(n)} className={cn("relative block aspect-[2/3] w-1/2 overflow-hidden rounded-[12px] shadow-[0_34px_60px_-28px_rgba(0,0,0,.9)] ring-1 ring-[#C9A46A]/60 transition-transform duration-500 hover:-translate-y-1.5", i ? "rotate-[2deg]" : "rotate-[-2deg]")}><DeckFace n={n} sizes="210px" priority /></Link>)}</div>
          <div className="min-w-0"><h1 className="text-[clamp(1.15rem,3vw,1.35rem)] leading-snug text-[#E8CB8F]">{name(a)} · {name(b)}</h1><p className="mt-4 font-display text-[clamp(1.9rem,5.2vw,3.4rem)] leading-[1.08] text-balance">{pairSays(a, b, lang)}</p><p className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/75">{t(`tie.${tie}`)}{mix ? ` ${mix}` : ""}</p></div>
        </div>
      </div>
      <section><h2 className="font-display text-[clamp(2rem,4.8vw,3.4rem)] leading-tight">{t("orderT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("orderX")}</p><div className="mt-8 grid gap-x-14 gap-y-10 md:grid-cols-2">{first(a, A, b, B)}{first(b, B, a, A)}</div></section>
      <section><h2 className="font-display text-[clamp(2rem,4.8vw,3.4rem)] leading-tight">{t("lifeT")}</h2><dl className="mt-6">{(["love", "work", "money"] as const).map((k) => <div key={k} className={cn("grid gap-x-12 gap-y-3 border-t py-7 md:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1fr)]", line)}><dt className="font-display text-[1.45rem] leading-tight">{tr(`topics.${k}`)}</dt>{([[a, A], [b, B]] as const).map(([n, c]) => <dd key={n} className="text-[17px] leading-relaxed"><span className="block text-[15.5px] text-gold">{name(n)}</span>{c[k][0]}</dd>)}</div>)}</dl></section>
      <section className="grid gap-x-14 gap-y-12 md:grid-cols-2">
        <div className={cn("border-t pt-7", line)}><h2 className="font-display text-[1.9rem] leading-tight">{t("thirdT")}</h2><div className="mt-5 grid grid-cols-[96px_minmax(0,1fr)] gap-6"><Link href={card(third)} aria-label={name(third)} className="relative block aspect-[2/3] overflow-hidden rounded-[9px] ring-1 ring-[#C9A46A]/50"><DeckFace n={third} sizes="110px" /></Link><div><p className="font-display text-[1.4rem] leading-tight">{name(third)}</p><p className="mt-2 text-[16.5px] leading-relaxed">{t("thirdX", { a, b, n: a + b, m: third })} {classicWith(third, lang, p[String(third)]).tip}</p></div></div></div>
        <div className={cn("border-t pt-7", line)}><h2 className="font-display text-[1.9rem] leading-tight">{t("wearT")}</h2><p className="mt-4 text-[17px] leading-relaxed">{[...new Set([ea, eb])].map((e) => `${X.element[e]!.name[lang]}: ${X.fabric[e]![lang]}`).join(". ")}.</p><p aria-hidden className="mt-5 flex flex-wrap gap-2">{[...new Set([...o.arcanum(a).palette, ...o.arcanum(b).palette])].map((c) => <span key={c} className="h-9 w-9 rounded-full ring-1 ring-current/20" style={{ background: c }} />)}</p></div>
      </section>
      <nav aria-label={t("more")} className={cn("grid gap-4 border-t pt-8 sm:grid-cols-[1fr_auto_1fr] sm:items-center", line)}>{[prev, next].map(([x, y], i) => <Link key={i} href={`${base}/${x}-${y}`} className={cn("group flex min-h-14 items-center gap-3 text-[17px] leading-snug", i > 0 && "sm:order-3 sm:justify-end sm:text-right")}>{!i && <Icon name="arrow" className="h-[18px] w-[18px] shrink-0 rotate-180 text-gold" />}<span className="underline decoration-gold/50 underline-offset-[6px] group-hover:decoration-gold">{name(x)} · {name(y)}</span>{!!i && <Icon name="arrow" className="h-[18px] w-[18px] shrink-0 text-gold" />}</Link>)}<Link href={`${base}?card=${a}`} className="inline-flex min-h-14 items-center justify-center rounded-full border border-current/25 px-7 text-[17px] hover:border-gold sm:order-2">{t("book")}</Link></nav>
    </article>
  );
}
