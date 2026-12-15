import { notFound } from "next/navigation";
import { getFormatter } from "next-intl/server";
import { tr } from "@/lib/articles";
import { Markdown } from "@/lib/markdown";
import { getPage } from "@/lib/pages";

export async function TextPage({ slug, locale, kicker }: { slug: string; locale: string; kicker: string }) {
  const page = await getPage(slug);
  if (!page) notFound();
  const fmt = await getFormatter();
  return (
    <article className="mx-auto max-w-[760px] px-6 pt-16 md:pt-24">
      <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{kicker}</p>
      <h1 className="mt-6 font-display text-[clamp(2.6rem,6vw,4.8rem)] leading-[0.95] tracking-[-0.02em]">
        <span className="hov-mask"><span>{tr(page.title, locale)}</span></span>
      </h1>
      <p className="mt-6 font-mono text-[10px] tracking-[0.24em] text-muted uppercase">{fmt.dateTime(new Date(page.updated_at), { dateStyle: "long" })}</p>
      <div className="hov-rise mt-6 text-[16px] leading-[1.8] [animation-delay:200ms]">
        <Markdown source={tr(page.body, locale)} />
      </div>
    </article>
  );
}
