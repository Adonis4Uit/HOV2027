import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Avatar, Stars } from "@/components/salon/Avatar";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { createClient } from "@/lib/supabase/server";
import { summary, withAuthors, type AuthorCard, type Review } from "@/lib/community";
import type { Sign } from "@hov/astro/zodiac";

type Row = Review & { author: AuthorCard | null };

/** Home: reviews drifting in two rows (featured first). Samples are visible to the team only (database rule). */
export async function ReviewsBand() {
  const t = await getTranslations("Reviews");
  const sb = await createClient();
  const { data } = await sb
    .from("reviews")
    .select("id, rating, title, body, verified, created_at, is_sample, sample_name, sample_sign, featured, author_id, product_id, status, reply")
    .eq("status", "approved")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(24);
  const list = (await withAuthors(sb, (data ?? []) as Review[])).filter((r) => r.body || r.title) as Row[];
  if (list.length < 2) return null;
  const { avg, n } = summary(list.filter((r) => !r.is_sample).length ? list.filter((r) => !r.is_sample) : list);
  const fill = (r: Row[]) => {
    let out = [...r];
    while (out.length < 6) out = [...out, ...r];
    return out;
  };
  const rows = list.length < 6 ? [fill(list)] : [fill(list.filter((_, i) => i % 2 === 0)), fill(list.filter((_, i) => i % 2 === 1))];
  return (
    <section className="relative overflow-hidden pt-20 pb-6 md:py-28">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-6 hov-x">
        <div>
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase" data-reveal="rise">{t("bandKicker")}</p>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.92]" data-reveal="mask">{t("bandTitle")}</h2>
        </div>
        <div className="flex items-center gap-4" data-reveal="rise">
          <span className="font-display text-6xl leading-none">{avg.toFixed(1)}</span>
          <span>
            <Stars n={avg} className="text-lg" />
            <span className="block text-[11px] tracking-[0.19em] text-muted uppercase">{t("count", { n })}</span>
          </span>
        </div>
      </div>
      <div className="mt-12 space-y-4 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]" data-no-hint>
        {rows.map((row, r) => (
          <div key={r} className="group/rv flex overflow-hidden">
            <ul className={`flex w-max shrink-0 gap-4 pr-4 group-hover/rv:[animation-play-state:paused] motion-reduce:animate-none ${r ? "animate-[hov-marquee_80s_linear_infinite_reverse]" : "animate-[hov-marquee_70s_linear_infinite]"}`}>
              {[...row, ...row].map((rv, i) => {
                const name = rv.is_sample ? rv.sample_name ?? "—" : rv.author?.display_name ?? t("house");
                const sign = (rv.is_sample ? rv.sample_sign : rv.author?.venus_sign) as Sign | null;
                const card = (
                  <figure className="flex h-full w-[300px] flex-col rounded-2xl border border-hairline bg-surface p-6 transition-transform duration-500 hover:-translate-y-1 md:w-[360px]">
                    <div className="flex items-center justify-between">
                      <Stars n={rv.rating} />
                      {rv.is_sample ? <span className="rounded-full bg-plum/10 px-2 py-0.5 text-[11px] tracking-[0.08em] text-plum uppercase dark:bg-gold/15 dark:text-gold">{t("sample")}</span> : rv.verified ? <span className="text-[11px] tracking-[0.08em] text-gold uppercase">✓ {t("verified")}</span> : null}
                    </div>
                    {rv.title && <p className="mt-4 font-display text-xl leading-snug">“{rv.title}”</p>}
                    {rv.body && <blockquote className="mt-2 line-clamp-4 text-sm leading-relaxed text-muted">{rv.body}</blockquote>}
                    <figcaption className="mt-auto flex items-center gap-3 pt-5">
                      <Avatar src={rv.is_sample ? null : rv.author?.avatar_url} name={name} size={36} />
                      <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
                      {sign && <SignGlyph sign={sign} className="h-5 w-5 text-gold" />}
                    </figcaption>
                  </figure>
                );
                return (
                  <li key={`${rv.id}-${i}`} aria-hidden={i >= row.length}>
                    {!rv.is_sample && rv.author?.handle ? <Link href={`/u/${rv.author.handle}`} tabIndex={i >= row.length ? -1 : 0}>{card}</Link> : card}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
