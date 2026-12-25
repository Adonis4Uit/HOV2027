import { getTranslations } from "next-intl/server";
import { classicPatches, classicWith } from "@/lib/brain/tarot-read";
import type { Lang } from "@/lib/tarot";

/** The classic meaning of a card on its own page: upright, reversed, love, work, money and one piece of advice (n: 1–78). */
export async function ClassicMeaning({ n, lang }: { n: number; lang: Lang }) {
  const [t, p] = await Promise.all([getTranslations("TarotRoom"), classicPatches()]), c = classicWith(n, lang, p[String(n)]), rows: [string, string, string][] = [["love", ...c.love], ["work", ...c.work], ["money", ...c.money]];
  return (
    <section>
      <h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-none">{t("meaning.title")}</h2>
      <div className="mt-6 grid gap-x-12 gap-y-6 md:grid-cols-2">
        <div><h3 className="font-display text-[1.4rem]">{t("meaning.up")}</h3><p className="mt-2 text-[17px] leading-relaxed">{c.up}</p></div>
        <div><h3 className="font-display text-[1.4rem]">{t("meaning.rev")}</h3><p className="mt-2 text-[17px] leading-relaxed">{c.rev}</p></div>
      </div>
      <dl className="mt-8 divide-y divide-hairline border-y border-hairline">
        {rows.map(([k, up, rev]) => <div key={k} className="grid gap-2 py-5 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8"><dt className="font-display text-[1.35rem] leading-tight">{t(`topics.${k as "love"}`)}</dt><dd className="space-y-2 text-[17px] leading-relaxed"><p>{up}</p>{rev !== up && <p className="text-muted"><span className="text-ink">{t("meaning.revShort")}</span> {rev}</p>}</dd></div>)}
        {c.self && <div className="grid gap-2 py-5 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8"><dt className="font-display text-[1.35rem] leading-tight">{t("topics.self")}</dt><dd className="text-[17px] leading-relaxed">{c.self}</dd></div>}
      </dl>
      <p className="mt-7 max-w-2xl font-display text-[clamp(1.4rem,3vw,1.9rem)] leading-snug text-plum dark:text-gold">{c.tip}</p>
    </section>
  );
}
