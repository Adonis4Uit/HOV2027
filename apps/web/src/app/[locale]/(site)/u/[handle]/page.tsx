import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Actions } from "@/components/salon/Actions";
import { Avatar, Stars } from "@/components/salon/Avatar";
import { Composer } from "@/components/salon/Composer";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { me, type Member, type Signs } from "@/lib/community";
import { SkyRow } from "@/components/salon/SkyRow";
import { RichText } from "@/components/salon/RichText";
import { sectionOn } from "@/lib/settings";
import { pieceNames } from "@/lib/catalog";
import { getSiteImages } from "@/lib/site-media";
import type { Sign } from "@hov/astro/zodiac";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  return { title: `@${handle} · House of Venus`, robots: { index: false } };
}

export default async function MemberPage({ params }: { params: Promise<{ locale: string; handle: string }> }) {
  const { locale, handle } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("community"))) notFound();
  const [t, tr, tin, fmt, imgs, { sb, user, member: mine, staff }] = await Promise.all([getTranslations("Salon"), getTranslations("Reviews"), getTranslations("SignsIn"), getFormatter(), getSiteImages(), me()]);
  const { data } = await sb.from("community_profiles").select("*").eq("handle", handle.toLowerCase()).maybeSingle();
  if (!data) notFound();
  const m = data as Member;
  const isMe = user?.id === m.id;
  if ((!m.visible || m.banned) && !isMe && !staff)
    return <p className="mx-auto max-w-xl hov-x py-32 text-center font-display text-3xl italic">{t("private")}</p>;
  const [{ data: wall }, { data: threads }, { data: reviews }, { data: bought }] = await Promise.all([
    sb.from("wall_posts").select("id, body, hidden, created_at, author_id, author:community_profiles!wall_posts_author_id_fkey(handle, display_name, avatar_url, venus_sign)").eq("profile_id", m.id).order("created_at", { ascending: false }).limit(60),
    sb.from("forum_threads").select("id, title, reply_count, last_post_at").eq("author_id", m.id).eq("hidden", false).order("created_at", { ascending: false }).limit(20),
    sb.from("reviews").select("id, rating, title, body, verified, created_at, product_id").eq("author_id", m.id).eq("status", "approved").order("created_at", { ascending: false }).limit(20),
    sb.rpc("member_purchases", { p_member: m.id }),
  ]);
  const { data: sg } = await sb.rpc("member_signs", { p_member: m.id }).maybeSingle();
  const prodIds = [...new Set((reviews ?? []).map((r) => r.product_id).filter(Boolean))] as string[];
  const { data: prods } = prodIds.length ? await sb.from("products").select("id, slug, title").in("id", prodIds) : { data: [] };
  const names = await pieceNames(locale), sign = m.venus_sign as Sign | null;
  const cover = m.cover_url || (sign ? (imgs.looks[sign] as string) : imgs.pages.venus);
  type W = { id: string; body: string; hidden: boolean; created_at: string; author_id: string; author: { handle: string; display_name: string; avatar_url: string | null } | null };
  const tabs = [
    ["wall", t("wall"), (wall ?? []).length],
    ["threads", t("threadsTab"), (threads ?? []).length],
    ["reviews", t("reviewsTab"), (reviews ?? []).length],
    ...((bought ?? []).length ? [["wardrobe", t("wardrobeTab"), (bought ?? []).length]] : []),
  ] as [string, string, number][];
  return (
    <div className="pb-24">
      <header className="relative isolate h-[260px] overflow-hidden bg-[#0C0B0D] md:h-[360px]">
        <Image src={cover} alt="" fill preload sizes="100vw" className="hov-kenburns object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/10 to-transparent" />
      </header>
      <div className="mx-auto -mt-20 max-w-[1200px] hov-x md:-mt-24">
        <div className="relative flex flex-col items-center gap-5 text-center md:flex-row md:items-end md:text-left">
          <span className="relative">
            <Avatar src={m.avatar_url} name={m.display_name} size={148} className="ring-4 ring-bg" />
            {sign && <span className="absolute right-1 bottom-1 flex h-11 w-11 items-center justify-center rounded-full bg-bg shadow-lg ring-1 ring-gold/40"><SignGlyph sign={sign} large className="h-8 w-8 text-gold" /></span>}
          </span>
          <div className="min-w-0 flex-1 pb-2">
            <h1 className="font-display hov-h1">{m.display_name}</h1>
            <p className="mt-2 font-mono text-sm text-muted">@{m.handle}{sign ? ` · ${t("venusIn", { sign: tin(sign) })}` : ""}</p>
            <p className="mt-1 text-[11px] tracking-[0.2em] text-muted uppercase">{t("since", { date: fmt.dateTime(new Date(m.created_at), { month: "long", year: "numeric" }) })}</p>
          </div>
          <div className="flex gap-2 pb-2">
            {isMe ? (
              <Link href="/account/community" className="inline-flex h-11 items-center border border-ink px-5 text-[11px] tracking-[0.18em] uppercase hover:bg-ink hover:text-bg">{t("edit_page")}</Link>
            ) : user && mine ? (
              <Link href={`/account/messages?to=${m.handle}`} className="inline-flex h-11 items-center gap-2 bg-ink px-5 text-[11px] tracking-[0.18em] text-bg uppercase hover:bg-plum">✉ {t("message")}</Link>
            ) : null}
            {sign && <Link href={`/venus/${sign}`} className="inline-flex h-11 items-center border border-hairline px-4 text-[11px] tracking-[0.18em] uppercase hover:border-gold">♀ {tin(sign)}</Link>}
          </div>
        </div>
        {sg ? <div className="mt-8 flex justify-center md:justify-start"><SkyRow signs={sg as Signs} /></div> : null}
        {m.bio && <p className="mx-auto mt-8 max-w-2xl text-center font-display text-2xl leading-snug italic md:mx-0 md:text-left">{m.bio}</p>}

        <nav className="hov-noscrollbar sticky top-[var(--hov-header-h)] z-20 hov-bleed hov-x mt-10 flex gap-2 overflow-x-auto border-y border-hairline bg-bg/95 py-3 backdrop-blur">
          {tabs.map(([k, label, n]) => (
            <a key={k} href={`#${k}`} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-hairline px-4 py-2 text-[11px] tracking-[0.16em] uppercase hover:border-gold">{label}<span className="font-mono text-muted">{n}</span></a>
          ))}
        </nav>

        <section id="wall" className="scroll-mt-40 pt-12">
          <h2 className="font-display text-3xl">{t("wall")}</h2>
          {user && mine && !mine.banned && <div className="mt-6"><Composer kind="wall" target={m.id} userId={user.id} rows={3} placeholder={t("wallPh", { name: m.display_name })} /></div>}
          <ul className="mt-8 space-y-4">
            {!(wall ?? []).length && <li className="border border-dashed border-hairline p-8 text-center text-muted">{t("wallEmpty")}</li>}
            {((wall ?? []) as unknown as W[]).map((w) => (
              <li key={w.id} className={`flex gap-4 rounded-2xl border border-hairline p-5 ${w.hidden ? "opacity-50" : ""}`}>
                {w.author ? <Link href={`/u/${w.author.handle}`}><Avatar src={w.author.avatar_url} name={w.author.display_name} size={40} /></Link> : <Avatar name="?" size={40} />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm"><Link href={`/u/${w.author?.handle ?? ""}`} className="hover:text-gold">{w.author?.display_name}</Link> <span className="font-mono text-[11px] text-muted">· {fmt.relativeTime(new Date(w.created_at))}</span></p>
                  <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-line"><RichText text={w.body} /></p>
                  <Actions table="wall_posts" id={w.id} mine={user?.id === w.author_id || isMe} mod={staff} state={{ hidden: w.hidden }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="threads" className="scroll-mt-40 pt-16">
          <h2 className="font-display text-3xl">{t("threadsTab")}</h2>
          <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
            {(threads ?? []).map((th) => (
              <li key={th.id}><Link href={`/salon/t/${th.id}`} className="flex items-center justify-between gap-4 py-4 hover:text-gold"><span className="font-display text-xl">{th.title}</span><span className="font-mono text-xs text-muted">{th.reply_count}</span></Link></li>
            ))}
          </ul>
        </section>

        <section id="reviews" className="scroll-mt-40 pt-16">
          <h2 className="font-display text-3xl">{t("reviewsTab")}</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {(reviews ?? []).map((r) => {
              const p = (prods ?? []).find((x) => x.id === r.product_id);
              return (
                <li key={r.id} className="border border-hairline p-5">
                  <div className="flex items-center justify-between"><Stars n={r.rating} />{r.verified && <span className="text-[11px] tracking-[0.08em] text-gold uppercase">✓ {tr("verified")}</span>}</div>
                  {p && <Link href={`/shop/${p.slug}`} className="mt-2 block text-[11px] tracking-[0.16em] text-muted uppercase hover:text-gold">{names.of(p.slug, p.title)} →</Link>}
                  {r.title && <p className="mt-2 font-display text-xl">{r.title}</p>}
                  {r.body && <p className="mt-1 text-sm text-muted">{r.body}</p>}
                </li>
              );
            })}
          </ul>
        </section>

        {(bought ?? []).length > 0 && (
          <section id="wardrobe" className="scroll-mt-40 pt-16">
            <h2 className="font-display text-3xl">{t("wardrobeTab")}</h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {((bought ?? []) as { slug: string; title: string; image: string | null }[]).map((b) => (
                <li key={b.slug}>
                  <Link href={`/shop/${b.slug}`} className="group block">
                    <span className="relative block aspect-[3/4] overflow-hidden bg-[#0C0B0D]">{b.image && <Image src={b.image} alt="" fill sizes="25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />}</span>
                    <span className="mt-2 block text-sm">{names.of(b.slug, b.title)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
