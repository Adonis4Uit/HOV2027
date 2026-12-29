import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { NetworkMark, networkName, SocialIcon, SOCIAL_NAMES } from "@/components/icons/SocialIcons";
import { RibbonFx } from "./RibbonFx";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { getFeed, getSocialSettings, postHref, shortCaption, socialProfiles, type SocialPost } from "@/lib/social";

/**
 * Home: the social band. Only still previews (no embeds, no video), lazy-loaded and small, drifting in a
 * slow ribbon that pauses on hover. Without posts it shows an editorial collage and the follow buttons.
 */
export async function SocialBand() {
  const [t, settings, posts, imgs] = await Promise.all([getTranslations("Social"), getSettings(), getFeed((await getSocialSettings()).homeCount).then((l) => l.filter((p) => p.image)), getSiteImages()]);
  const profiles = socialProfiles(settings.contact).filter((p) => p.network !== "facebook" || p.url !== settings.contact.instagram);
  const ig = profiles.find((p) => p.network === "instagram");
  return (
    <section className="relative isolate overflow-hidden bg-[#0C0B0D] py-20 text-[#EDE6DA] md:py-28">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute -top-40 left-1/4 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(110,35,64,.45),transparent_65%)] blur-2xl" />
        <div className="absolute -bottom-40 right-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(201,164,106,.18),transparent_65%)] blur-2xl" />
      </div>
      <div className="mx-auto grid max-w-[1440px] gap-8 hov-x md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <p className="flex items-center gap-3 text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase" data-reveal="rise">
            <span className="h-px w-8 bg-[#C9A46A]/70" /> {t("bandKicker")} · {ig?.handle ?? "@houseofvenus.pl"}
          </p>
          <h2 className="mt-5 font-display text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.92] tracking-[-0.02em]" data-reveal="mask">
            {t("bandTitle1")} <em className="font-normal text-[#C9A46A]">{t("bandTitle2")}</em>
          </h2>
        </div>
        <div className="md:col-span-5" data-reveal="rise">
          <p className="text-[15px] leading-relaxed text-[#EDE6DA]/65">{t("bandLead")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {profiles.slice(0, 2).map((p) => (
              <a key={p.network} href={p.url} target="_blank" rel="noopener noreferrer" className="group inline-flex h-11 items-center gap-2.5 rounded-full border border-[#EDE6DA]/25 pr-5 pl-2 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-[#C9A46A] hover:text-[#C9A46A]">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EDE6DA] text-[#0C0B0D] transition-colors group-hover:bg-[#C9A46A]"><SocialIcon network={p.network} className="h-3.5 w-3.5" /></span>
                {SOCIAL_NAMES[p.network]}
              </a>
            ))}
            <Link href="/social" className="inline-flex h-11 items-center gap-2 px-2 text-[11px] tracking-[0.2em] text-[#EDE6DA]/70 uppercase hover:text-[#C9A46A]">{t("seeAll")} →</Link>
          </div>
        </div>
      </div>

      {posts.length >= 3 ? (
        <Ribbon posts={posts} openLabel={(n) => t("open", { network: n })} />
      ) : (
        <Collage images={[imgs.looks.leo!, imgs.stills.libra!, imgs.pages.journal, imgs.looks.taurus!, imgs.stills.scorpio!]} title={t("emptyTitle")} lead={t("emptyLead")} />
      )}
    </section>
  );
}

function Ribbon({ posts, openLabel }: { posts: SocialPost[]; openLabel: (n: string) => string }) {
  // One "half" is always long enough to fill the widest screen (at least 14 cards), so the loop never shows a gap.
  const half = Array.from({ length: Math.max(1, Math.ceil(14 / posts.length)) }, () => posts).flat();
  const rows = posts.length >= 6 ? [half, [...half.slice(Math.ceil(half.length / 2)), ...half.slice(0, Math.ceil(half.length / 2))]] : [half];
  return (
    <RibbonFx>
      {rows.map((row, r) => (
        <div key={r} className={`group/rb relative [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)] ${r ? "-mt-4 hidden md:block" : "mt-6"} pt-8 pb-10`} data-no-hint>
          <ul
            className="flex w-max animate-[hov-marquee_70s_linear_infinite] group-hover/rb:[animation-play-state:paused] motion-reduce:animate-none"
            style={{ animationDuration: `${Math.max(45, row.length * 6)}s`, animationDirection: r ? "reverse" : undefined }}
          >
            {[...row, ...row].map((p, i) => {
              const ghost = i >= posts.length || r > 0;
              return (
                <li key={`${p.id}-${i}`} aria-hidden={ghost} className={`pr-4 md:pr-5 ${(i % row.length) % 2 ? "pt-8" : ""}`}>
                  <Link href={postHref(p) && p.network !== "house" ? postHref(p)! : "/social"} target={p.network !== "house" ? "_blank" : undefined} tabIndex={ghost ? -1 : 0} aria-label={openLabel(networkName(p.network))} className="hov-sb-card group relative block w-[180px] overflow-hidden rounded-2xl bg-[#1a1619] shadow-[0_24px_50px_-24px_rgba(0,0,0,.9)] ring-1 ring-white/10 transition-[transform,box-shadow] duration-500 hover:-translate-y-2 hover:shadow-[0_30px_60px_-20px_rgba(201,164,106,.45)] hover:ring-[#C9A46A]/60 md:w-[220px]">
                    <div className={`relative ${p.network === "tiktok" || p.kind === "reel" ? "aspect-[9/14]" : "aspect-[4/5]"}`}>
                      <Image src={p.image!} alt="" fill sizes="220px" loading="lazy" unoptimized={p.image!.endsWith(".gif")} className="object-cover transition-transform duration-[1200ms] group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
                      <span className="absolute top-3 left-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"><NetworkMark network={p.network} className="h-3.5 w-3.5" /></span>
                      {(p.kind === "reel" || p.kind === "video" || p.kind === "gif") && <span className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[11px] text-black">▶︎</span>}
                      {p.caption && <p className="absolute inset-x-0 bottom-0 line-clamp-3 translate-y-2 p-3 text-[12px] leading-snug text-white/90 opacity-0 transition-[opacity,transform] duration-500 group-hover:translate-y-0 group-hover:opacity-100">{shortCaption(p.caption, 110)}</p>}
                      <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-[1100ms] group-hover:translate-x-full" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </RibbonFx>
  );
}

function Collage({ images, title, lead }: { images: (string | import("next/image").StaticImageData)[]; title: string; lead: string }) {
  const rot = [-7, 4, -2, 6, -4];
  return (
    <div className="mx-auto mt-14 grid max-w-[1440px] items-center gap-10 hov-x md:grid-cols-12">
      <div className="relative h-[300px] md:col-span-7 md:h-[380px]">
        {images.map((src, i) => (
          <div key={i} className="absolute top-1/2 w-[38%] max-w-[210px] -translate-y-1/2 rounded-xl bg-[#EDE6DA] p-2 pb-7 shadow-[0_30px_60px_-25px_rgba(0,0,0,.9)] transition-transform duration-700 hover:z-10 hover:scale-105 md:w-[26%]" style={{ left: `${4 + i * 15}%`, transform: `translateY(-50%) rotate(${rot[i]}deg)`, zIndex: i === 2 ? 5 : i }}>
            <div className="relative aspect-square overflow-hidden rounded-md">
              <Image src={src} alt="" fill sizes="210px" loading="lazy" className="object-cover" />
            </div>
          </div>
        ))}
      </div>
      <div className="md:col-span-5" data-reveal="rise">
        <p className="font-display text-3xl leading-tight md:text-4xl">{title}</p>
        <p className="mt-3 text-[15px] text-[#EDE6DA]/65">{lead}</p>
      </div>
    </div>
  );
}
