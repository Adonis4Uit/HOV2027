"use client";
/* eslint-disable @next/next/no-img-element */
// Correct on the page (F12): the administrator looks at the site as it is, touches a text or a picture and changes it there, in the three languages; the parts of the page can be switched off, and every thing leads to its place in the dashboard.
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { saveMedia, saveMessage } from "@/lib/actions/admin";
import { setPart } from "@/lib/actions/many";
import { cn } from "@/lib/cn";
import { uploadImage } from "@/lib/files/upload";
import { useFeature } from "@/components/ui/SiteUi";
import type { PartRow, SlotRow, TextFound } from "@/lib/page-edit";
import { lostMarks } from "@/lib/text-kind";
import { fillL3 } from "../L3Field";
import { MediaLibrary } from "../MediaLibrary";
import { l } from "../studio/kit";

import { PageGaps } from "./PageGaps";

type L = "pl" | "en" | "it";
const LS: L[] = ["pl", "en", "it"], NAME = { pl: l("Polski", "Polish", "Polacco"), en: l("Angielski", "English", "Inglese"), it: l("Włoski", "Italian", "Italiano") };
const T = {
  gaps: l("Czego brakuje", "What is missing", "Che cosa manca"), title: l("Popraw tę stronę", "Correct this page", "Correggi questa pagina"), tip: l("Dotknij zdania albo obrazu, który chcesz zmienić.", "Touch the sentence or the picture you want to change.", "Tocca la frase o l'immagine che vuoi cambiare."), walk: l("Przeglądaj", "Browse", "Naviga"), touch: l("Poprawiaj", "Correct", "Correggi"), parts: l("Części strony", "Parts of the page", "Pezzi della pagina"), go: l("W panelu", "In the dashboard", "Nel pannello"), end: l("Zakończ", "Finish", "Esci"), close: l("Zamknij", "Close", "Chiudi"), wait: l("Szukam…", "Looking…", "Cerco…"), bad: l("Nie udało się. Sprawdź, czy jesteś zalogowana jako administratorka.", "It did not work. Check that you are signed in as an administrator.", "Non è riuscito. Controlla di essere dentro come amministratrice."),
  words: l("Ten tekst", "This text", "Questo testo"), many: l("Znalazłam {n} podobne. Wybierz właściwy.", "I found {n} alike. Choose the right one.", "Ne ho trovati {n} simili. Scegli quello giusto."), none: l("Tego tekstu nie ma w tekstach strony. Może to nazwa rzeczy, artykuł albo tekst karty: znajdziesz go tutaj.", "This text is not among the texts of the site. It may be the name of a piece, an article or the text of a card: you find it here.", "Questo testo non è tra i testi del sito. Può essere il nome di un capo, un articolo o il testo di una carta: lo trovi qui."), find: l("Szukaj we wszystkich tekstach", "Search all the texts", "Cerca in tutti i testi"), save: l("Zapisz", "Save", "Salva"), saving: l("Zapisuję…", "Saving…", "Salvo…"), saved: l("Zapisane. Odświeżam stronę…", "Saved. Making the page fresh…", "Salvato. Aggiorno la pagina…"), orig: l("Wróć do oryginału", "Back to the original", "Torna all'originale"), tr: l("Przetłumacz na pozostałe języki", "Translate into the other languages", "Traduci nelle altre lingue"), lost: l("Brakuje {x}: strona wstawia tam imię albo liczbę.", "{x} is missing: the site puts a name or a number there.", "Manca {x}: lì il sito mette un nome o un numero."), full: l("Otwórz w panelu", "Open in the dashboard", "Apri nel pannello"),
  pic: l("Ten obraz", "This picture", "Questa immagine"), picNone: l("Ten obraz nie jest obrazem strony: należy do rzeczy, artykułu albo karty.", "This is not a picture of the site: it belongs to a piece, an article or a card.", "Questa non è un'immagine del sito: appartiene a un capo, a un articolo o a una carta."), lib: l("Z moich obrazów", "From my pictures", "Dalle mie immagini"), up: l("Wysyłam zdjęcie…", "Sending the photo…", "Carico la foto…"), use: l("Użyj tego obrazu", "Use this picture", "Usa questa immagine"), was: l("Teraz", "Now", "Adesso"), will: l("Po zapisaniu", "After saving", "Dopo il salvataggio"), offNote: l("Twoje obrazy są teraz wyłączone na całej stronie (tak wybrałaś w Obrazach). Zapisanie tego włączy je wszystkie.", "Your own pictures are now off on the whole site (you chose so in Images). Saving this one switches them all on.", "Le tue immagini ora sono spente in tutto il sito (l'hai scelto in Immagini). Salvando questa si riaccendono tutte."), everywhere: l("Ten obraz jest też w innych miejscach strony: zmieni się wszędzie.", "This picture may be in other places too: it changes everywhere.", "Questa immagine può essere anche in altri posti: cambia dappertutto."),
  whole: l("Cała strona", "The whole page", "Tutta la pagina"), here: l("Tylko tutaj", "Only here", "Solo qui"), all: l("Wszędzie", "Everywhere", "Ovunque"), on: l("włączone", "on", "acceso"), off: l("wyłączone", "off", "spento"), offHere: l("wyłączone tutaj", "off here", "spento qui"), more: l("Inne miejsca, w których jest: {n}.", "Other places where it is: {n}.", "Altri posti in cui c'è: {n}."), partsNone: l("Na tej stronie nie ma części z własnym przełącznikiem.", "No part of this page has a switch of its own.", "In questa pagina nessun pezzo ha un interruttore proprio."), pageOff: l("Wyłączenie całej strony usuwa ją z menu, wyszukiwarki i linków.", "Switching the whole page off takes it out of menus, search and links.", "Spegnere tutta la pagina la toglie da menu, ricerca e link."),
  K: { home: l("Bloki strony głównej", "Blocks of the home", "Blocchi della home"), piece: l("Ta rzecz: cena, zdjęcia, opis", "This piece: price, photos, description", "Questo capo: prezzo, foto, descrizione"), article: l("Ten artykuł", "This article", "Questo articolo"), oracle: l("Teksty kart, liczb i nieba", "Texts of cards, numbers and sky", "Testi di carte, numeri e cielo"), app: l("Ustawienia HOV APP", "Settings of the HOV APP", "Impostazioni della HOV APP"), texts: l("Wszystkie teksty tej strony", "All the texts of this page", "Tutti i testi di questa pagina"), media: l("Obrazy i filmy", "Images and videos", "Immagini e video"), menus: l("Menu", "Menus", "Menu"), seo: l("Tytuł i opis dla Google", "Title and description for Google", "Titolo e descrizione per Google"), look: l("Kolory i pisma", "Colours and letters", "Colori e caratteri") } as Record<string, ReturnType<typeof l>>,
};
type Sheet = { k: "text"; words: string; found: TextFound[] | null } | { k: "pic"; src: string; slot: SlotRow | null; custom: boolean } | { k: "parts" } | { k: "gaps" } | { k: "go" } | null;
type Page = { place: string; name: string; parts: PartRow[]; links: { k: string; href: string; x?: string }[] };
const api = async <X,>(q: Record<string, string>): Promise<X | null> => { try { const r = await fetch(`/api/admin/page-edit?${new URLSearchParams(q)}`, { cache: "no-store" }); return r.ok ? ((await r.json()) as X) : null; } catch { return null; } };
/** The address of the file behind a picture, also through the optimiser of Next. */
const fileOf = (src: string) => { try { const u = new URL(src, location.origin); return decodeURIComponent(u.pathname === "/_next/image" ? new URL(u.searchParams.get("url") ?? "", location.origin).pathname : u.pathname); } catch { return ""; } };
/** The element that holds the words: the nearest one with text of its own. */
function holder(el: Element | null): HTMLElement | null {
  for (let e = el; e && e !== document.body; e = e.parentElement) if (e instanceof HTMLElement && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim().length > 1)) { const inline = e.parentElement; return /^(B|STRONG|EM|I|A|SPAN|MARK)$/.test(e.tagName) && inline && [...inline.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim().length > 1) ? (inline as HTMLElement) : e; }
  return null;
}
const picOf = (el: Element | null, x: number, y: number): HTMLImageElement | null => { if (el instanceof HTMLImageElement) return el; return (document.elementsFromPoint(x, y).find((e) => e instanceof HTMLImageElement && e.clientWidth > 40) as HTMLImageElement | undefined) ?? null; };

export function LiveEditor({ onClose }: { onClose: () => void }) {
  const loc = useLocale(), L = (["pl", "en", "it"].includes(loc) ? loc : "en") as L, full = usePathname(), path = full.replace(/^\/(pl|en|it)(?=\/|$)/, "") || "/";
  const useGaps = useFeature("pageGaps");
  const [ok, setOk] = useState<boolean | null>(null), [pick, setPick] = useState(true), [sheet, setSheet] = useState<Sheet>(null), [page, setPage] = useState<Page | null>(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), slots = useRef<{ slots: SlotRow[]; custom: boolean } | null>(null), ring = useRef<HTMLDivElement>(null), ui = useRef<HTMLDivElement>(null);
  useEffect(() => { void api<{ ok: boolean }>({ op: "me" }).then((r) => { setOk(!!r); if (!r) window.setTimeout(onClose, 4000); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSheet(null); setPage(null); }, [path]);
  const loadPage = useCallback(async () => setPage((await api<Page>({ op: "page", p: path, l: L })) ?? { place: "", name: "", parts: [], links: [] }), [path, L]);
  // The page is reloaded for real: the texts of the browser come from a file kept for a year, whose address changes with every correction.
  const fresh = () => { setMsg(T.saved[L]); window.setTimeout(() => location.reload(), 700); };

  useEffect(() => {
    if (!ok || !pick) { if (ring.current) ring.current.style.display = "none"; return; }
    const mine = (e: Event) => !!ui.current?.contains(e.target as Node) || !!(e.target as Element | null)?.closest?.("[data-edit-ui]"), box = (el: Element | null) => { const r = ring.current; if (!r) return; if (!el) { r.style.display = "none"; return; } const b = el.getBoundingClientRect(); Object.assign(r.style, { display: "block", left: `${b.left - 4}px`, top: `${b.top - 4}px`, width: `${b.width + 8}px`, height: `${b.height + 8}px` }); };
    const target = (e: MouseEvent) => { const el = e.target as Element, h = holder(el); if (h) return { h, img: null as HTMLImageElement | null }; return { h: null, img: picOf(el, e.clientX, e.clientY) }; };
    const over = (e: MouseEvent) => { if (mine(e)) return box(null); const t = target(e); box(t.h ?? t.img); };
    const stop = (e: Event) => { if (!mine(e)) { e.preventDefault(); e.stopPropagation(); } };
    const click = (e: MouseEvent) => {
      if (mine(e)) return; e.preventDefault(); e.stopPropagation();
      const field = (e.target as Element).closest?.("input,textarea") as HTMLInputElement | null, t = target(e);
      const words = field?.placeholder || (t.h?.textContent ?? "").replace(/\s+/g, " ").trim();
      if (words && (field || t.h)) { box(field ?? t.h); setSheet({ k: "text", words, found: null }); void api<{ found: TextFound[] }>({ op: "text", t: words.slice(0, 1500), l: L, p: path }).then((r) => { if (!r) setMsg(T.bad[L]); setSheet({ k: "text", words, found: r?.found ?? [] }); }); return; }
      if (t.img) { const src = t.img.currentSrc || t.img.src, f = fileOf(src); void (async () => { slots.current ??= await api({ op: "slots" }); const s = slots.current; setSheet({ k: "pic", src, slot: s?.slots.find((x) => fileOf(x.url) === f) ?? s?.slots.find((x) => fileOf(x.original) === f) ?? null, custom: s?.custom ?? true }); })(); }
    };
    const scroll = () => box(null);
    const quit = new AbortController(), o = { capture: true, signal: quit.signal };
    document.addEventListener("mousemove", over, o); document.addEventListener("click", click, o); document.addEventListener("submit", stop, o);
    for (const n of ["mousedown", "pointerdown"]) document.addEventListener(n, (e) => { if (!mine(e) && (e.target as Element).closest?.("a,button")) e.stopPropagation(); }, o);
    window.addEventListener("scroll", scroll, { passive: true, signal: quit.signal });
    return () => quit.abort();
  }, [ok, pick, L, path]);

  const part = async (p: PartRow, place: string, on: boolean) => { setBusy(true); const r = await setPart({ set: p.set, key: p.key, place, on }); setBusy(false); if (r.ok) fresh(); else setMsg(T.bad[L]); };
  const bar = "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] whitespace-nowrap";
  if (typeof document === "undefined") return null;
  return createPortal(
    <>
      <div ref={ring} aria-hidden style={{ display: "none" }} className="pointer-events-none fixed z-[2147482000] rounded-md border-2 border-[#C6A15B] bg-[#C6A15B]/10" />
      <div ref={ui} data-print-hide className="fixed z-[2147483000] text-[#17151A]" style={{ inset: "auto 0 0 0" }}>
        {msg && <p role="status" className="mx-auto mb-2 w-fit max-w-[92vw] rounded-full bg-[#17151A] px-5 py-2.5 text-[15px] text-white shadow-xl">{msg}</p>}
        {sheet && <div className="mx-auto max-h-[72dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-t-3xl border border-black/10 bg-[#FBF8F2] p-5 shadow-[0_-30px_80px_-20px_rgba(0,0,0,0.45)] md:p-7">
          <div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl">{sheet.k === "text" ? T.words[L] : sheet.k === "pic" ? T.pic[L] : sheet.k === "parts" ? T.parts[L] : sheet.k === "gaps" ? T.gaps[L] : T.go[L]}</h2><button type="button" onClick={() => setSheet(null)} aria-label={T.close[L]} className="-mr-2 grid h-11 w-11 place-items-center rounded-full hover:bg-black/5"><Icon name="close" className="h-5 w-5" /></button></div>
          {sheet.k === "text" && (!sheet.found ? <p className="mt-3 text-[16px] opacity-60">{T.wait[L]}</p> : !sheet.found.length ? <div className="mt-3"><p className="text-[16px] leading-relaxed">«{sheet.words.slice(0, 160)}{sheet.words.length > 160 ? "…" : ""}»</p><p className="mt-3 text-[15px] leading-relaxed text-black/65">{T.none[L]}</p><a href={`/${L}/admin/content?tab=search&q=${encodeURIComponent(sheet.words.slice(0, 60))}`} className={cn(bar, "mt-4 bg-[#17151A] text-white")}>{T.find[L]}</a></div> : <Words key={sheet.words} L={L} found={sheet.found} onSaved={fresh} onBad={() => setMsg(T.bad[L])} />)}
          {sheet.k === "pic" && <Pic key={sheet.src} L={L} s={sheet} onSaved={fresh} onBad={() => setMsg(T.bad[L])} />}
          {(sheet.k === "parts" || sheet.k === "go") && !page && <p className="mt-3 text-[16px] opacity-60">{T.wait[L]}</p>}
          {sheet.k === "gaps" && <PageGaps L={L} path={path} />}
          {sheet.k === "parts" && page && (page.parts.length ? <ul className="mt-2 divide-y divide-black/[0.07]">{page.parts.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4"><div className="min-w-0 flex-1 basis-64"><p className="text-[16px] font-medium">{p.page ? `${T.whole[L]}: ${p.name}` : p.name} <span className={cn("ml-1 text-[14px] font-normal", p.on && !p.hereOff ? "text-emerald-700" : "text-red-700")}>{!p.on ? T.off[L] : p.hereOff ? T.offHere[L] : T.on[L]}</span></p><p className="mt-0.5 line-clamp-2 text-[14px] leading-snug text-black/60">{p.page ? T.pageOff[L] : p.what}{!p.page && p.more > 0 ? ` ${T.more[L].replace("{n}", String(p.more))}` : ""}</p></div><div className="flex flex-wrap gap-2">{p.place && p.on && <Sw on={!p.hereOff} disabled={busy} label={T.here[L]} onClick={() => part(p, p.place, p.hereOff)} />}<Sw on={p.on} disabled={busy} label={p.place ? T.all[L] : p.on ? T.on[L] : T.off[L]} onClick={() => part(p, "", !p.on)} /></div></li>)}</ul> : <p className="mt-3 text-[16px]">{T.partsNone[L]}</p>)}
          {sheet.k === "go" && page && <ul className="mt-2 divide-y divide-black/[0.07]">{page.links.map((x) => <li key={x.href}><a href={`/${L}${x.href}`} className="flex min-h-13 items-center gap-3 py-3 text-[16px] hover:text-[#8A6A33]"><span className="min-w-0 flex-1">{T.K[x.k]?.[L] ?? x.k}{x.x ? <span className="ml-2 font-mono text-[13px] text-black/45">{x.x}</span> : null}</span><Icon name="arrow" className="h-4 w-4" /></a></li>)}</ul>}
        </div>}
        <div className="border-t border-[#C6A15B]/50 bg-[#17151A] px-3 py-2.5 text-white" style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}>
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-2">
            {ok === false ? <p className="text-[15px]">{T.bad[L]}</p> : <>
              <p className="hidden min-w-0 flex-1 text-[15px] leading-snug text-white/75 md:block">{pick ? T.tip[L] : T.title[L]}</p>
              <div className="flex rounded-full bg-white/10 p-1" role="group">{([true, false] as const).map((v) => <button key={String(v)} type="button" aria-pressed={pick === v} onClick={() => setPick(v)} className={cn("min-h-10 rounded-full px-4 text-[15px]", pick === v ? "bg-[#C6A15B] text-[#17151A]" : "text-white/80")}>{v ? T.touch[L] : T.walk[L]}</button>)}</div>
              <button type="button" aria-pressed={sheet?.k === "parts"} onClick={() => { setSheet(sheet?.k === "parts" ? null : { k: "parts" }); if (!page) void loadPage(); }} className={cn(bar, "border border-white/25")}>{T.parts[L]}</button>
              {useGaps && <button type="button" aria-pressed={sheet?.k === "gaps"} onClick={() => setSheet(sheet?.k === "gaps" ? null : { k: "gaps" })} className={cn(bar, "border border-white/25")}>{T.gaps[L]}</button>}
              <button type="button" aria-pressed={sheet?.k === "go"} onClick={() => { setSheet(sheet?.k === "go" ? null : { k: "go" }); if (!page) void loadPage(); }} className={cn(bar, "border border-white/25")}>{T.go[L]}</button>
              <button type="button" onClick={onClose} className="ml-auto min-h-11 px-2 text-[15px] underline underline-offset-4 md:ml-0">{T.end[L]}</button></>}
          </div>
        </div>
      </div>
    </>, document.body);
}
function Sw({ on, label, onClick, disabled }: { on: boolean; label: string; onClick: () => void; disabled: boolean }) {
  return <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onClick} className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-black/15 px-3.5 text-[15px] disabled:opacity-50"><span aria-hidden className={cn("relative h-6 w-10 rounded-full transition", on ? "bg-[#7A5A2B]" : "bg-black/25")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-[left]", on ? "left-[18px]" : "left-0.5")} /></span>{label}</button>;
}
function Words({ L, found, onSaved, onBad }: { L: L; found: TextFound[]; onSaved: () => void; onBad: () => void }) {
  const [i, setI] = useState(found[0]!.sure || found.length === 1 ? 0 : -1), x = found[i], [v, setV] = useState<Record<L, string>>(x?.now ?? { pl: "", en: "", it: "" }), [busy, setBusy] = useState("");
  const choose = (k: number) => { setI(k); setV(found[k]!.now); }, others = LS.filter((k) => k !== L), order = [L, ...others], lost = x ? LS.map((k) => [k, v[k].trim() ? lostMarks(x.base[k], v[k]) : []] as const).filter(([, m]) => m.length) : [];
  const save = async () => { if (!x) return; setBusy("save"); const r = await saveMessage(x.key, Object.fromEntries(LS.map((k) => [k, v[k].trim() === x.base[k].trim() ? "" : v[k]]))); setBusy(""); if (r.ok) onSaved(); else onBad(); };
  const tr = async () => { setBusy("tr"); try { const n = await fillL3({ [L]: v[L] }, "a text of a page of the site; keep every {mark} and <tag> as it is"); setV({ ...v, ...n } as Record<L, string>); } catch { onBad(); } setBusy(""); };
  return (
    <div className="mt-3">
      {found.length > 1 && <div className="mb-4"><p className="mb-2 text-[15px] text-black/65">{T.many[L].replace("{n}", String(found.length))}</p><ul className="space-y-1.5">{found.map((f, k) => <li key={f.key}><button type="button" aria-pressed={i === k} onClick={() => choose(k)} className={cn("w-full rounded-xl border px-4 py-2.5 text-left", i === k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10")}><span className="line-clamp-2 text-[15px] leading-snug">{f.now[L]}</span><span className="mt-0.5 block text-[13px] text-black/55">{f.where}</span></button></li>)}</ul></div>}
      {x && <>
        {found.length === 1 && <p className="mb-3 text-[14px] text-black/60">{x.where}</p>}
        <div className="space-y-4">{order.map((k) => <label key={k} className="block"><span className="mb-1.5 flex items-center justify-between gap-3 text-[15px] font-medium">{NAME[k][L]}{v[k] !== x.base[k] && <button type="button" onClick={(e) => { e.preventDefault(); setV({ ...v, [k]: x.base[k] }); }} className="min-h-8 text-[14px] font-normal underline underline-offset-4">{T.orig[L]}</button>}</span><textarea lang={k} rows={v[k].length > 90 ? 3 : 1} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-[16px] leading-relaxed [field-sizing:content]" /></label>)}</div>
        {lost.map(([k, m]) => <p key={k} role="alert" className="mt-2 text-[15px] text-red-700">{NAME[k][L]}: {T.lost[L].replace("{x}", m.join(", "))}</p>)}
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2"><button type="button" disabled={!!busy || lost.length > 0} onClick={save} className="min-h-12 rounded-full bg-[#17151A] px-7 text-[16px] text-white disabled:opacity-40">{busy === "save" ? T.saving[L] : T.save[L]}</button><button type="button" disabled={!!busy} onClick={tr} className="min-h-11 text-[15px] underline underline-offset-4">{busy === "tr" ? "…" : T.tr[L]}</button><a href={`/${L}/admin/content?q=${encodeURIComponent(x.key)}`} className="min-h-11 content-center text-[15px] underline underline-offset-4">{T.full[L]}</a></div></>}
    </div>
  );
}
function Pic({ L, s, onSaved, onBad }: { L: L; s: { src: string; slot: SlotRow | null; custom: boolean }; onSaved: () => void; onBad: () => void }) {
  const [url, setUrl] = useState(""), [busy, setBusy] = useState(""), [lib, setLib] = useState(false), slot = s.slot;
  const send = async (f: File[]) => { if (!f[0] || !slot) return; setBusy("up"); const ext = f[0].name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg", r = await uploadImage(`site/${slot.key.replace(/[^a-z0-9.-]/gi, "-")}-${Date.now().toString(36)}.${ext}`, f[0]); setBusy(""); if (r.ok) setUrl(r.url); else onBad(); };
  const save = async (u: string | null) => { if (!slot) return; setBusy("save"); const r = await saveMedia(slot.key, u); setBusy(""); if (r.ok) onSaved(); else onBad(); };
  const img = "h-44 w-full rounded-xl border border-black/10 bg-black/5 object-contain";
  return (
    <div className="mt-3">
      <div className={cn("grid gap-4", url && "grid-cols-2")}><figure><img src={s.src} alt="" className={img} />{url && <figcaption className="mt-1 text-[14px] text-black/60">{T.was[L]}</figcaption>}</figure>{url && <figure><img src={url} alt="" className={img} /><figcaption className="mt-1 text-[14px] text-black/60">{T.will[L]}</figcaption></figure>}</div>
      {!slot ? <div className="mt-4"><p className="text-[16px] leading-relaxed">{T.picNone[L]}</p><a href={`/${L}/admin/media`} className="mt-3 inline-flex min-h-11 items-center text-[15px] underline underline-offset-4">{T.K.media![L]}</a></div> : <>
        <p className="mt-4 text-[15px] leading-relaxed text-black/65">{T.everywhere[L]} <span className="font-mono text-[13px]">{slot.key}</span></p>
        {!s.custom && <p className="mt-2 rounded-xl border border-[#C6A15B]/60 bg-[#C6A15B]/10 p-4 text-[15px] leading-relaxed">{T.offNote[L]}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3"><PhotoButtons onFiles={send} busy={busy === "up" ? T.up[L] : false} /><button type="button" onClick={() => setLib(true)} className="min-h-11 rounded-full border border-black/20 px-5 text-[15px]">{T.lib[L]}</button></div>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">{url && <button type="button" disabled={!!busy} onClick={() => save(url)} className="min-h-12 rounded-full bg-[#17151A] px-7 text-[16px] text-white disabled:opacity-40">{busy === "save" ? T.saving[L] : T.use[L]}</button>}{slot.own && <button type="button" disabled={!!busy} onClick={() => save(null)} className="min-h-11 text-[15px] underline underline-offset-4">{T.orig[L]}</button>}<a href={`/${L}/admin/media`} className="min-h-11 content-center text-[15px] underline underline-offset-4">{T.full[L]}</a></div>
        <MediaLibrary above open={lib} onClose={() => setLib(false)} onPick={(u) => { setLib(false); if (u[0]) setUrl(u[0]); }} /></>}
    </div>
  );
}
