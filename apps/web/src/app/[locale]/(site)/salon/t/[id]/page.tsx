import { NextPages } from "@/components/ui/NextPages";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Actions } from "@/components/salon/Actions";
import { Like } from "@/components/salon/Like";
import { RichText } from "@/components/salon/RichText";
import { Avatar } from "@/components/salon/Avatar";
import { Composer } from "@/components/salon/Composer";
import { SalonJoin } from "@/components/salon/SalonJoin";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { me, tx, type Category, type Post, type Thread } from "@/lib/community";
import { sectionOn } from "@/lib/settings";
import type { Sign } from "@hov/astro/zodiac";
import { BackLink } from "@/components/ui/BackLink";

export const dynamic = "force-dynamic";

function Byline({ a, date, fmt }: { a: Thread["author"]; date: string; fmt: Awaited<ReturnType<typeof getFormatter>> }) {
  return (
    <div className="flex items-center gap-3">
      {a ? <Link href={`/u/${a.handle}`}><Avatar src={a.avatar_url} name={a.display_name} size={44} /></Link> : <Avatar name="?" size={44} />}
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm">
          {a ? <Link href={`/u/${a.handle}`} className="hover:text-gold">{a.display_name}</Link> : "—"}
          {a?.venus_sign && <SignGlyph sign={a.venus_sign as Sign} className="h-4 w-4 text-gold" />}
        </p>
        <p className="font-mono text-[11px] text-muted">{fmt.dateTime(new Date(date), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
      </div>
    </div>
  );
}

export default async function ThreadPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("community"))) notFound();
  const [t, tr, tin, fmt, { sb, user, member, staff }] = await Promise.all([getTranslations("Salon"), getTranslations("Readings"), getTranslations("SignsIn"), getFormatter(), me()]);
  const { data } = await sb.from("forum_threads").select("*, author:community_profiles(handle, display_name, avatar_url, venus_sign)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const th = data as unknown as Thread;
  const [{ data: cat }, { data: ps }] = await Promise.all([
    sb.from("forum_categories").select("*").eq("id", th.category_id).maybeSingle(),
    sb.from("forum_posts").select("*, author:community_profiles(handle, display_name, avatar_url, venus_sign)").eq("thread_id", id).order("created_at").limit(500),
  ]);
  const c = cat as Category | null;
  const ids = [id, ...((ps ?? []) as { id: string }[]).map((p) => p.id)];
  const { data: likes } = await sb.from("salon_likes").select("user_id, target_id").in("target_id", ids);
  const likeOf = (tid: string) => ({ count: (likes ?? []).filter((l) => l.target_id === tid).length, liked: !!user && (likes ?? []).some((l) => l.target_id === tid && l.user_id === user.id) });
  const posts = (ps ?? []) as unknown as Post[];
  const oracleRoom = c?.slug === "oracle" || c?.slug === "venus-talk";
  return (
    <>
    <div className="mx-auto grid max-w-[1200px] gap-12 hov-x pt-6 md:pt-8 lg:grid-cols-[1fr_300px]">
      <article>
        <BackLink href={c ? `/salon/${c.slug}` : "/salon"}>{c ? tx(c.name, locale) : t("back")}</BackLink>
        <h1 className="mt-6 font-display hov-h1">{th.title}</h1>
        <div className="mt-6 flex flex-wrap gap-2">
          {th.pinned && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] tracking-[0.08em] text-black uppercase">{t("pinned")}</span>}
          {th.locked && <span className="rounded-full border border-hairline px-2 py-0.5 text-[11px] tracking-[0.08em] uppercase">{t("locked")}</span>}
          {th.hidden && <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] tracking-[0.08em] text-red-600 uppercase">{t("hidden")}</span>}
        </div>
        <div className="mt-8 border-t border-hairline pt-6">
          <Byline a={th.author} date={th.created_at} fmt={fmt} />
          <div className="mt-5 text-[16px] leading-relaxed whitespace-pre-line"><RichText text={th.body} /></div>
          {th.edited_at && <p className="mt-2 text-[11px] text-muted italic">{t("edited")}</p>}
          <div className="mt-4"><Like type="thread" id={th.id} {...likeOf(th.id)} userId={member ? user!.id : null} /></div>
          <Actions table="forum_threads" id={th.id} body={th.body} mine={!!user && user.id === th.author_id} mod={staff} state={{ hidden: th.hidden, pinned: th.pinned, locked: th.locked }} after={c ? `/salon/${c.slug}` : "/salon"} />
        </div>
        <ol className="mt-10 space-y-6">
          {posts.map((p, i) => (
            <li key={p.id} className={`relative border-l-2 pl-5 ${p.hidden ? "border-red-400 opacity-50" : "border-hairline"}`} style={{ animation: `hov-fade .5s ${Math.min(i, 8) * 40}ms both` }}>
              <Byline a={p.author} date={p.created_at} fmt={fmt} />
              <div className="mt-3 text-[15px] leading-relaxed whitespace-pre-line"><RichText text={p.body} /></div>
              {p.edited_at && <p className="mt-1 text-[11px] text-muted italic">{t("edited")}</p>}
              <div className="mt-3"><Like type="post" id={p.id} {...likeOf(p.id)} userId={member ? user!.id : null} /></div>
              <Actions table="forum_posts" id={p.id} body={p.body} mine={!!user && user.id === p.author_id} mod={staff} state={{ hidden: p.hidden }} />
            </li>
          ))}
        </ol>
        <div className="mt-12 rounded-2xl border border-hairline p-6">
          {th.locked && !staff ? (
            <p className="text-muted">{t("closedThread")}</p>
          ) : !user || !member ? (
            <SalonJoin compact />
          ) : member.banned ? (
            <p className="text-muted">{t("banned")}</p>
          ) : (
            <Composer kind="reply" target={th.id} userId={user.id} placeholder={t("replyPh")} />
          )}
        </div>
      </article>
      <aside className="space-y-5 lg:sticky lg:top-[calc(var(--hov-header-h)+2rem)] lg:h-fit">
        {th.author?.venus_sign && (
          <Link href={`/shop?venus=${th.author.venus_sign}`} className="group block overflow-hidden border border-hairline p-6 transition-colors hover:border-gold">
            <SignGlyph sign={th.author.venus_sign as Sign} large className="h-16 w-16 text-gold transition-transform duration-700 group-hover:rotate-12" />
            <p className="mt-4 font-display text-xl">{t("venusIn", { sign: tin(th.author.venus_sign as Sign) })}</p>
            <p className="mt-1 text-[11px] tracking-[0.19em] text-muted uppercase group-hover:text-gold">Shop →</p>
          </Link>
        )}
        <Link href={oracleRoom ? "/readings?kind=complete#reading-complete" : "/readings"} className="group relative block overflow-hidden bg-[#0C0B0D] p-6 text-[#EDE6DA]">
          <span aria-hidden className="absolute -right-12 -bottom-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,.35),transparent_65%)] transition-transform duration-700 group-hover:scale-125" />
          <p className="relative text-[11px] tracking-[0.22em] text-[#C9A46A] uppercase">{tr("kicker")}</p>
          <p className="relative mt-3 font-display text-2xl leading-tight">{tr("title1")} <em className="text-[#C9A46A]">{tr("title2")}</em></p>
          <p className="relative mt-4 text-[11px] tracking-[0.19em] uppercase">→</p>
        </Link>
        <p className="text-[11px] leading-relaxed text-muted">{t("rules")}</p>
      </aside>
    </div>
      <NextPages page="salon" />
    </>
  );
}
