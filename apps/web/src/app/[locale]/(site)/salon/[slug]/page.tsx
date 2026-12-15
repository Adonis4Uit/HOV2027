import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Avatar } from "@/components/salon/Avatar";
import { Composer } from "@/components/salon/Composer";
import { SalonJoin } from "@/components/salon/SalonJoin";
import { Link } from "@/i18n/navigation";
import { me, tx, type Category, type Thread } from "@/lib/community";
import { sectionOn } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { RichText } from "@/components/salon/RichText";

export const dynamic = "force-dynamic";

export default async function Room({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("community"))) notFound();
  const [t, fmt, imgs, { sb, user, member, staff }] = await Promise.all([getTranslations("Salon"), getFormatter(), getSiteImages(), me()]);
  const { data: c } = await sb.from("forum_categories").select("*").eq("slug", slug).maybeSingle();
  if (!c) notFound();
  const cat = c as Category;
  const { data } = await sb.from("forum_threads").select("id, title, body, reply_count, last_post_at, pinned, locked, hidden, created_at, author:community_profiles(handle, display_name, avatar_url, venus_sign)").eq("category_id", cat.id).order("pinned", { ascending: false }).order("last_post_at", { ascending: false }).limit(100);
  const threads = (data ?? []) as unknown as Thread[];
  return (
    <div className="mx-auto max-w-[1100px] px-6 pt-12 pb-24 md:pt-20">
      <Link href="/salon" className="text-[11px] tracking-[0.24em] text-muted uppercase hover:text-gold">← {t("back")}</Link>
      <header className="relative mt-8 overflow-hidden rounded-3xl border border-hairline">
        {cat.image && (
          <span aria-hidden className="absolute inset-y-0 right-0 w-full sm:w-[70%] [mask-image:linear-gradient(to_left,#000_35%,transparent)]">
            <Image src={cat.image} alt="" fill preload sizes="(min-width: 640px) 70vw, 100vw" className="hov-kenburns object-cover" />
          </span>
        )}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-bg via-bg/80 to-transparent" />
        <div className="relative flex items-start gap-5 p-7 md:p-12">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-bg/80 text-gold backdrop-blur"><Icon name={(cat.icon ?? "star") as IconName} className="h-7 w-7" /></span>
          <div>
            <h1 className="font-display text-[clamp(2.6rem,6vw,4.6rem)] leading-[0.92]">{tx(cat.name, locale)}</h1>
            <p className="mt-3 max-w-md text-muted">{tx(cat.description, locale)}</p>
          </div>
        </div>
      </header>

      <div className="mt-12 rounded-2xl border border-hairline p-6 md:p-8">
        <p className="mb-4 font-display text-2xl">{t("newThread")}</p>
        {cat.locked && !staff ? (
          <p className="text-muted">{t("closedRoom")}</p>
        ) : !user || !member ? (
          <div className="text-ink"><SalonJoin compact /></div>
        ) : member.banned ? (
          <p className="text-muted">{t("banned")}</p>
        ) : (
          <Composer kind="thread" target={cat.id} userId={user.id} withTitle rows={5} />
        )}
      </div>

      <ul className="mt-12 space-y-3">
        {!threads.length && <li className="border border-dashed border-hairline p-10 text-center text-muted">{t("empty")}</li>}
        {threads.map((th, i) => (
          <li key={th.id} style={{ animation: `hov-card .6s ${Math.min(i, 10) * 40}ms both` }}>
            <Link href={`/salon/t/${th.id}`} className={`group relative flex gap-4 overflow-hidden rounded-2xl border bg-bg p-5 transition-all duration-500 hover:-translate-y-0.5 hover:border-gold hover:shadow-[0_24px_60px_-40px_rgba(0,0,0,.5)] ${th.pinned ? "border-gold/50" : "border-hairline"} ${th.hidden ? "opacity-50" : ""}`}>
              {(() => {
                const img = th.author?.venus_sign ? imgs.looks[th.author.venus_sign] : cat.image;
                return img ? (
                  <span aria-hidden className="absolute inset-y-0 right-0 w-1/2 [mask-image:linear-gradient(to_left,#000_20%,transparent)]">
                    <Image src={img} alt="" fill sizes="40vw" className="object-cover opacity-45 saturate-[.8] transition-all duration-[1400ms] group-hover:scale-105 group-hover:opacity-70" />
                  </span>
                ) : null;
              })()}
              <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-bg from-40% via-bg/80 to-transparent" />
              <span className="relative"><Avatar src={th.author?.avatar_url} name={th.author?.display_name ?? "?"} size={44} /></span>
              <span className="relative min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  {th.pinned && <span className="rounded-full bg-gold px-2 py-0.5 text-[9px] tracking-[0.14em] text-black uppercase">{t("pinned")}</span>}
                  {th.locked && <span className="rounded-full border border-hairline px-2 py-0.5 text-[9px] tracking-[0.14em] uppercase">{t("locked")}</span>}
                  {th.hidden && <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[9px] tracking-[0.14em] text-red-600 uppercase">{t("hidden")}</span>}
                </span>
                <span className="mt-1 block font-display text-2xl leading-tight group-hover:text-gold">{th.title}</span>
                <span className="mt-1 line-clamp-2 block text-sm text-muted"><RichText text={th.body} /></span>
                <span className="mt-3 block text-[11px] text-muted">{th.author?.display_name} · {fmt.relativeTime(new Date(th.last_post_at))}</span>
              </span>
              <span className="relative flex shrink-0 flex-col items-center justify-center rounded-xl border border-hairline bg-bg/80 px-3 backdrop-blur">
                <span className="font-display text-2xl leading-none">{th.reply_count}</span>
                <span className="text-[9px] tracking-[0.14em] text-muted uppercase">{t("replies")}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
