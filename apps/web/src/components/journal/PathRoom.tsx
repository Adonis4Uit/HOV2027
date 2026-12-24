"use client";
// Idea 45 of N48 (switch «readingPaths»): five stories in a row. What she has read stays with her (account) or in this browser.
import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { SiteLink, useSiteLink } from "@/components/hovapp/SiteLink";
import { GOLD_BTN, lineOf } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import type { PathStep, PathView } from "@/lib/reading-paths";

export const STORY = "story";
export function useRead() { const { items } = useItems<Record<string, never>>(STORY); return { ready: !!items, read: (slug: string) => !!items?.some((x) => x.ref === slug) }; }

function Cover({ s, n, done, here, app }: { s: PathStep; n: number; done: boolean; here: boolean; app?: boolean }) {
  const t = useTranslations("ReadingPaths");
  return (
    <span className="block">
      <span className="relative block">
        <span className={cn("relative block aspect-[4/5] overflow-hidden rounded-[14px] bg-[#0C0B0D]", here && "ring-2 ring-[#C9A46A] ring-offset-4", here && (app ? "ring-offset-[#0b0a0c]" : "ring-offset-[var(--hov-bg,#fff)] dark:ring-offset-[#0E0D10]"))}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.img && <img src={s.img} alt="" loading="lazy" className={cn("h-full w-full object-cover transition-transform duration-[1400ms] group-hover:scale-[1.05]", done && "opacity-60")} />}
        </span>
        <span aria-hidden className={cn("absolute -bottom-5 left-1/2 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full border-2 border-[#C9A46A] font-display text-[20px]", done ? "bg-[#C9A46A] text-[#1A0A14]" : "bg-[#17121a] text-[#F3E9DD]")}>{done ? <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg> : n}</span>
      </span>
      <span className="mt-8 block font-display text-[21px] leading-[1.15] text-balance group-hover:italic">{s.title}</span>
      <span className="mt-2 block text-[15px] opacity-70">{here ? t("here") : done ? t("read") : t("minutes", { n: s.minutes })}</span>
    </span>
  );
}

export function PathRoom({ paths, app, now }: { paths: PathView[]; app?: boolean; /** On the page of a story: which one it is. */ now?: string }) {
  const t = useTranslations("ReadingPaths"), { ready, read } = useRead(), ok = useSiteLink(), line = lineOf(app);
  // On a phone the row opens on the story she is reading.
  const toNow = useCallback((el: HTMLDivElement | null) => { const li = el?.querySelector<HTMLElement>("[aria-current=step]")?.closest("li"); if (el && li && el.scrollWidth > el.clientWidth) el.scrollLeft = li.offsetLeft - (el.clientWidth - li.offsetWidth) / 2; }, []);
  return (
    <div>
      {paths.map((p) => {
        const done = p.steps.filter((s) => read(s.slug)).length, at = p.steps.find((s) => !read(s.slug) && s.slug !== now) ?? p.steps[0]!, all = done === p.steps.length;
        return (
          <section key={p.id} id={p.id} className={cn("scroll-mt-28 border-t py-12 md:py-20", line)}>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
              <div className="min-w-0 max-w-2xl"><h2 className="font-display text-[clamp(2.2rem,6.4vw,3.9rem)] leading-[0.98] text-balance">{p.title}</h2>{p.lead && <p className="mt-4 text-[17.5px] leading-relaxed opacity-85">{p.lead}</p>}</div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <span className="text-[16px] tabular-nums opacity-80" role="status">{ready && done ? t("done", { n: done, all: p.steps.length }) : t("stories", { n: p.steps.length, min: p.steps.reduce((m, s) => m + s.minutes, 0) })}</span>
                {ok(`/journal/${at.slug}`) && <SiteLink href={`/journal/${at.slug}`} className={GOLD_BTN}>{t(all ? "again" : done ? "go" : "start")}</SiteLink>}
              </div>
            </div>
            <div ref={toNow} className="hov-noscrollbar -mx-5 mt-10 overflow-x-auto px-5 pt-2 pb-3 sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0">
              <ol className="relative grid w-max grid-flow-col gap-6 lg:w-auto lg:grid-flow-row lg:gap-8" style={{ gridTemplateColumns: `repeat(${p.steps.length}, minmax(0, 1fr))` }}>
                {p.steps.map((s, i) => (
                  <li key={s.slug} className="relative w-[210px] sm:w-[230px] lg:w-auto">
                    {i < p.steps.length - 1 && <span aria-hidden className={cn("pointer-events-none absolute top-0 left-1/2 z-0 block w-[calc(100%+1.5rem)] lg:w-[calc(100%+2rem)]")}><span className="block aspect-[4/5] w-[calc(100%-1.5rem)] lg:w-[calc(100%-2rem)]" /><span className={cn("absolute bottom-[-1px] left-0 h-0 w-full border-t-2", read(s.slug) ? "border-[#C9A46A]" : "border-dashed border-[#C9A46A]/45")} /></span>}
                    <SiteLink keep href={`/journal/${s.slug}`} aria-current={s.slug === now ? "step" : undefined} className="group relative z-10 block"><Cover s={s} n={i + 1} done={read(s.slug)} here={s.slug === now} app={app} /></SiteLink>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        );
      })}
      {!paths.length && <p className="py-16 text-[17px] opacity-80">{t("none")}</p>}
    </div>
  );
}
