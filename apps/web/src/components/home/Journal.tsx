import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Placeholder } from "@/components/ui/Placeholder";
import { coverOf, listArticles, tr } from "@/lib/articles";
import { SectionHead } from "./SectionHead";

const tones = ["plum", "celeste", "gold"] as const;

export async function Journal({ locale }: { locale: string }) {
  const t = await getTranslations("Home.journal");
  const tj = await getTranslations("Journal");
  const items = (await listArticles(3)).slice(0, 3);
  return (
    <section className="mx-auto max-w-[1440px] hov-x pt-32">
      <SectionHead kicker={t("kicker")} title={t("title")} href="/journal" cta={t("cta")} />
      <div className="grid gap-x-6 gap-y-14 md:grid-cols-3">
        {items.map((a, i) => {
          const cover = coverOf(a);
          return (
          <Link key={a.slug} href={`/journal/${a.slug}`} className="group">
            {cover ? (
              <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]">
                <Image
                  src={cover}
                  alt=""
                  fill
                  placeholder={typeof cover === "string" ? "empty" : "blur"}
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.04]"
                />
              </div>
            ) : (
              <Placeholder tone={tones[i]} className="aspect-[4/5]" />
            )}
            <p className="mt-5 text-[11px] tracking-[0.28em] text-muted uppercase">{tj.has(`tags.${a.category}`) ? tj(`tags.${a.category}`) : a.category}</p>
            <h3 className="mt-2 font-display text-2xl leading-snug decoration-1 underline-offset-4 group-hover:underline">
              {tr(a.title, locale)}
            </h3>
          </Link>
          );
        })}
      </div>
    </section>
  );
}
