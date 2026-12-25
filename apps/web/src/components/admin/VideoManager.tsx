"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Admin › Images and video › Video. Like the Images page: the site's video set on top (Custom · Modern · Classic ·
 * Modern classic · Mix), then two tabs — Home (the loop of the home page) and Pages (one page at a time, each with
 * its own set, its loop, its strength). Light to load: only the open tab is shown and previews play only while the
 * pointer or a tap is on them (posters otherwise). Every choice saves at once.
 */
import { SourceBadge } from "@/components/admin/SourceBadge";
import { useEffect, useState, useTransition } from "react";
import { HERO_VIDEOS, VIDEO_PICKS, setOfVideo, videoForPlace, type HeroVideoKey, type VideoPick } from "@/lib/hero-videos";
import { PAGE_VIDEO_CHOICES, PAGE_VIDEO_OPACITY, PAGE_VIDEO_PAGES, type PageVideoChoice, type PageVideoPage, type PageVideos } from "@/lib/page-videos";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { btnGhost, Card } from "./ui";

type Loc = "pl" | "en" | "it";
const T = {
  set: { pl: "Zestaw wideo strony", en: "Video set of the site", it: "Set video del sito" },
  setLead: {
    pl: "Jak przy obrazach: styl wideo całej strony. «Własny» = wybory zrobione pojedynczo. Każda podstrona może mieć własny zestaw (zakładka Strony).",
    en: "As for pictures: the style of the videos of the whole site. «Custom» = the choices made one by one. Each page can have its own set (Pages tab).",
    it: "Come per le immagini: lo stile dei video di tutto il sito. «Su misura» = le scelte fatte una per una. Ogni pagina può avere il suo set (scheda Pagine).",
  },
  picks: {
    custom: { pl: "Własny", en: "Custom", it: "Su misura" }, d1: { pl: "Nowoczesny", en: "Modern", it: "Moderno" }, d2: { pl: "Klasyczny", en: "Classic", it: "Classico" },
    d3: { pl: "Nowoczesna klasyka", en: "Modern classic", it: "Classico moderno" }, mix: { pl: "Mix", en: "Mix", it: "Mix" },
  } as Record<VideoPick, Record<Loc, string>>,
  home: { pl: "Strona główna", en: "Home", it: "Home" },
  pages: { pl: "Podstrony", en: "Pages", it: "Pagine" },
  homeLead: { pl: "Pętla wideo na górze strony głównej. Przy zestawie innym niż «Własny» gra pętla z zestawu.", en: "The loop at the top of the home page. With a set other than «Custom», a loop of the set plays.", it: "Il video in cima alla home. Con un set diverso da «Su misura» si vede un video del set." },
  pageSet: { pl: "Zestaw tej strony", en: "Set of this page", it: "Set di questa pagina" },
  asSite: { pl: "Jak cała strona", en: "Like the whole site", it: "Come tutto il sito" },
  loop: { pl: "Pętla wybrana ręcznie", en: "Loop chosen by hand", it: "Video scelto a mano" },
  asNow: { pl: "Tylko zdjęcie (domyślnie)", en: "Photo only (default)", it: "Solo foto (predefinito)" },
  playing: { pl: "Teraz gra", en: "Playing now", it: "Ora si vede" },
  photo: { pl: "zdjęcie, bez wideo", en: "photo, no video", it: "foto, senza video" },
  strength: { pl: "Siła wideo", en: "Video strength", it: "Intensità del video" },
  reset: { pl: "Ta strona jak domyślnie", en: "This page back to default", it: "Questa pagina come predefinito" },
  resetAll: { pl: "Wszystkie podstrony jak domyślnie", en: "All pages back to default", it: "Tutte le pagine come predefinito" },
  open: { pl: "Otwórz stronę", en: "Open page", it: "Apri la pagina" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
  hover: { pl: "Najedź lub dotknij, aby odtworzyć", en: "Hover or tap to play", it: "Passa sopra o tocca per vederlo" },
  only: { pl: "Pokaż tylko pętle zestawu", en: "Show only the loops of the set", it: "Mostra solo i video del set" },
};

/** The two first loops have no poster of their own: they animate the home hero photo. */
const HERO_POSTER = "/media/hero/hero-trench-eclipse.jpg";
/**
 * A loop preview: the poster, and the video while the mouse is over it, after a tap (stays on: touch screens fire
 * «leave» when scrolling) or when it is the chosen one. The poster stays under the video, so it is never black.
 */
function Preview({ k, active }: { k: HeroVideoKey; active?: boolean }) {
  const v = HERO_VIDEOS.find((x) => x.key === k);
  const [play, setPlay] = useState(false);
  const [ready, setReady] = useState(false);
  if (!v?.src) return null;
  const poster = v.poster ?? HERO_POSTER;
  return (
    <span
      className="relative block h-full w-full"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setPlay(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") { setPlay(false); setReady(false); } }}
      onPointerUp={(e) => { if (e.pointerType !== "mouse") setPlay(true); }}
    >
      <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: v.focus }} /><SourceBadge src={poster} className="top-1.5 left-1.5" />
      {(play || active) && (
        <video
          src={v.src}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onPlaying={() => setReady(true)}
          className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-500", ready ? "opacity-100" : "opacity-0")}
          style={{ objectPosition: v.focus }}
        />
      )}
    </span>
  );
}

export function VideoManager({ locale, heroVideo: hero0, videoSet: set0, pageVideos: pv0 }: { locale: string; heroVideo: string; videoSet: VideoPick; pageVideos: PageVideos }) {
  const L = (["pl", "en", "it"].includes(locale) ? locale : "en") as Loc;
  const [vset, setVset] = useState<VideoPick>(set0);
  const [hero, setHero] = useState(hero0);
  const [all, setAll] = useState<PageVideos>(pv0);
  const [tab, setTab] = useState<"home" | "pages">("home");
  const [page, setPage] = useState<PageVideoPage>("venus");
  const [onlySet, setOnlySet] = useState(true);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  // The open tab and page live in the address (#home, #pages/venus) so a reload keeps them.
  useEffect(() => {
    const h = location.hash.slice(1).split("/");
    if (h[0] === "pages") { setTab("pages"); const p = PAGE_VIDEO_PAGES.find((x) => x.key === h[1]); if (p) setPage(p.key); }
  }, []);
  useEffect(() => { history.replaceState(null, "", `#${tab === "home" ? "home" : `pages/${page}`}`); }, [tab, page]);

  const save = (key: string, value: unknown) => start(async () => {
    const r = await setSetting(key, value);
    setMsg(r.ok ? T.saved[L] : `Error (${(r as { error?: string }).error})`);
    setTimeout(() => setMsg(""), 2200);
  });
  const persist = (next: PageVideos) => { setAll(next); save("page_videos", next); };
  const cur = all[page];
  const pageSet: VideoPick | undefined = cur?.s;
  const effSet: VideoPick = pageSet ?? vset;
  const setPage_ = (patch: { v?: PageVideoChoice; o?: number; s?: VideoPick | null }) => {
    const base = cur ?? { v: "default" as PageVideoChoice, o: PAGE_VIDEO_OPACITY };
    const n = { ...base, ...(patch.v !== undefined ? { v: patch.v } : {}), ...(patch.o !== undefined ? { o: patch.o } : {}) } as { v: PageVideoChoice; o: number; s?: VideoPick };
    if (patch.s === null) delete n.s; else if (patch.s) n.s = patch.s;
    const next = { ...all };
    if (n.v === "default" && (!n.s || n.s === "custom")) delete next[page]; else next[page] = n;
    persist(next);
  };
  // What the visitor sees now on this page.
  const playing = (() => {
    if (!cur) return null;
    if (cur.v === "default" && (!effSet || effSet === "custom")) return null;
    const chosen = cur.v === "default" ? (HERO_VIDEOS.find((v) => v.src)?.key ?? "none") : cur.v;
    if (chosen === "random") return "random" as HeroVideoKey;
    return videoForPlace(effSet, chosen, page);
  })();
  const meta = PAGE_VIDEO_PAGES.find((p) => p.key === page)!;
  const count = Object.keys(all).length;
  const pill = (on: boolean) => cn("min-w-0 truncate rounded-xl px-3 py-2 text-sm transition", on ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "hover:bg-black/5 dark:hover:bg-white/10");
  const label = (k: HeroVideoKey) => HERO_VIDEOS.find((x) => x.key === k)?.label[L] ?? k;
  const homeShown = videoForPlace(vset, hero as HeroVideoKey, "home");
  const choices = PAGE_VIDEO_CHOICES.filter((k) => k === "default" || k === "random" || !onlySet || effSet === "custom" || effSet === "mix" || setOfVideo(HERO_VIDEOS.find((x) => x.key === k)!) === effSet);

  return (
    <div className="space-y-5">
      <Card title={T.set[L]}>
        <p className="text-sm text-black/60 dark:text-white/60">{T.setLead[L]}</p>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl border border-black/10 p-1 sm:grid-cols-5 dark:border-white/15">
          {VIDEO_PICKS.map((k) => <button key={k} type="button" disabled={pending} onClick={() => { setVset(k); save("video_set", k); }} className={pill(vset === k)}>{T.picks[k][L]}</button>)}
        </div>
      </Card>

      <div className="grid max-w-sm grid-cols-2 gap-1 rounded-2xl border border-black/10 p-1 dark:border-white/15">
        {(["home", "pages"] as const).map((k) => <button key={k} type="button" onClick={() => setTab(k)} className={pill(tab === k)}>{T[k][L]}{k === "pages" && count ? ` · ${count}` : ""}</button>)}
      </div>
      {msg && <p role="status" className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}

      {tab === "home" && (
        <Card title={T.home[L]}>
          <p className="text-sm text-black/60 dark:text-white/60">{T.homeLead[L]} {vset !== "custom" && <b>{T.playing[L]}: {label(homeShown)}</b>}</p>
          <p className="mt-1 text-xs text-black/45 dark:text-white/45">{T.hover[L]}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {HERO_VIDEOS.map((v) => (
              <button key={v.key} type="button" disabled={pending} onClick={() => { setHero(v.key); save("hero_video", v.key); }} className={cn("overflow-hidden rounded-xl border-2 text-left transition", hero === v.key ? "border-[#B08D57] shadow-[0_10px_30px_-12px_rgba(176,141,87,.7)]" : "border-transparent hover:border-black/10 dark:hover:border-white/15")}>
                <span className="relative block aspect-[4/5] bg-[#0C0B0D]">
                  {v.src ? <Preview k={v.key} active={hero === v.key} /> : v.key === "random" ? (
                    <span className="grid h-full grid-cols-2 gap-0.5">{HERO_VIDEOS.filter((x) => x.poster).slice(0, 4).map((x) => <img key={x.key} src={x.poster!} alt="" loading="lazy" className="h-full w-full object-cover" />)}</span>
                  ) : <img src="/media/hero/hero-trench-eclipse.jpg" alt="" loading="lazy" className="h-full w-full object-cover" />}
                  {v.src && <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">{T.picks[setOfVideo(v)][L]}</span>}
                  {hero === v.key && <span className="absolute top-2 right-2 rounded-full bg-[#B08D57] px-2 py-0.5 text-[10px] text-black">✓</span>}
                  {vset !== "custom" && homeShown === v.key && hero !== v.key && <span className="absolute right-2 bottom-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] text-white">{T.playing[L]}</span>}
                </span>
                <span className="block p-2.5 text-xs leading-snug">{v.label[L]}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {tab === "pages" && (
        <>
          <div className="hov-tabs hov-noscrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {PAGE_VIDEO_PAGES.map((p) => (
              <button key={p.key} type="button" onClick={() => setPage(p.key)} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition", page === p.key ? "border-[#B08D57] bg-[#B08D57]/15 text-[#7A5A22] dark:text-[#E3C98F]" : "border-black/10 hover:border-black/25 dark:border-white/15")}>
                {p.label[L]}
                {all[p.key] && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#B08D57]" />}
              </button>
            ))}
          </div>
          <Card title={meta.label[L]}>
            <p className="text-sm">
              <b>{T.playing[L]}:</b> {playing ? label(playing) : T.photo[L]}
            </p>
            <p className="mt-4 text-[11px] tracking-[0.14em] text-black/55 uppercase dark:text-white/55">{T.pageSet[L]}</p>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-2xl border border-black/10 p-1 sm:grid-cols-6 dark:border-white/15">
              <button type="button" disabled={pending} onClick={() => setPage_({ s: null })} className={pill(!pageSet)}>{T.asSite[L]}</button>
              {VIDEO_PICKS.map((k) => <button key={k} type="button" disabled={pending} onClick={() => setPage_({ s: k })} className={pill(pageSet === k)}>{T.picks[k][L]}</button>)}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] tracking-[0.14em] text-black/55 uppercase dark:text-white/55">{T.loop[L]}</p>
              {effSet !== "custom" && effSet !== "mix" && <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={onlySet} onChange={(e) => setOnlySet(e.target.checked)} className="accent-[#B08D57]" />{T.only[L]}</label>}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {choices.map((k) => {
                const on = (cur?.v ?? "default") === k;
                return (
                  <button key={k} type="button" disabled={pending} onClick={() => setPage_({ v: k })} className={cn("overflow-hidden rounded-xl border-2 text-left transition", on ? "border-[#B08D57] shadow-[0_10px_30px_-12px_rgba(176,141,87,.7)]" : "border-transparent hover:border-black/10 dark:hover:border-white/15")}>
                    <span className="relative block aspect-video bg-[#0C0B0D]">
                      {k === "default" ? <span className="grid h-full place-items-center px-3 text-center text-[11px] tracking-[0.16em] text-[#EDE6DA]/75 uppercase">{T.asNow[L]}</span>
                        : k === "random" ? <span className="grid h-full grid-cols-2 gap-0.5">{HERO_VIDEOS.filter((x) => x.poster).slice(0, 4).map((x) => <img key={x.key} src={x.poster!} alt="" loading="lazy" className="h-full w-full object-cover" />)}</span>
                        : <Preview k={k} active={on} />}
                      {k !== "default" && k !== "random" && <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">{T.picks[setOfVideo(HERO_VIDEOS.find((x) => x.key === k)!)][L]}</span>}
                      {on && <span className="absolute top-2 right-2 rounded-full bg-[#B08D57] px-2 py-0.5 text-[10px] text-black">✓</span>}
                      {!on && playing === k && <span className="absolute right-2 bottom-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] text-white">{T.playing[L]}</span>}
                    </span>
                    <span className="block p-2.5 text-xs leading-snug">{k === "default" ? T.asNow[L] : label(k)}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {cur && (
                <label className="flex min-w-[240px] flex-1 items-center gap-3 text-sm">
                  <span className="shrink-0">{T.strength[L]}</span>
                  <input type="range" min={15} max={100} step={5} defaultValue={cur.o} key={page} onPointerUp={(e) => setPage_({ o: Number((e.target as HTMLInputElement).value) })} onKeyUp={(e) => setPage_({ o: Number((e.target as HTMLInputElement).value) })} className="w-full accent-[#B08D57]" />
                  <span className="w-10 text-right tabular-nums">{cur.o}%</span>
                </label>
              )}
              <a href={`/${locale}${meta.path}`} target="_blank" rel="noreferrer" className={btnGhost}>{T.open[L]} ↗</a>
              {cur && <button type="button" disabled={pending} onClick={() => { const n = { ...all }; delete n[page]; persist(n); }} className={btnGhost}>{T.reset[L]}</button>}
              {count > 0 && <button type="button" disabled={pending} onClick={() => persist({})} className={btnGhost}>{T.resetAll[L]} ({count})</button>}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
