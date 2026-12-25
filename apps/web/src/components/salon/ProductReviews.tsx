import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { summary, withAuthors, type Review } from "@/lib/community";
import { createClient } from "@/lib/supabase/server";
import { Avatar, Stars } from "./Avatar";
import { ReviewForm } from "./ReviewForm";
import { getSettings } from "@/lib/settings";

/** Reviews of a piece (and, when it has none yet, of the house) with the form to add one. */
export async function ProductReviews({ productId }: { productId: string }) {
  const [t, fmt, sb] = await Promise.all([getTranslations("Reviews"), getFormatter(), createClient()]);
  const { data } = await sb.from("reviews").select("*").eq("status", "approved").eq("product_id", productId).order("created_at", { ascending: false }).limit(30);
  const list = await withAuthors(sb, (data ?? []) as Review[]);
  const { avg, n } = summary(list);
  const photos = (await getSettings()).plus.tools.reviewPhotos;
  return (
    <section id="reviews" className="mx-auto max-w-[1440px] scroll-mt-24 hov-x pt-24">
      <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
        <div>
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <div className="mt-4 flex items-end gap-4">
            <span className="font-display text-6xl leading-none">{n ? avg.toFixed(1) : "—"}</span>
            <span><Stars n={avg} className="text-lg" /><span className="block text-[11px] tracking-[0.19em] text-muted uppercase">{t("count", { n })}</span></span>
          </div>
          <div className="mt-8 border-t border-hairline pt-6">
            <p className="mb-4 font-display text-2xl">{t("write")}</p>
            <ReviewForm productId={productId} photos={photos} />
          </div>
        </div>
        <ul className="space-y-4">
          {!list.length && <li className="border border-dashed border-hairline p-8 text-center text-muted">{t("none")}</li>}
          {list.map((r) => {
            const name = r.is_sample ? r.sample_name ?? "—" : r.author?.display_name ?? "Venus";
            return (
              <li key={r.id} className="border border-hairline p-6">
                <div className="flex flex-wrap items-center gap-3">
                  {r.author?.handle ? <Link href={`/u/${r.author.handle}`}><Avatar src={r.author.avatar_url} name={name} size={40} /></Link> : <Avatar name={name} size={40} />}
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm">{name}</span>
                    <span className="block font-mono text-[11px] text-muted">{fmt.dateTime(new Date(r.created_at), { day: "numeric", month: "short", year: "numeric" })}</span>
                  </span>
                  <Stars n={r.rating} />
                </div>
                {r.verified && <p className="mt-3 text-[11px] tracking-[0.13em] text-gold uppercase">✓ {t("verified")}</p>}
                {r.is_sample && <p className="mt-3 inline-block rounded-full bg-plum/10 px-2 py-0.5 text-[11px] tracking-[0.08em] text-plum uppercase">{t("sample")}</p>}
                {r.title && <p className="mt-3 font-display text-xl">{r.title}</p>}
                {r.body && <p className="mt-2 text-[15px] leading-relaxed text-muted">{r.body}</p>}
                {photos && (r as { photo?: string | null }).photo && <img src={(r as { photo?: string }).photo} alt={t("photoAlt")} loading="lazy" className="mt-4 h-48 w-36 rounded-xl object-cover" />}
                {r.reply && <p className="mt-4 border-l-2 border-gold pl-4 text-sm"><span className="block text-[11px] tracking-[0.16em] text-gold uppercase">{t("reply")}</span>{r.reply}</p>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
