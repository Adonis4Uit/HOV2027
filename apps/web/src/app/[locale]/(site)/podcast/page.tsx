import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, setRequestLocale } from "next-intl/server";
import { pick3 } from "@/lib/podcast";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const p = (await getSettings()).podcast;
  return { title: `${pick3(p.title, locale)} · House of Venus`, description: pick3(p.lead, locale) };
}

/** The Voice of Venus: the published audio episodes, newest first (Admin › Podcast & voice; hidden while off). */
export default async function PodcastPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const p = (await getSettings()).podcast;
  if (!p.on) notFound();
  const fmt = await getFormatter();
  const eps = p.episodes.filter((e) => e.published);
  return (
    <div className="pb-20">
      <section className="relative overflow-hidden bg-[#0F0C16] text-[#F3ECE0]">
        <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(50% 60% at 80% 30%, rgba(198,161,91,.22), transparent 70%), radial-gradient(40% 50% at 10% 90%, rgba(155,107,255,.18), transparent 70%)" }} />
        <div className="relative mx-auto max-w-[1100px] px-4 py-16 sm:px-6 md:py-24">
          <p className="flex items-center gap-3 text-[11px] tracking-[0.32em] text-[#C6A15B] uppercase"><span aria-hidden className="flex h-3 items-end gap-0.5">{[6, 10, 4, 12, 8].map((h, i) => <span key={i} className="w-0.5 animate-pulse bg-[#C6A15B]" style={{ height: h, animationDelay: `${i * 120}ms` }} />)}</span> House of Venus</p>
          <h1 className="mt-4 font-display text-[clamp(2.6rem,7vw,5rem)] leading-[0.92]">{pick3(p.title, locale)}</h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/75">{pick3(p.lead, locale)}</p>
        </div>
      </section>
      <ol className="mx-auto mt-10 max-w-[1100px] space-y-4 px-4 sm:px-6">
        {eps.map((e, i) => (
          <li key={e.id} className="grid gap-4 rounded-[24px] border border-hairline p-5 sm:grid-cols-[120px_1fr] md:p-6">
            <span className="relative flex aspect-square w-24 items-center justify-center overflow-hidden rounded-2xl bg-[#0F0C16] font-display text-3xl text-[#C6A15B] sm:w-full">
              {e.cover ? <img src={e.cover} alt="" className="absolute inset-0 h-full w-full object-cover" /> : `${String(eps.length - i).padStart(2, "0")}`}
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase">{fmt.dateTime(new Date(`${e.date}T12:00:00`), { dateStyle: "long" })}</p>
              <h2 className="mt-1 font-display text-2xl leading-tight">{pick3(e.title, locale)}</h2>
              {pick3(e.text, locale) && <p className="mt-2 text-sm leading-relaxed text-muted">{pick3(e.text, locale)}</p>}
              <audio controls preload="none" src={e.audio} className="mt-4 w-full" />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
