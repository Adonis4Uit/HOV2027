import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { JOURNAL_IMAGES } from "@/lib/media";
import { Placeholder } from "@/components/ui/Placeholder";
import { journal } from "@/lib/mock";
import { SectionHead } from "./SectionHead";

const tones = ["plum", "celeste", "gold"] as const;

export async function Journal() {
  const t = await getTranslations("Home.journal");
  return (
    <section className="mx-auto max-w-[1440px] px-6 pt-32">
      <SectionHead kicker={t("kicker")} title={t("title")} href="/journal" cta={t("cta")} />
      <div className="grid gap-x-6 gap-y-14 md:grid-cols-3">
        {journal.slice(0, 3).map((a, i) => (
          <Link key={a.slug} href={`/journal/${a.slug}`} className="group">
            {JOURNAL_IMAGES[a.slug] ? (
              <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]">
                <Image
                  src={JOURNAL_IMAGES[a.slug]!}
                  alt=""
                  fill
                  placeholder="blur"
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.04]"
                />
              </div>
            ) : (
              <Placeholder tone={tones[i]} className="aspect-[4/5]" />
            )}
            <p className="mt-5 text-[11px] tracking-[0.28em] text-muted uppercase">{a.tag}</p>
            <h3 className="mt-2 font-display text-2xl leading-snug decoration-1 underline-offset-4 group-hover:underline">
              {a.title}
            </h3>
          </Link>
        ))}
      </div>
    </section>
  );
}
