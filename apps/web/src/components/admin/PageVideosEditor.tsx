"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, useTransition } from "react";
import { HERO_VIDEOS } from "@/lib/hero-videos";
import { PAGE_VIDEO_CHOICES, PAGE_VIDEO_OPACITY, PAGE_VIDEO_PAGES, type PageVideoChoice, type PageVideoPage, type PageVideos } from "@/lib/page-videos";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { btnGhost, Card } from "./ui";

type Loc = "pl" | "en" | "it";
const T = {
  title: { pl: "Wideo w nagłówkach stron", en: "Video in the page headers", it: "Video nelle testate delle pagine" },
  lead: {
    pl: "Każda strona zaczyna tak jak dziś (tylko zdjęcie). Wybierz pętlę wideo dla strony, ustaw jej siłę i wróć do oryginału jednym kliknięciem.",
    en: "Every page starts as it is today (photo only). Pick a video loop for a page, set how strong it is, and go back to the original with one click.",
    it: "Ogni pagina parte com'è oggi (solo foto). Scegli un video per la pagina, regola quanto si vede e torna all'originale con un clic.",
  },
  asNow: { pl: "Jak teraz (domyślnie)", en: "As now (default)", it: "Come ora (predefinito)" },
  strength: { pl: "Siła wideo", en: "Video strength", it: "Intensità del video" },
  reset: { pl: "Przywróć domyślne", en: "Back to default", it: "Torna al predefinito" },
  resetAll: { pl: "Wszystkie strony jak teraz", en: "All pages as now", it: "Tutte le pagine come ora" },
  open: { pl: "Otwórz stronę", en: "Open page", it: "Apri la pagina" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
  video: { pl: "wideo", en: "video", it: "video" },
};

/** Admin › Site editor › Hero video: per-page header loops, default = the look of today. */
export function PageVideosEditor({ locale, initial }: { locale: string; initial: PageVideos }) {
  const L = (["pl", "en", "it"].includes(locale) ? locale : "en") as Loc;
  const [all, setAll] = useState<PageVideos>(initial);
  const [page, setPage] = useState<PageVideoPage>("venus");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const cur = all[page];

  const persist = (next: PageVideos) => {
    setAll(next);
    start(async () => {
      const r = await setSetting("page_videos", next);
      setMsg(r.ok ? T.saved[L] : `Error (${(r as { error?: string }).error})`);
      setTimeout(() => setMsg(""), 2200);
    });
  };
  const choose = (v: PageVideoChoice) => {
    const next = { ...all };
    if (v === "default") delete next[page];
    else next[page] = { v, o: cur?.o ?? PAGE_VIDEO_OPACITY };
    persist(next);
  };
  const strength = (o: number) => cur && persist({ ...all, [page]: { ...cur, o } });
  const meta = PAGE_VIDEO_PAGES.find((p) => p.key === page)!;
  const count = Object.keys(all).length;

  return (
    <Card title={T.title[L]}>
      <p className="max-w-3xl text-sm text-black/60 dark:text-white/60">{T.lead[L]}</p>
      <div className="hov-tabs hov-noscrollbar -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {PAGE_VIDEO_PAGES.map((p) => (
          <button key={p.key} type="button" onClick={() => setPage(p.key)} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition", page === p.key ? "border-[#B08D57] bg-[#B08D57]/15 text-[#7A5A22] dark:text-[#E3C98F]" : "border-black/10 text-black/65 hover:border-black/30 dark:border-white/15 dark:text-white/65")}>
            {p.label[L]}
            {all[p.key] && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#B08D57]" />}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {PAGE_VIDEO_CHOICES.map((k) => {
          const hv = HERO_VIDEOS.find((x) => x.key === k);
          const on = (cur?.v ?? "default") === k;
          return (
            <button key={k} type="button" disabled={pending} onClick={() => choose(k)} className={cn("overflow-hidden rounded-xl border-2 text-left transition", on ? "border-[#B08D57] shadow-[0_10px_30px_-12px_rgba(176,141,87,.7)]" : "border-transparent hover:border-black/20")}>
              <span className="relative block aspect-video bg-[#0C0B0D]">
                {k === "default" ? (
                  <span className="grid h-full place-items-center px-3 text-center text-[11px] tracking-[0.16em] text-[#EDE6DA]/75 uppercase">{T.asNow[L]}</span>
                ) : k === "random" ? (
                  <span className="grid h-full grid-cols-2 gap-0.5">{HERO_VIDEOS.filter((x) => x.poster).slice(0, 4).map((x) => <img key={x.key} src={x.poster!} alt="" className="h-full w-full object-cover" />)}</span>
                ) : hv?.src ? (
                  <video src={hv.src} poster={hv.poster ?? undefined} autoPlay muted loop playsInline preload="metadata" className="h-full w-full object-cover" style={{ objectPosition: hv.focus }} />
                ) : null}
                {on && <span className="absolute top-2 right-2 rounded-full bg-[#B08D57] px-2 py-0.5 text-[10px] text-black">✓</span>}
              </span>
              <span className="block p-2.5 text-xs leading-snug">{k === "default" ? T.asNow[L] : hv?.label[L]}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {cur && (
          <label className="flex min-w-[240px] flex-1 items-center gap-3 text-sm">
            <span className="shrink-0">{T.strength[L]}</span>
            <input type="range" min={15} max={100} step={5} defaultValue={cur.o} key={page} onPointerUp={(e) => strength(Number((e.target as HTMLInputElement).value))} onKeyUp={(e) => strength(Number((e.target as HTMLInputElement).value))} className="w-full accent-[#B08D57]" />
            <span className="w-10 text-right tabular-nums">{cur.o}%</span>
          </label>
        )}
        <a href={`/${locale}${meta.path}`} target="_blank" rel="noreferrer" className={btnGhost}>{T.open[L]} ↗</a>
        {cur && <button type="button" disabled={pending} onClick={() => choose("default")} className={btnGhost}>{T.reset[L]}</button>}
        {count > 0 && <button type="button" disabled={pending} onClick={() => persist({})} className={btnGhost}>{T.resetAll[L]} ({count} {T.video[L]})</button>}
        {msg && <span role="status" className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</span>}
      </div>
    </Card>
  );
}
