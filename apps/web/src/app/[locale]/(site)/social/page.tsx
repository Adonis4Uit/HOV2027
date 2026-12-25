import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SocialIcon, SOCIAL_NAMES } from "@/components/icons/SocialIcons";
import { SocialFeed } from "@/components/social/SocialFeed";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSettings, sectionOn } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { getFeed, getSocialSettings, igEmbed, socialProfiles, type SocialBlock } from "@/lib/social";
import { TikTokLive } from "@/components/social/TikTokLive";
import { InstagramLive } from "@/components/social/InstagramLive";
import { Fragment } from "react";
import { SocialStrip } from "@/components/social/SocialStrip";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function SocialPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("social"))) notFound();
  const [t, settings, posts, imgs, cfg] = await Promise.all([getTranslations("Social"), getSettings(), getFeed(60), getSiteImages(), getSocialSettings()]);
  const feedLabels = { all: t("all"), open: t.raw("open") as string, pinned: t("pinned"), video: t("video"), reel: t("reel"), carousel: t("carousel"), close: t("close"), house: t("house"), openLink: t("openLink") };
  const profiles = socialProfiles(settings.contact).filter((p) => p.network !== "facebook" || p.url !== settings.contact.instagram);
  const [first, second] = profiles;
  const tiktok = profiles.find((p) => p.network === "tiktok");
  const insta = profiles.find((p) => p.network === "instagram");
  const blocks: Record<SocialBlock, React.ReactNode> = {
    profiles: (
      <section className="mx-auto max-w-[1440px] hov-x pt-16 md:pt-24">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("profiles")}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
          {profiles.map((p, i) => (
            <a key={p.network} href={p.url} target="_blank" rel="noopener noreferrer" className="group relative flex items-center gap-5 overflow-hidden border border-hairline p-6 transition-colors hover:border-gold" style={{ ["--i" as string]: i }}>
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink text-bg transition-transform duration-700 group-hover:rotate-[14deg] group-hover:bg-gold">
                <SocialIcon network={p.network} className="h-7 w-7" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] tracking-[0.22em] text-muted uppercase">{SOCIAL_NAMES[p.network]}</span>
                <span className="mt-1 block truncate font-display text-2xl">{p.handle}</span>
                <span className="mt-2 inline-block text-[11px] tracking-[0.19em] uppercase group-hover:text-gold">{t("follow")} →</span>
              </span>
            </a>
          ))}
        </div>
      </section>
    ),
    live:
      cfg.tiktokMode === "house" && tiktok && posts.some((p) => p.network === "tiktok" && p.image) ? (
        <section className="mx-auto max-w-[1440px] hov-x pt-16 md:pt-24">
          <SocialStrip network="tiktok" posts={posts.filter((p) => p.network === "tiktok" && p.image)} handle={tiktok.handle} url={tiktok.url} labels={{ title: t("ttHouseTitle"), lead: t("ttHouseLead"), open: t("ttOpen") }} feed={feedLabels} />
        </section>
      ) : cfg.tiktokMode === "live" && cfg.sources.tiktok && tiktok ? (
        <section className="mx-auto max-w-[1440px] hov-x pt-16 md:pt-24">
          <TikTokLive handle={tiktok.handle} url={tiktok.url} labels={{ title: t("liveTitle"), lead: t("liveLead"), load: t("liveLoad"), note: t("liveNote") }} />
        </section>
      ) : null,
    liveIg:
      cfg.instagramMode === "house" && insta && posts.some((p) => p.network === "instagram" && p.image) ? (
        <section className="mx-auto max-w-[1440px] hov-x pt-10 md:pt-14">
          <SocialStrip network="instagram" posts={posts.filter((p) => p.network === "instagram" && p.image)} handle={insta.handle} url={insta.url} labels={{ title: t("igHouseTitle"), lead: t("igHouseLead"), open: t("igOpen") }} feed={feedLabels} />
        </section>
      ) : cfg.instagramMode === "live" && cfg.sources.instagram && insta ? (
        <section className="mx-auto max-w-[1440px] hov-x pt-10 md:pt-14">
          <InstagramLive handle={insta.handle} url={insta.url} embeds={posts.map((p) => igEmbed(p)).filter((x): x is string => !!x)} labels={{ title: t("igTitle"), lead: t("igLead"), load: t("igLoad"), note: t("igNote"), open: t("igOpen"), empty: t("igEmpty") }} />
        </section>
      ) : null,
    feed: (
      <section className="mx-auto max-w-[1440px] hov-x pt-20 pb-8 md:pt-28">
        <h2 className="font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{t("latest")}</h2>
        {posts.length ? (
          <div className="mt-10">
            <SocialFeed posts={posts} labels={feedLabels} />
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
    ),
    tag: (
      <section className="mx-auto max-w-[1440px] hov-x pt-12 pb-4 md:pb-16">
        <div className="relative overflow-hidden bg-[#0C0B0D] p-8 text-[#EDE6DA] md:p-14">
          <div aria-hidden className="absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,.3),transparent_65%)]" />
          <p className="relative font-display text-3xl md:text-5xl">{t("tagTitle")}</p>
          <p className="relative mt-4 max-w-xl text-[#EDE6DA]/70">{t("tagLead")}</p>
        </div>
      </section>
    ),
  };
  return (
    <>
      <PageHero page="social" image={imgs.pages.social} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")}>
        {first && <a href={first.url} target="_blank" rel="noopener noreferrer" className={heroBtn}><SocialIcon network={first.network} className="h-4 w-4" /> {t("followOn", { network: SOCIAL_NAMES[first.network] })}</a>}
        {second && <a href={second.url} target="_blank" rel="noopener noreferrer" className={heroBtnGhost}><SocialIcon network={second.network} className="h-4 w-4" /> {SOCIAL_NAMES[second.network]}</a>}
      </PageHero>
      {cfg.blocks.filter((b) => b.visible).map((b) => <Fragment key={b.key}>{blocks[b.key]}</Fragment>)}
      <NextPages page="social" here="/social" />
    </>
  );
}
