import { PageTitle } from "@/components/ui/InnerHead";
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
    <article className="mx-auto max-w-[820px] hov-x pt-6 md:pt-8">
      <PageTitle up={["home"]} kicker={kicker} title={tr(page.title, locale)} />
      <p className="mt-6 font-mono text-[11px] tracking-[0.19em] text-muted uppercase">{fmt.dateTime(new Date(page.updated_at), { dateStyle: "long" })}</p>
      <div className="hov-rise mt-6 text-[16px] leading-[1.8] [animation-delay:200ms]">
        <Markdown source={tr(page.body, locale)} />
      </div>
    </article>
  );
}
