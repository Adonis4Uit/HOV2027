import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { LetterView } from "@/lib/reader-letters";
import { HOUSE_DRAW, type HouseKey, type WordKey } from "@/lib/why";
import { PAPER, WhyDraw } from "./WhyDraw";

/** The Journal, this week: the word, the story, a letter of a client (each with its switch; null = switched off). */
export async function JournalWeekStrip({ word, house, letters }: { word: WordKey | null; house: HouseKey | null; letters: LetterView[] | null }) {
  if (!word && !house && !letters) return null;
  const [w, wb, h, hb, r, ts] = await Promise.all([getTranslations("WordWhy"), getTranslations("WordBook"), getTranslations("HouseStories"), getTranslations("HouseBook"), getTranslations("ReaderLetters"), getTranslations("Signs")]);
  const x = letters?.[0], card = "group flex h-full flex-col overflow-hidden rounded-[26px]", go = "mt-auto inline-flex min-h-11 items-center gap-2 pt-5 text-[16px] underline decoration-[#C9A46A] underline-offset-[7px]", n = [word, house, letters].filter(Boolean).length;
  const paper = (href: string, draw: string, kicker: string, title: string, text: string, more: string) => (
    <Link href={href} className={cn(card, PAPER)}>
      <span className="block p-7 pb-0"><span className="mx-auto block aspect-square max-w-[250px] transition-transform duration-700 group-hover:-translate-y-1.5"><WhyDraw k={draw} /></span></span>
      <span className="flex flex-1 flex-col p-6 pt-5 sm:p-8 sm:pt-6"><span className="block text-[14px] text-[#6E2340]">{kicker}</span><span className="mt-1.5 block font-display text-[clamp(2.1rem,3.4vw,2.9rem)] leading-[1] break-words">{title}</span><span className="mt-3 block text-[16px] leading-relaxed">{text}</span><span className={go}>{more}</span></span>
    </Link>
  );
  return (
    <section className={cn("mx-auto mt-20 grid max-w-[1440px] gap-6 hov-x md:mt-28", n === 3 ? "md:grid-cols-2 lg:grid-cols-3" : n === 2 && "md:grid-cols-2")}>
      {word && paper(`/journal/words#${word}`, word, w("week"), wb(`${word}.w`), wb(`${word}.m`), w("read"))}
      {house && paper(`/journal/houses/${house}`, HOUSE_DRAW[house], h("week"), hb(`${house}.t`), hb(`${house}.s`), h("open"))}
      {letters && <Link href={x ? `/journal/letters#${x.id}` : "/journal/letters#write"} className={cn(card, "bg-[#1A0D16] p-6 text-[#F3E9DD] sm:p-8", n === 3 && "md:col-span-2 lg:col-span-1")}>
        <Icon name="mail" className="h-7 w-7 text-[#C9A46A]" />
        <span className="mt-6 block font-display text-[clamp(2.1rem,3.4vw,2.9rem)] leading-[1] text-balance">{x ? x.title || r("title") : r("title")}</span>
        <span className="mt-4 line-clamp-[9] text-[17px] leading-relaxed text-white/85">{x ? x.text : r("noneX")}</span>
        {x && <span className="mt-5 flex items-center gap-2 font-display text-[1.3rem]">{x.sign && <SignGlyph sign={x.sign} className="h-5 w-5 text-[#C9A46A]" />}<span>{x.name || r("anon")}{x.sign && <span className="text-white/70">, {ts(x.sign)}</span>}</span></span>}
        <span className={go}>{r(x ? "all" : "writeIt")}</span>
      </Link>}
    </section>
  );
}
