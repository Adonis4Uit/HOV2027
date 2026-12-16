import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ZineReader } from "@/components/zine/ZineReader";
import { Link } from "@/i18n/navigation";
import { sectionOn } from "@/lib/settings";
import { publishedIssues, say } from "@/lib/zine";
import { getZine } from "@/lib/zine-server";

export const revalidate = 300;

async function find(slug: string) {
  const zine = await getZine();
  return zine.enabled ? publishedIssues(zine).find((i) => i.slug === slug) ?? null : null;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const issue = await find(slug);
  if (!issue) return {};
  return { title: `${say(issue.title, locale)} · Zine N° ${issue.no} · House of Venus`, description: say(issue.subtitle, locale), openGraph: issue.cover ? { images: [issue.cover] } : undefined };
}

export default async function ZineIssuePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("zine"))) notFound();
  const [issue, t] = await Promise.all([find(slug), getTranslations("Zine")]);
  if (!issue) notFound();
  const labels = Object.fromEntries((["listen", "stop", "prev", "next", "page", "of", "pages", "print", "share", "copied", "full", "exit", "spread", "single", "hint", "issue"] as const).map((k) => [k, t(`reader.${k}`)])) as Parameters<typeof ZineReader>[0]["labels"];
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 pb-16 sm:px-6 md:pt-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <Link href="/zine" className="text-[11px] tracking-[0.24em] text-muted uppercase hover:text-gold">← {t("archiveLink")}</Link>
          <h1 className="mt-2 font-display text-[clamp(30px,4vw,52px)] leading-tight">
            <span className="text-gold">N° {issue.no}</span> · {say(issue.title, locale)}
          </h1>
          <p className="font-display text-lg text-muted italic">{say(issue.subtitle, locale)}</p>
        </div>
      </div>
      <ZineReader issue={issue} locale={locale} labels={labels} />
    </div>
  );
}
