"use client";
// G45 (switch «cardPhotos»): a card, a photograph. The client pairs a card with a photo of her own and, one at a time, a deck of memories grows. Only she sees it.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { CardName } from "@/components/matrix/CardName";
import { GOLD_BTN, H2, lineOf, MiniCard, Opening, useCardName } from "@/components/mine/kit";
import { SignInFirst } from "@/components/mine/SignInFirst";
import { useFullDeck } from "@/components/tarot/useFullDeck";
import { ChoosePhoto, TakePhoto } from "@/components/ui/PhotoButtons";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useCardPhotos } from "@/lib/card-photos";
import { track } from "@/lib/track";
import { cardPath } from "./CardNotebook";

type Hook = ReturnType<typeof useCardPhotos>;
const nums = Array.from({ length: 78 }, (_, i) => i + 1), PILL = "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border px-5 text-[16.5px] leading-tight transition disabled:opacity-50";
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** The two faces of one memory: the photograph in front, the card behind it. */
function Turn({ n, src, big, turned, onTurn, label }: { n: number; src?: string; big?: boolean; turned: boolean; onTurn: () => void; label: string }) {
  return (
    <button type="button" onClick={onTurn} aria-label={label} aria-pressed={turned} className="group block w-full [perspective:1400px]">
      <span className="relative block aspect-[2/3] w-full transition-transform duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)] [transform-style:preserve-3d] motion-reduce:duration-0" style={{ transform: turned ? "rotateY(180deg)" : undefined }}>
        <span className="absolute inset-0 overflow-hidden rounded-[10px] bg-[#FBF7EF] p-[4.5%] shadow-[0_22px_46px_-24px_rgba(0,0,0,.65)] [backface-visibility:hidden]"><span className="relative block h-full w-full overflow-hidden rounded-[5px] bg-[#E4DACA]">{src ? <img src={src} alt="" loading="lazy" className={cn("h-full w-full object-cover", big && "hov-rise")} /> : <span className="absolute inset-0 animate-pulse bg-[#d9cdb9]" />}</span></span>
        <span className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]"><MiniCard c={{ n }} alt={false} sizes={big ? "420px" : "200px"} className="h-full" /></span>
      </span>
    </button>
  );
}

/** Choosing, changing or removing the photograph of a card. */
function Editor({ n, h, onDone, dark }: { n: number; h: Hook; onDone?: () => void; dark?: boolean }) {
  const t = useTranslations("CardPhotos"), had = h.mine.get(n), [f, setF] = useState<File | null>(null), [x, setX] = useState(had?.x ?? ""), [d, setD] = useState(had?.d ?? ""), [busy, setBusy] = useState(false), [bad, setBad] = useState(false), [sure, setSure] = useState(false), { arcanum, lang } = useCardName();
  const see = useMemo(() => (f ? URL.createObjectURL(f) : null), [f]), field = cn("mt-2 block w-full rounded-[14px] border bg-transparent px-4 py-3 text-[17px] outline-none focus:border-[#C9A46A]", dark ? "border-white/25" : "border-[#2A1A20]/25"), pill = cn(PILL, dark ? "border-white/30 hover:border-white/70" : "border-[#2A1A20]/30 hover:border-[#2A1A20]/70");
  useEffect(() => () => { if (see) URL.revokeObjectURL(see); }, [see]);
  const pick = (l: File[]) => { if (l[0]) { setF(l[0]); setBad(false); if (!d) setD(today()); } }, words = arcanum(n).keywords[lang].slice(0, 3).join(", ");
  const save = async () => { setBusy(true); setBad(false); const ok = f ? await h.add(n, f, x, d) : await h.write(n, x, d); setBusy(false); if (!ok) return setBad(true); setF(null); track("memory.photo"); onDone?.(); };
  return (
    <div>
      {!had && !f && words && <p className="text-[17px] leading-relaxed">{t("hint", { w: words })}</p>}
      {see && <img src={see} alt="" className="mt-5 max-h-72 rounded-[14px] object-contain" />}
      <div className="mt-5 flex flex-wrap gap-2.5"><TakePhoto onFiles={pick} disabled={busy} cls={pill} /><ChoosePhoto onFiles={pick} disabled={busy} cls={pill} /></div>
      {(f || had) && <>
        <label className="mt-6 block"><span className="text-[16px]">{t("line")}</span><textarea rows={3} maxLength={240} value={x} onChange={(e) => setX(e.target.value)} placeholder={t("linePh")} className={cn(field, "resize-y leading-relaxed")} /></label>
        <label className="mt-4 block"><span className="text-[16px]">{t("day")}</span><input type="date" max={today()} value={d} onChange={(e) => setD(e.target.value)} className={cn(field, "max-w-56", dark && "[color-scheme:dark]")} /></label>
        <div className="mt-6 flex flex-wrap items-center gap-3"><button type="button" disabled={busy || (!f && !!had && x === (had.x ?? "") && d === (had.d ?? ""))} onClick={() => void save()} className={cn(GOLD_BTN, "disabled:opacity-50")}>{t(busy ? "saving" : "save")}</button>
          {had && <button type="button" disabled={busy} onClick={() => { if (!sure) return setSure(true); void h.remove(n).then(onDone); }} className="min-h-12 px-3 text-[16px] underline underline-offset-[6px]">{t(sure ? "sure" : "remove")}</button>}</div>
      </>}
      {bad && <p role="alert" className="mt-4 text-[16px] text-[#C2492F]">{t("bad")}</p>}
    </div>
  );
}

/** One card opened over the page. */
function Sheet({ n, h, onClose, app }: { n: number; h: Hook; onClose: () => void; app?: boolean }) {
  const t = useTranslations("CardPhotos"), fmt = useFormatter(), { arcanum, lang } = useCardName(), had = h.mine.get(n), [turned, setTurned] = useState(false), [edit, setEdit] = useState(!had), name = arcanum(n).full[lang];
  useEffect(() => { const r = document.documentElement, old = r.style.overflow; r.style.overflow = "hidden"; const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; document.addEventListener("keydown", k); return () => { r.style.overflow = old; document.removeEventListener("keydown", k); }; }, [onClose]);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={name} className="fixed inset-0 z-[120] overflow-y-auto bg-[#140b12]/92 text-[#F3E9DD] backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mx-auto grid min-h-full w-full max-w-[1040px] content-center gap-x-14 gap-y-8 px-6 pt-20 pb-24 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center">
        <button type="button" onClick={onClose} aria-label={t("close")} className="fixed top-4 right-4 z-10 grid h-12 w-12 place-items-center rounded-full bg-black/45"><Icon name="close" className="h-5 w-5" /></button>
        <div className="mx-auto w-full max-w-[250px] md:max-w-[360px]">{had ? <Turn key={had.p} n={n} src={h.src(n)} big turned={turned} onTurn={() => setTurned(!turned)} label={t("turn")} /> : <MiniCard c={{ n }} alt={false} sizes="360px" />}{had && <p className="mt-4 text-center text-[15px] text-white/65">{t("turn")}</p>}</div>
        <div className="min-w-0"><h2 className="font-display text-[clamp(2rem,5vw,3.2rem)] leading-[1.02] text-balance"><CardName t={name} /></h2>
          {had && !edit ? <>{had.d && <p className="mt-3 text-[16.5px] text-[#E3C98F]">{fmt.dateTime(new Date(`${had.d}T12:00:00`), { day: "numeric", month: "long", year: "numeric" })}</p>}{had.x && <p className="mt-5 font-display text-[clamp(1.35rem,3vw,1.75rem)] leading-snug whitespace-pre-line">{had.x}</p>}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2"><button type="button" onClick={() => setEdit(true)} className={cn(PILL, "border-white/30 hover:border-white/70")}>{t("edit")}</button><Link href={app ? "/hovapp/library" : cardPath(n)} className="inline-flex min-h-12 items-center text-[16.5px] underline underline-offset-[6px]">{t("page")}</Link></div></>
            : <div className="mt-5"><Editor n={n} h={h} dark onDone={() => { setEdit(false); if (!h.mine.get(n)) onClose(); }} /></div>}</div>
      </div>
    </div>, document.body);
}

export function CardPhotos({ app }: { app?: boolean }) {
  const t = useTranslations("CardPhotos"), here = app ? "/hovapp/memories" : "/tarot/memories";
  return (
    <div className="space-y-16 md:space-y-24">
      <SignIn here={here} app={app} />
      <section className={cn("grid gap-x-14 gap-y-4 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", lineOf(app))}><h2 className={H2}>{t("whyT")}</h2><div className="space-y-4 text-[17.5px] leading-relaxed"><p>{t("why1")}</p><p>{t("why2")}</p></div></section>
    </div>
  );
}

function SignIn({ here, app }: { here: string; app?: boolean }) {
  const t = useTranslations("CardPhotos"), h = useCardPhotos(), lang = useCardName().lang, { load } = useFullDeck(lang), { arcanum } = useCardName(), [open, setOpen] = useState<number | null>(null), [turned, setTurned] = useState<number | null>(null), done = nums.filter((n) => h.mine.has(n));
  useEffect(() => { void load(); }, [load]);
  // The page of a card opens this one at that card.
  useEffect(() => { const k = Number(/^#c(\d+)$/.exec(window.location.hash)?.[1]); if (h.signed && k >= 1 && k <= 78) setOpen(k); }, [h.signed]);
  const any = (from: number[]) => { const l = from.length > 1 ? from.filter((x) => x !== open) : from, n = l[Math.floor(Math.random() * l.length)]; if (n) setOpen(n); }, free = nums.filter((n) => !h.mine.has(n)), lab = (n: number) => arcanum(n).name[lang];
  return <>
    <Opening pic="photos" title={t("title")} lead={t("lead")} glow="#3d2436">
      {h.signed && <><p className="mt-8 text-[17px]">{t("count", { n: done.length })}</p><div className="mt-6 flex flex-wrap gap-3">{done.length > 0 && <button type="button" onClick={() => { any(done); track("memory.draw"); }} className={GOLD_BTN}>{t("draw")}</button>}{free.length > 0 && <button type="button" onClick={() => { any(free); track("memory.ask"); }} className={done.length ? cn(PILL, "border-white/35 hover:border-white/75") : GOLD_BTN}>{t("ask")}</button>}</div></>}
    </Opening>
    <SignInFirst here={here} app={app}>
      {done.length > 0 && <section><h2 className={H2}>{t("deck")}</h2><ul className="mt-9 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5 lg:gap-x-7">{done.map((n) => <li key={n}><Turn n={n} src={h.src(n)} turned={turned === n} onTurn={() => setTurned(turned === n ? null : n)} label={`${lab(n)}: ${t("turn")}`} /><button type="button" onClick={() => setOpen(n)} className="mt-3 block w-full text-left"><span className="block font-display text-[1.2rem] leading-tight">{lab(n)}</span>{h.mine.get(n)?.x && <span className="mt-1 line-clamp-2 text-[15px] leading-snug opacity-75">{h.mine.get(n)!.x}</span>}</button></li>)}</ul></section>}
      <section><h2 className={H2}>{t("free")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("freeX")}</p><ul className="mt-8 grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-7 lg:grid-cols-11">{free.map((n) => <li key={n}><button type="button" onClick={() => setOpen(n)} aria-label={lab(n)} className="group block w-full"><MiniCard c={{ n }} alt={false} sizes="110px" className="opacity-80 transition duration-300 group-hover:-translate-y-1 group-hover:opacity-100" /></button></li>)}</ul></section>
    </SignInFirst>
    {open && h.ready && <Sheet key={open} n={open} h={h} onClose={() => setOpen(null)} app={app} />}
  </>;
}

/** On the page of a card. */
export function MyCardPhoto({ n }: { n: number }) {
  const t = useTranslations("CardPhotos"), on = useFeature("cardPhotos"), h = useCardPhotos(), had = h.mine.get(n), [turned, setTurned] = useState(false);
  if (!on) return null;
  return (
    <section className={cn("grid items-center gap-7 rounded-[24px] bg-[#23141f] p-6 text-[#F3E9DD] sm:p-9", had && "sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-10")}>
      {had && <div className="mx-auto w-40 sm:w-full"><Turn n={n} src={h.src(n)} turned={turned} onTurn={() => setTurned(!turned)} label={t("turn")} /></div>}
      <div className="min-w-0"><h2 className="font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-tight">{t(had ? "yours" : "title")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-white/80">{had?.x || t("onCard")}</p><Link href={`/tarot/memories#c${n}`} className={cn(PILL, "mt-5 border-white/30 hover:border-white/70")}>{t(had ? "openIt" : "addIt")}<Icon name="arrow" className="h-4 w-4" /></Link></div>
    </section>
  );
}
