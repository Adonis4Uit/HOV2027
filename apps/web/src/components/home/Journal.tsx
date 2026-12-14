import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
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
        {journal.map((a, i) => (
          <Link key={a.slug} href={`/journal/${a.slug}`} className="group">
            <Placeholder tone={tones[i]} className="aspect-[4/3]" />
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
