import { pageMeta } from "@/lib/page-meta";
import { EmptyBox } from "@/components/ui/EmptyBox";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Avatar } from "@/components/salon/Avatar";
import { BookTeaser } from "@/components/salon/BookTeaser";
import { WeekTeaser } from "@/components/salon/WeekTeaser";
import { SalonJoin } from "@/components/salon/SalonJoin";
import { PageHero } from "@/components/ui/PageHero";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { me, tx, type Category, type Member, type Signs, type Thread } from "@/lib/community";
import Image from "next/image";
import { SalonMe } from "@/components/salon/SalonMe";
import { sectionOn } from "@/lib/settings";
import { getSiteImages, getUiMedia } from "@/lib/site-media";
import type { Sign } from "@hov/astro/zodiac";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Salon" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function Salon({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params;
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  setRequestLocale(locale);
  if (!(await sectionOn("community"))) notFound();
  const [t, fmt, imgs, { sb, user, member }] = await Promise.all([getTranslations("Salon"), getFormatter(), getSiteImages(), me()]);
  const [{ data: cats }, { data: latest }, { data: members }] = await Promise.all([
    sb.from("forum_categories").select("*").order("sort"),
    (q ? sb.from("forum_threads").select("id, category_id, title, reply_count, last_post_at, pinned, locked, created_at, author:community_profiles(handle, display_name, avatar_url, venus_sign)").eq("hidden", false).or(`title.ilike.%${q.replace(/[%,()]/g, " ")}%,body.ilike.%${q.replace(/[%,()]/g, " ")}%`).order("last_post_at", { ascending: false }).limit(30) : sb.from("forum_threads").select("id, category_id, title, reply_count, last_post_at, pinned, locked, created_at, author:community_profiles(handle, display_name, avatar_url, venus_sign)").eq("hidden", false).order("last_post_at", { ascending: false }).limit(8)),
    sb.from("community_profiles").select("handle, display_name, avatar_url, venus_sign").eq("visible", true).eq("banned", false).order("created_at", { ascending: false }).limit(18),
  ]);
  const counts = new Map<string, number>();
  const { data: all } = await sb.from("forum_threads").select("category_id").eq("hidden", false).limit(2000);
  (all ?? []).forEach((r) => counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1));
  const categories = (cats ?? []) as Category[];
  const welcome = categories.find((c) => c.slug === "welcome");
  const rooms = categories.filter((c) => c.slug !== "welcome");
  const { data: sg } = member ? await sb.rpc("member_signs", { p_member: member.id }).maybeSingle() : { data: null };
  const mySigns = (sg ?? { sun: null, moon: null, venus: null, ascendant: null, element: null }) as Signs;
  const threads = (latest ?? []) as unknown as Thread[];
  return (
    <>
      <PageHero page="salon" image={imgs.pages.warsaw} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")}>
        {member ? (
          <SalonMe m={member} signs={mySigns} />
        ) : (
          <div className="w-full max-w-xl rounded-2xl border border-[#EDE6DA]/15 bg-[#0C0B0D]/55 p-5 backdrop-blur-md">
            <p className="mb-4 text-sm text-[#EDE6DA]/75">{t("joinLead")}</p>
            <SalonJoin />
          </div>
        )}
      </PageHero>
      {!q && <WeekTeaser locale={locale} img={(await getUiMedia())["decor.salon-room"]} />}
      {!q && <BookTeaser locale={locale} />}

      <section className="mx-auto max-w-[1440px] hov-x pt-16 md:pt-24">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]">{t("rooms")}</h2>
          {user && member && <span className="hidden text-[11px] text-muted md:block">{t("rules")}</span>}
        </div>
        {welcome && (
          <Link href={`/salon/${welcome.slug}`} className="group relative mt-10 block overflow-hidden rounded-3xl border border-gold/40 bg-bg transition-shadow duration-700 hover:shadow-[0_40px_90px_-45px_rgba(110,35,64,.6)]">
            {welcome.image && (
              <span aria-hidden className="absolute inset-y-0 right-0 w-full sm:w-2/3 [mask-image:linear-gradient(to_left,#000_35%,transparent)]">
                <Image src={welcome.image} alt="" fill sizes="(min-width: 640px) 66vw, 100vw" className="object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-105" />
              </span>
            )}
            <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-bg via-bg/85 to-transparent sm:via-bg/70" />
            <span className="relative flex flex-col gap-5 p-7 md:p-12">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold text-[#0C0B0D] shadow-[0_10px_30px_-10px_rgba(201,164,106,.9)] transition-transform duration-700 group-hover:rotate-12"><span className="font-display text-2xl">♀</span></span>
              <span className="font-display text-[clamp(2.2rem,5vw,4rem)] leading-[0.95]">{tx(welcome.name, locale)}</span>
              <span className="max-w-md text-[15px] leading-relaxed text-muted">{t("helloLead")}</span>
              <span className="flex flex-wrap items-center gap-4">
                <span className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[11px] tracking-[0.19em] text-bg uppercase transition-colors group-hover:bg-plum">{t("sayHello")} →</span>
                <span className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("threads", { n: counts.get(welcome.id) ?? 0 })}</span>
              </span>
            </span>
          </Link>
        )}
        <div className="mt-6 grid gap-5 md:grid-cols-2" data-stagger>
          {rooms.map((c, i) => {
            const last = threads.find((th) => th.category_id === c.id);
            return (
              <Link key={c.id} href={`/salon/${c.slug}`} className="group relative min-h-[240px] overflow-hidden rounded-3xl border border-hairline bg-bg transition-all duration-700 hover:-translate-y-1 hover:border-gold/60 hover:shadow-[0_30px_70px_-40px_rgba(0,0,0,.55)]" style={{ ["--i" as string]: i }}>
                {c.image && (
                  <span aria-hidden className="absolute inset-y-0 right-0 w-[72%] [mask-image:linear-gradient(to_left,#000_30%,transparent)]">
                    <Image src={c.image} alt="" fill sizes="(min-width: 768px) 36vw, 72vw" className="object-cover opacity-90 saturate-[.85] transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-110" />
                  </span>
                )}
                <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-bg from-30% via-bg/75 to-transparent" />
                <span className="relative flex h-full min-h-[240px] flex-col p-7">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 bg-bg/80 text-gold backdrop-blur transition-transform duration-700 group-hover:rotate-12"><Icon name={(c.icon ?? "star") as IconName} className="h-5 w-5" /></span>
                  <span className="mt-5 max-w-[70%] font-display text-3xl leading-tight">{tx(c.name, locale)}</span>
                  <span className="mt-2 max-w-[62%] text-sm leading-relaxed text-muted">{tx(c.description, locale)}</span>
                  {last && <span className="mt-4 max-w-[62%] truncate text-[12px]"><span className="text-[11px] tracking-[0.11em] text-gold uppercase">{t("lastIn")} · </span>{last.title}</span>}
                  <span className="mt-auto flex items-center justify-between pt-6 text-[11px] tracking-[0.19em] text-muted uppercase">
                    <span>{t("threads", { n: counts.get(c.id) ?? 0 })}{c.locked ? ` · ${t("locked")}` : ""}</span>
                    <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-bg/85 px-4 text-ink backdrop-blur transition-all duration-500 group-hover:bg-ink group-hover:text-bg">{t("open")} →</span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-12 hov-x pt-20 pb-4 md:pb-16 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl">{q ? `“${q}”` : t("latest")}</h2>
            <form className="flex w-full max-w-xs items-center gap-2 border-b border-hairline focus-within:border-gold" action="">
              <Icon name="search" className="h-4 w-4 text-muted" />
              <input name="q" defaultValue={q} placeholder={t("search")} className="h-10 w-full bg-transparent text-sm focus:outline-none" />
            </form>
          </div>
          <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
            {!threads.length && <li className="py-6"><EmptyBox icon="users" title={t("empty")} /></li>}
            {threads.map((th) => (
              <li key={th.id}>
                <Link href={`/salon/t/${th.id}`} className="group flex items-center gap-4 py-4 transition-colors hover:bg-surface md:px-3">
                  <Avatar src={th.author?.avatar_url} name={th.author?.display_name ?? "?"} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-xl group-hover:text-gold">{th.pinned && <Icon name="star" className="mr-2 inline h-4 w-4 align-baseline text-gold" />}{th.title}</span>
                    <span className="block truncate text-[11px] text-muted">{th.author?.display_name} · {tx(categories.find((c) => c.id === th.category_id)?.name, locale)} · {fmt.relativeTime(new Date(th.last_post_at))}</span>
                  </span>
                  <span className="shrink-0 rounded-full border border-hairline px-3 py-1 font-mono text-[11px]">{th.reply_count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <aside>
          <h2 className="font-display text-3xl">{t("members")}</h2>
          <ul className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-6 lg:grid-cols-3">
            {((members ?? []) as Member[]).map((m) => (
              <li key={m.handle}>
                <Link href={`/u/${m.handle}`} className="group flex flex-col items-center gap-2 text-center">
                  <span className="relative transition-transform duration-500 group-hover:-translate-y-1">
                    <Avatar src={m.avatar_url} name={m.display_name} size={64} />
                    {m.venus_sign && <span className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-bg ring-1 ring-hairline"><SignGlyph sign={m.venus_sign as Sign} className="h-4 w-4 text-gold" /></span>}
                  </span>
                  <span className="w-full truncate text-[11px]">{m.display_name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/salon/members" className="mt-6 inline-flex items-center gap-2 border-b border-gold pb-1 text-[11px] tracking-[0.22em] uppercase">{t("allMembers")} →</Link>
        </aside>
      </section>
      <NextPages page="salon" here="/salon" />
    </>
  );
}
