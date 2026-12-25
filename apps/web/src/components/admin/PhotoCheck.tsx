"use client";
/**
 * The photo check (idea B45, switch «photoCheck»): under the photos of a piece, and for the whole shop in Admin › Pieces › Photo check.
 * Every photo is read on this device from the light copy of the site: nothing is sent anywhere and the original is never touched.
 */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { uploadImage } from "@/lib/files/upload";
import { lightImg, lightUrl } from "@/lib/light-img";
import { CHECK_SIDE, type Facts, type Fault, faultsOf, liftOf, measure } from "@/lib/photo-check";
import { useToast } from "./Toaster";
import { btnGhost, Card } from "./ui";

const T = {
  pl: {
    title: "Kontrola zdjęć", wait: "Sprawdzam zdjęcia: {n} z {all}", fine: "Zdjęcia sprawdzone: wszystko w porządku.", fine1: "Zdjęcie sprawdzone: wszystko w porządku.", photo: "Zdjęcie {n}", cover: "Okładka", ok: "Zostaw tak", lift: "Rozjaśnij", lifting: "Rozjaśniam…", undo: "Wróć do oryginału", drop: "Usuń to zdjęcie", lifted: "Rozjaśnione zdjęcie jest już na liście. Zapisz rzecz, żeby zobaczyła je strona.", noRead: "Tego zdjęcia nie da się odczytać z innej strony.",
    fault: { dark: "ciemne", bright: "prześwietlone", blur: "nieostre", small: "małe ({w} × {h})", double: "to samo co wcześniejsze" },
    what: { dark: "Rozjaśnij je tutaj albo zrób przy oknie, światłem z boku.", bright: "Zrób je jeszcze raz trochę dalej od okna: w jasnych miejscach nie widać tkaniny.", blur: "Zrób je jeszcze raz: oprzyj telefon o coś i dotknij rzeczy na ekranie, zanim zrobisz zdjęcie.", small: "Wgraj oryginał z telefonu, nie zdjęcie przesłane komunikatorem.", double: "Jedno wystarczy: lepiej pokazać metkę, podszewkę albo szczegół." },
    none: "Wszystkie zdjęcia są w porządku.", count: "Do poprawy: {n}", seen: "Sprawdzone zdjęcia: {n}", edit: "Otwórz rzecz", again: "Sprawdź jeszcze raz", same: "to samo zdjęcie ma „{t}”", empty: "Bez zdjęcia", emptyHint: "Rzecz bez zdjęcia mało kto otworzy: dodaj chociaż jedno.",
  },
  en: {
    title: "Photo check", wait: "Checking the photos: {n} of {all}", fine: "Photos checked: all is well.", fine1: "Photo checked: all is well.", photo: "Photo {n}", cover: "Cover", ok: "Leave it so", lift: "Make it lighter", lifting: "Making it lighter…", undo: "Back to the original", drop: "Remove this photo", lifted: "The lighter photo is already in the list. Save the piece to put it on the site.", noRead: "This photo cannot be read from another website.",
    fault: { dark: "dark", bright: "washed out", blur: "not sharp", small: "small ({w} × {h})", double: "the same as an earlier one" },
    what: { dark: "Make it lighter here, or take it near a window with the light from the side.", bright: "Take it again a little farther from the window: in the light parts the fabric is lost.", blur: "Take it again: rest the phone on something and touch the garment on the screen before you shoot.", small: "Upload the original from the phone, not a photo that came through a chat.", double: "One is enough: better to show the label, the lining or a detail." },
    none: "All the photos are fine.", count: "To improve: {n}", seen: "Photos checked: {n}", edit: "Open the piece", again: "Check again", same: "“{t}” has the same photo", empty: "No photo", emptyHint: "Few people open a piece without a photo: add at least one.",
  },
  it: {
    title: "Controllo foto", wait: "Controllo le foto: {n} di {all}", fine: "Foto controllate: vanno tutte bene.", fine1: "Foto controllata: va bene.", photo: "Foto {n}", cover: "Copertina", ok: "Lascia così", lift: "Schiarisci", lifting: "Schiarisco…", undo: "Rimetti l'originale", drop: "Togli questa foto", lifted: "La foto schiarita è già nell'elenco. Salva il capo per metterla sul sito.", noRead: "Questa foto sta su un altro sito e non si può leggere.",
    fault: { dark: "scura", bright: "bruciata dalla luce", blur: "sfocata", small: "piccola ({w} × {h})", double: "uguale a una di prima" },
    what: { dark: "Schiariscila qui, oppure rifalla vicino a una finestra con la luce di lato.", bright: "Rifalla un po' più lontano dalla finestra: nelle parti chiare il tessuto non si vede più.", blur: "Rifalla: appoggia il telefono a qualcosa e tocca il capo sullo schermo prima di scattare.", small: "Carica l'originale dal telefono, non una foto passata da una chat.", double: "Ne basta una: meglio far vedere l'etichetta, la fodera o un dettaglio." },
    none: "Tutte le foto vanno bene.", count: "Da sistemare: {n}", seen: "Foto controllate: {n}", edit: "Apri il capo", again: "Ricontrolla", same: "«{t}» ha la stessa foto", empty: "Senza foto", emptyHint: "Un capo senza foto lo apre poca gente: aggiungine almeno una.",
  },
};
type Txt = (typeof T)["it"];
const photoText = (l: string): Txt => T[l as "it"] ?? T.en;

const OK_KEY = "hov.photoOk", KEEP = 400;
const okList = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(OK_KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; } };
const addOk = (src: string) => { try { localStorage.setItem(OK_KEY, JSON.stringify([src, ...okList().filter((x) => x !== src)].slice(0, KEEP))); } catch { /* full or private: it will be told again */ } };

const load = (src: string) => new Promise<HTMLImageElement>((yes, no) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => yes(im); im.onerror = () => no(new Error("load")); im.src = src; });
const WIDE = 1080;
const known = new Map<string, Promise<Facts | null>>();
/** The facts of a photo, read once. The site's copy is never larger than the file: a copy narrower than asked is as wide as the original. */
const factsOf = (src: string): Promise<Facts | null> => {
  let p = known.get(src);
  if (!p) {
    p = (async () => {
      try {
        const im = await load(lightUrl(src, WIDE)), k = Math.min(1, CHECK_SIDE / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(16, Math.round(im.naturalWidth * k)), h = Math.max(16, Math.round(im.naturalHeight * k));
        const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        const c = cv.getContext("2d", { willReadFrequently: true })!;
        c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.imageSmoothingQuality = "high"; c.drawImage(im, 0, 0, w, h);
        return measure(c.getImageData(0, 0, w, h).data, w, h, { w: im.naturalWidth, h: im.naturalHeight });
      } catch { return null; }
    })();
    known.set(src, p);
  }
  return p;
};

/** A lighter copy of the photo, saved as a NEW file: the whites keep their detail, the original stays in the library. */
async function lighten(src: string, f: Facts): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  try {
    const im = await load(src.startsWith("/") || !/^https?:/.test(src) ? src : lightUrl(src, 1920, 90)), k = Math.min(1, 2600 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement("canvas");
    cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
    const c = cv.getContext("2d", { willReadFrequently: true })!; c.drawImage(im, 0, 0, cv.width, cv.height);
    const gain = liftOf(f), lut = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) { const x = (i / 255) ** 0.92 * gain; lut[i] = 255 * (x < 0.8 ? x : 0.8 + 0.2 * (1 - Math.exp(-(x - 0.8) / 0.2))); }
    const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) { p[i] = lut[p[i]!]!; p[i + 1] = lut[p[i + 1]!]!; p[i + 2] = lut[p[i + 2]!]!; }
    c.putImageData(d, 0, 0);
    const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/webp", 0.9));
    if (!blob) return { ok: false, error: "webp" };
    const ext = blob.type === "image/webp" ? "webp" : "png", name = `light-${crypto.randomUUID()}.${ext}`;
    return await uploadImage(`products/${name}`, new File([blob], name, { type: blob.type }));
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
}

const faultText = (t: Txt, k: Fault, f: Facts) => t.fault[k].replace("{w}", String(f.w)).replace("{h}", String(f.h));
const say = (t: Txt, list: Fault[], f: Facts) => list.map((k) => faultText(t, k, f)).join(", ");
const thumb = "relative block aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-lg bg-black/8 dark:bg-white/10";

/** In the editor of a piece, right under its photos. */
export function PhotoVerdict({ images, onChange }: { images: string[]; onChange: (v: string[]) => void }) {
  const on = useFeature("photoCheck"), t = photoText(useLocale()), toast = useToast();
  const [facts, setFacts] = useState<Record<string, Facts | null>>({}), [ok, setOk] = useState<string[]>([]), [busy, setBusy] = useState(""), [was, setWas] = useState<Record<string, string>>({});
  const now = useRef(images);
  useEffect(() => { now.current = images; }, [images]);
  useEffect(() => { setOk(okList()); }, []);
  const key = images.join("\n");
  useEffect(() => {
    if (!on) return;
    let live = true;
    void (async () => { for (const src of key.split("\n").filter(Boolean)) { const f = await factsOf(src); if (!live) return; setFacts((o) => (src in o ? o : { ...o, [src]: f })); } })();
    return () => { live = false; };
  }, [key, on]);
  if (!on || !images.length) return null;
  const done = images.filter((s) => s in facts).length;
  const rows = images.map((src, i) => { const f = facts[src]; return { src, i, f, list: f && !ok.includes(src) ? faultsOf(f, images.slice(0, i).map((s) => facts[s]?.sign).filter((s): s is string => !!s)) : [] }; }).filter((r) => r.list.length || was[r.src]);
  const lift = async (src: string, f: Facts) => {
    setBusy(src);
    const r = await lighten(src, f);
    setBusy("");
    if (!r.ok) return toast(r.error, "error");
    setWas((o) => ({ ...o, [r.url]: src }));
    onChange(now.current.map((x) => (x === src ? r.url : x)));
    toast(t.lifted);
  };
  return (
    <section aria-label={t.title} className="mt-5 border-t border-black/8 pt-4 dark:border-white/10">
      <h3 className="text-sm font-medium">{t.title}</h3>
      {done < images.length ? <p role="status" className="mt-1.5 text-sm text-black/60 dark:text-white/60">{t.wait.replace("{n}", String(done)).replace("{all}", String(images.length))}</p> : !rows.length ? <p className="mt-1.5 text-sm text-black/60 dark:text-white/60">{images.length === 1 ? t.fine1 : t.fine}</p> : null}
      {rows.length > 0 && (
        <ul className="mt-3 divide-y divide-black/8 dark:divide-white/10">
          {rows.map(({ src, i, f, list }) => (
            <li key={src} className="flex gap-4 py-3.5">
              <span className={thumb}>{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(src, 64)} alt="" className="absolute inset-0 h-full w-full object-cover" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] leading-snug"><span className="font-medium">{i === 0 ? t.cover : t.photo.replace("{n}", String(i + 1))}</span>{f && list.length > 0 && <>: {say(t, list, f)}</>}</p>
                {list.length > 0 && <p className="mt-1 text-sm leading-relaxed text-black/65 dark:text-white/65">{list.map((k) => t.what[k]).join(" ")}</p>}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  {f && list.includes("dark") && <button type="button" disabled={!!busy} onClick={() => void lift(src, f)} className={btnGhost}>{busy === src ? t.lifting : t.lift}</button>}
                  {was[src] && <button type="button" onClick={() => onChange(images.map((x) => (x === src ? was[src]! : x)))} className={btnGhost}>{t.undo}</button>}
                  {list.includes("double") && <button type="button" onClick={() => onChange(images.filter((_, k) => k !== i))} className={btnGhost}>{t.drop}</button>}
                  {list.length > 0 && <button type="button" onClick={() => { addOk(src); setOk((o) => [src, ...o]); }} className="inline-flex h-10 items-center text-sm underline decoration-[#B08D57] underline-offset-4">{t.ok}</button>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export type CheckPiece = { id: string; title: string; images: string[] };

/** Admin › Pieces › Photo check: the whole shop, three photos at a time. */
export function PhotoReport({ pieces }: { pieces: CheckPiece[] }) {
  const t = photoText(useLocale()), [facts, setFacts] = useState<Record<string, Facts | null>>({}), [ok, setOk] = useState<string[]>([]), [turn, setTurn] = useState(0);
  const all = useMemo(() => [...new Set(pieces.flatMap((p) => p.images))], [pieces]);
  useEffect(() => { setOk(okList()); }, []);
  useEffect(() => {
    let live = true, at = 0;
    setFacts({});
    const work = async () => { while (live && at < all.length) { const src = all[at++]!, f = await factsOf(src); if (live) setFacts((o) => ({ ...o, [src]: f })); } };
    void Promise.all([work(), work(), work()]);
    return () => { live = false; };
  }, [all, turn]);
  const again = useCallback(() => { known.clear(); setTurn((n) => n + 1); }, []);
  const done = Object.keys(facts).length;
  /** Which other piece shows the same photo (the first one that has it). */
  const twin = useMemo(() => {
    const list = pieces.flatMap((p) => p.images.map((src) => ({ p, src, sign: facts[src]?.sign ?? "" }))).filter((x) => x.sign), out: Record<string, string> = {};
    for (const a of list) { const b = list.find((x) => x.p.id !== a.p.id && x.sign === a.sign); if (b) out[`${a.p.id} ${a.src}`] = b.p.title; }
    return out;
  }, [pieces, facts]);
  const rows = pieces.map((p) => ({ p, bad: p.images.flatMap((src, i) => { const f = facts[src]; if (!f || ok.includes(src)) return []; const list = faultsOf(f, p.images.slice(0, i).map((s) => facts[s]?.sign).filter((s): s is string => !!s)), other = twin[`${p.id} ${src}`]; return list.length || other ? [{ src, i, f, list, other }] : []; }) })).filter((r) => r.bad.length || !r.p.images.length);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-[15px]">{done < all.length ? t.wait.replace("{n}", String(done)).replace("{all}", String(all.length)) : t.seen.replace("{n}", String(all.length))}</p>
        <button type="button" disabled={done < all.length} onClick={again} className={btnGhost}>{t.again}</button>
      </div>
      {done < all.length && <div className="mb-6 h-1 overflow-hidden rounded-full bg-black/8 dark:bg-white/10"><div className="h-full origin-left rounded-full bg-[#B08D57] transition-transform" style={{ transform: `scaleX(${done / Math.max(1, all.length)})` }} /></div>}
      {(rows.length > 0 || done === all.length) && (
        <Card title={rows.length ? t.count.replace("{n}", String(rows.length)) : t.title}>
          {!rows.length ? <p className="text-[15px]">{t.none}</p> : (
            <ul className="-my-3 divide-y divide-black/8 dark:divide-white/10">
              {rows.map(({ p, bad }) => (
                <li key={p.id} className="py-6 md:grid md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-x-8">
                  <div><h3 className="font-display text-2xl leading-tight">{p.title}</h3><Link href={`/admin/products/${p.id}`} className={cn(btnGhost, "mt-3")}>{t.edit}</Link></div>
                  <ul className="mt-5 space-y-4 md:mt-0">
                    {!p.images.length && <li className="text-[15px] leading-relaxed"><span className="font-medium">{t.empty}.</span> {t.emptyHint}</li>}
                    {bad.map(({ src, i, f, list, other }) => (
                      <li key={src} className="flex gap-4">
                        <span className={thumb}>{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(src, 64)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /></span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] leading-snug"><span className="font-medium">{i === 0 ? t.cover : t.photo.replace("{n}", String(i + 1))}</span>: {[say(t, list, f), other ? t.same.replace("{t}", other) : ""].filter(Boolean).join(", ")}</p>
                          {list.length > 0 && <p className="mt-1 text-sm leading-relaxed text-black/65 dark:text-white/65">{list.map((k) => t.what[k]).join(" ")}</p>}
                          <button type="button" onClick={() => { addOk(src); setOk((o) => [src, ...o]); }} className="mt-1 inline-flex min-h-10 items-center text-sm underline decoration-[#B08D57] underline-offset-4">{t.ok}</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </>
  );
}
