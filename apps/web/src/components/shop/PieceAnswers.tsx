import { getLocale, getTranslations } from "next-intl/server";
import { sayL3, type L3p } from "@/lib/l3";
import { createPublicClient } from "@/lib/supabase/public";
import { AskPiece } from "./AskPiece";

type Row = { id: string; name: string; locale: string; question: string; question_i18n: L3p; answer: L3p; at: string };

/** C4 (25/12): questions of the visitors with the answer of the garment, in the first person (Admin › Products › Questions). */
export async function PieceAnswers({ productId, slug, title, sold }: { productId: string; slug: string; title: string; sold: boolean }) {
  const [t, locale] = await Promise.all([getTranslations("PieceAnswers"), getLocale()]);
  const { data } = await createPublicClient().rpc("piece_answers" as never, { p_product: productId } as never, { get: true });
  const rows = ((data ?? []) as unknown as Row[]).map((r) => ({ id: r.id, name: r.name, q: r.locale === locale ? r.question : sayL3({ [r.locale]: r.question, ...r.question_i18n }, locale), a: sayL3(r.answer, locale) })).filter((r) => r.a);
  if (sold && !rows.length) return null;
  return (
    <section id="questions" className="mx-auto max-w-[1440px] scroll-mt-28 hov-x pt-24">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
        <div>
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.05] md:text-5xl">{t("title")}</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">{t("lead")}</p>
          {!sold && <AskPiece productId={productId} slug={slug} />}
        </div>
        <div>
          {!rows.length ? <p className="rounded-2xl border border-dashed border-hairline p-8 text-center text-[15px] leading-relaxed text-muted">{t("none")}</p> : (
            <ul className="space-y-10">
              {rows.map((r) => (
                <li key={r.id}>
                  <p className="text-[15px] leading-relaxed"><span className="text-muted">{r.name ? t("asks", { name: r.name }) : t("someone")}</span> {r.q}</p>
                  <blockquote className="relative mt-3 rounded-2xl rounded-tl-sm border border-gold/40 bg-gold/[0.07] px-6 py-5">
                    <p className="font-display text-[1.35rem] leading-snug">{r.a}</p>
                    <footer className="mt-3 text-[13px] text-muted">{title}</footer>
                  </blockquote>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
