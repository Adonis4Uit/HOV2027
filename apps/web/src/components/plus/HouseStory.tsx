import { getTranslations } from "next-intl/server";
import { houseStory } from "@/lib/house-story";
import { getSettings } from "@/lib/settings";

/** Piece page: «The story of the house» from Wikipedia (Venus Plus › Story), credited and linked. Fetched on the server:
 *  the visitor's browser never calls Wikipedia (no third-party request, nothing for the cookie banner). */
export async function HouseStoryCard({ maker, locale }: { maker: string | null | undefined; locale: string }) {
  const s = await getSettings();
  if (!s.plus.tools.story) return null;
  const story = await houseStory(maker, locale, s.plus.story).catch(() => null);
  if (!story) return null;
  const t = await getTranslations("HouseStory");
  const text = story.extract.length > 700 ? `${story.extract.slice(0, 700).replace(/\s+\S*$/, "")}…` : story.extract;
  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-20 sm:px-6">
      <div className="grid gap-6 rounded-[28px] border border-hairline p-6 md:grid-cols-[1fr_auto] md:p-10">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.3em] text-gold uppercase">{t("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-none">{story.title}</h2>
          <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-muted">{text}</p>
          <p className="mt-5 text-[11px] text-muted">{t("source")} <a href={story.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-ink">Wikipedia ({story.lang})</a> · CC BY-SA 4.0</p>
        </div>
        <span aria-hidden className="hidden h-32 w-32 shrink-0 items-center justify-center rounded-full border border-gold/40 font-display text-5xl text-gold md:flex">{story.title.charAt(0)}</span>
      </div>
    </section>
  );
}
