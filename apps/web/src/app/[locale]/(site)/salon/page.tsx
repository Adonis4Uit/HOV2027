import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Avatar } from "@/components/salon/Avatar";
import { SalonJoin } from "@/components/salon/SalonJoin";
import { PageHero } from "@/components/ui/PageHero";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { me, tx, type Category, type Member, type Thread } from "@/lib/community";
import { sectionOn } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import type { Sign } from "@hov/astro/zodiac";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Salon" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("lead") };
}

export default async function Salon({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("community"))) notFound();
  const [t, fmt, imgs, { sb, user, member }] = await Promise.all([getTranslations("Salon"), getFormatter(), getSiteImages(), me()]);
  const [{ data: cats }, { data: latest }, { data: members }] = await Promise.all([
    sb.from("forum_categories").select("*").order("sort"),
    sb.from("forum_threads").select("id, category_id, title, reply_count, last_post_at, pinned, locked, created_at, author:community_profiles(handle, display_name, avatar_url, venus_sign)").eq("hidden", false).order("last_post_at", { ascending: false }).limit(8),
    sb.from("community_profiles").select("handle, display_name, avatar_url, venus_sign").eq("visible", true).eq("banned", false).order("created_at", { ascending: false }).limit(18),
  ]);
  const counts = new Map<string, number>();
  const { data: all } = await sb.from("forum_threads").select("category_id").eq("hidden", false).limit(2000);
  (all ?? []).forEach((r) => counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1));
  const categories = (cats ?? []) as Category[];
  const threads = (latest ?? []) as unknown as Thread[];
  return (
    <>
      <PageHero image={imgs.pages.warsaw} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")}>
        {member ? (
          <Link href={`/u/${member.handle}`} className="inline-flex h-12 items-center gap-3 rounded-full bg-[#EDE6DA] py-1 pr-6 pl-1 text-[11px] tracking-[0.2em] text-[#0C0B0D] uppercase hover:bg-[#C9A46A]">
            <Avatar src={member.avatar_url} name={member.display_name} size={40} /> {member.display_name}
          </Link>
        ) : (
          <div className="w-full max-w-xl rounded-2xl border border-[#EDE6DA]/15 bg-[#0C0B0D]/55 p-5 backdrop-blur-md">
            <p className="mb-4 text-sm text-[#EDE6DA]/75">{t("joinLead")}</p>
            <SalonJoin />
          </div>
        )}
      </PageHero>

      <section className="mx-auto max-w-[1440px] px-6 pt-16 md:pt-24">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]">{t("rooms")}</h2>
          {user && member && <span className="hidden text-[11px] text-muted md:block">{t("rules")}</span>}
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
          {categories.map((c, i) => (
            <Link key={c.id} href={`/salon/${c.slug}`} className="group relative overflow-hidden border border-hairline p-7 transition-all duration-500 hover:-translate-y-1 hover:border-gold hover:shadow-[0_30px_60px_-35px_rgba(0,0,0,.5)]" style={{ ["--i" as string]: i }}>
              <span aria-hidden className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,.18),transparent_65%)] transition-transform duration-700 group-hover:scale-150" />
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 text-gold transition-transform duration-700 group-hover:rotate-12"><Icon name={(c.icon ?? "star") as IconName} className="h-5 w-5" /></span>
              <h3 className="relative mt-6 font-display text-3xl">{tx(c.name, locale)}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-muted">{tx(c.description, locale)}</p>
              <p className="relative mt-6 flex items-center justify-between text-[10px] tracking-[0.24em] text-muted uppercase">
                <span>{counts.get(c.id) ?? 0} {t("threads")}{c.locked ? ` · ${t("locked")}` : ""}</span>
                <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-12 px-6 pt-20 pb-24 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="font-display text-3xl">{t("latest")}</h2>
          <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
            {!threads.length && <li className="py-10 text-center text-muted">{t("empty")}</li>}
            {threads.map((th) => (
              <li key={th.id}>
                <Link href={`/salon/t/${th.id}`} className="group flex items-center gap-4 py-4 transition-colors hover:bg-surface md:px-3">
                  <Avatar src={th.author?.avatar_url} name={th.author?.display_name ?? "?"} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-xl group-hover:text-gold">{th.pinned && "📌 "}{th.title}</span>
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
        </aside>
      </section>
    </>
  );
}
