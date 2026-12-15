import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SocialIcon, SOCIAL_NAMES } from "@/components/icons/SocialIcons";
import { SocialFeed } from "@/components/social/SocialFeed";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSettings, sectionOn } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { getSocialPosts, socialProfiles } from "@/lib/social";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("lead") };
}

export default async function SocialPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("social"))) notFound();
  const [t, settings, posts, imgs] = await Promise.all([getTranslations("Social"), getSettings(), getSocialPosts(60), getSiteImages()]);
  const profiles = socialProfiles(settings.contact).filter((p) => p.network !== "facebook" || p.url !== settings.contact.instagram);
  const [first, second] = profiles;
  return (
    <>
      <PageHero image={imgs.pages.social} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")}>
        {first && <a href={first.url} target="_blank" rel="noopener noreferrer" className={heroBtn}><SocialIcon network={first.network} className="h-4 w-4" /> {t("followOn", { network: SOCIAL_NAMES[first.network] })}</a>}
        {second && <a href={second.url} target="_blank" rel="noopener noreferrer" className={heroBtnGhost}><SocialIcon network={second.network} className="h-4 w-4" /> {SOCIAL_NAMES[second.network]}</a>}
      </PageHero>

      <section className="mx-auto max-w-[1440px] px-6 pt-16 md:pt-24">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("profiles")}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
          {profiles.map((p, i) => (
            <a key={p.network} href={p.url} target="_blank" rel="noopener noreferrer" className="group relative flex items-center gap-5 overflow-hidden border border-hairline p-6 transition-colors hover:border-gold" style={{ ["--i" as string]: i }}>
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink text-bg transition-transform duration-700 group-hover:rotate-[14deg] group-hover:bg-gold">
                <SocialIcon network={p.network} className="h-7 w-7" />
              </span>
              <span className="min-w-0">
                <span className="block text-[10px] tracking-[0.28em] text-muted uppercase">{SOCIAL_NAMES[p.network]}</span>
                <span className="mt-1 block truncate font-display text-2xl">{p.handle}</span>
                <span className="mt-2 inline-block text-[10px] tracking-[0.24em] uppercase group-hover:text-gold">{t("follow")} →</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 pt-20 pb-8 md:pt-28">
        <h2 className="font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{t("latest")}</h2>
        {posts.length ? (
          <div className="mt-10">
            <SocialFeed posts={posts} labels={{ all: t("all"), open: t.raw("open") as string, pinned: t("pinned"), video: t("video"), reel: t("reel"), carousel: t("carousel") }} />
          </div>
        ) : (
          <div className="mt-10 grid items-center gap-8 border border-hairline p-8 md:grid-cols-[280px_1fr] md:p-12">
            <div className="relative aspect-square overflow-hidden rounded-full">
              <Image src={imgs.pages.mirror} alt="" fill sizes="280px" className="object-cover" />
            </div>
            <div>
              <p className="font-display text-3xl md:text-4xl">{t("emptyTitle")}</p>
              <p className="mt-3 max-w-lg text-muted">{t("emptyLead")}</p>
            </div>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-[1440px] px-6 pt-12 pb-24">
        <div className="relative overflow-hidden bg-[#0C0B0D] p-8 text-[#EDE6DA] md:p-14">
          <div aria-hidden className="absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,.3),transparent_65%)]" />
          <p className="relative font-display text-3xl md:text-5xl">{t("tagTitle")}</p>
          <p className="relative mt-4 max-w-xl text-[#EDE6DA]/70">{t("tagLead")}</p>
        </div>
      </section>
    </>
  );
}
