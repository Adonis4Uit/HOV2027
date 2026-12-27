"use client";
// G11 (switch «pieceTags»): tags to print and tie to the garments. Choose the pieces, the size and the look; the preview is the sheet that comes out of the printer.
import { useLocale } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PrintPiece } from "@/lib/admin-print";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { TAG_DEFAULT, TAG_SIZES, tagDoc, type TagOpt } from "@/lib/piece-tags";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  pieces: l("Rzeczy", "Pieces", "Capi"), find: l("Szukaj po nazwie lub rozmiarze", "Search by name or size", "Cerca per nome o taglia"), all: l("Zaznacz widoczne", "Select those shown", "Seleziona quelli in vista"), clear: l("Odznacz wszystkie", "Clear the selection", "Togli la selezione"), none: l("Nic nie pasuje.", "Nothing matches.", "Nessun risultato."), pick: l("Zaznacz rzeczy, a tutaj zobaczysz arkusz.", "Select some pieces and the sheet appears here.", "Seleziona qualche capo e qui vedrai il foglio."),
  look: l("Wygląd", "Look", "Aspetto"), size: l("Wielkość", "Size", "Misura"), s: l("Mała 45 × 75 mm", "Small 45 × 75 mm", "Piccola 45 × 75 mm"), m: l("Średnia 55 × 90 mm", "Medium 55 × 90 mm", "Media 55 × 90 mm"), l: l("Duża 70 × 120 mm", "Large 70 × 120 mm", "Grande 70 × 120 mm"), colour: l("Kolor", "Colour", "Colore"), light: l("Biały", "White", "Bianco"), dark: l("Ciemna śliwka", "Dark plum", "Prugna scuro"), rose: l("Pudrowy róż", "Powder pink", "Rosa cipria"), lang: l("Język", "Language", "Lingua"),
  price: l("Cena", "Price", "Prezzo"), eur: l("Także w euro", "Also in euro", "Anche in euro"), sign: l("Znak Wenus", "Sign of Venus", "Segno di Venere"), fabric: l("Tkanina", "Fabric", "Tessuto"), story: l("Zdanie o rzeczy", "A line about the piece", "Una frase sul capo"), two: l("Dwie strony", "Two sides", "Fronte e retro"), print: l("Drukuj", "Print", "Stampa"), how: l("Gruby papier 250–300 g. W drukarce: skala 100%, druk dwustronny, obrót wzdłuż długiej krawędzi. Wytnij po kreskach i przebij kółko.", "Thick paper, 250–300 g. In the printer: scale 100%, both sides, flip on the long edge. Cut along the dashes and punch the circle.", "Carta spessa, 250–300 g. Nella stampante: scala 100%, fronte e retro, rilegatura sul lato lungo. Ritaglia lungo i trattini e fora il cerchio."), n: l("Zaznaczone", "Selected", "Selezionati"), sheet: l("Podgląd arkusza", "Preview of the sheet", "Anteprima del foglio"),
};
const KEY = "hov.admin.tags";

export function TagStudio({ pieces, signNames }: { pieces: (PrintPiece & { status: string })[]; signNames: Record<"pl" | "en" | "it", Record<string, string>> }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], [o, setO] = useState<TagOpt>({ ...TAG_DEFAULT, lang: L }), [q, setQ] = useState(""), [sel, setSel] = useState<string[]>([]), [origin, setOrigin] = useState(""), frame = useRef<HTMLIFrameElement>(null), wrap = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useEffect(() => { setOrigin(location.origin); try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as TagOpt | null; if (v && v.size in TAG_SIZES) setO({ ...TAG_DEFAULT, ...v }); const p = new URLSearchParams(location.search).get("p"); if (p) setSel([p]); } catch { /* the default */ } }, []);
  useEffect(() => { const e = wrap.current; if (!e) return; const r = new ResizeObserver(() => setW(e.clientWidth)); r.observe(e); return () => r.disconnect(); }, []);
  const up = (x: Partial<TagOpt>) => { const n = { ...o, ...x }; setO(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* only this time */ } };
  const find = q.trim() ? finder(q) : null, shown = pieces.filter((p) => !find || find(`${p.title} ${p.size ?? ""} ${p.maker ?? ""} ${p.slug}`)), list = useMemo(() => sel.map((s) => pieces.find((p) => p.slug === s)).filter((p): p is (typeof pieces)[number] => !!p), [sel, pieces]);
  const doc = useMemo(() => (origin && list.length ? tagDoc(list, o, origin, signNames[o.lang], true) : ""), [list, o, origin, signNames]), S = TAG_SIZES[o.size], sheets = Math.ceil(list.length / (S.cols * S.rows)) * (o.two ? 2 : 1), scale = w ? Math.min(1, w / 794) : 1;
  const print = () => { const x = window.open("", "_blank"); if (!x) return frame.current?.contentWindow?.print(); x.document.write(tagDoc(list, o, origin, signNames[o.lang])); x.document.close(); setTimeout(() => { x.focus(); x.print(); }, 350); };
  const pill = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-[15px] transition", on ? "border-transparent bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border-black/15 hover:border-black/40 dark:border-white/20 dark:hover:border-white/50");
  const row = <K extends "size" | "look" | "lang">(k: K, name: string, vals: { v: TagOpt[K]; n: string }[]) => <div role="group" aria-label={name}><p className="mb-2 text-[15px] font-medium">{name}</p><div className="flex flex-wrap gap-2">{vals.map(({ v, n }) => <button key={v} type="button" aria-pressed={o[k] === v} onClick={() => up({ [k]: v } as Partial<TagOpt>)} className={pill(o[k] === v)}>{n}</button>)}</div></div>;
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="space-y-6">
        <Card title={`${t("pieces")} · ${t("n")}: ${sel.length}`}><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("find")} aria-label={t("find")} className={inputClass} /><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => setSel([...new Set([...sel, ...shown.map((p) => p.slug)])])} className={btnGhost}>{t("all")}</button>{sel.length > 0 && <button type="button" onClick={() => setSel([])} className={btnGhost}>{t("clear")}</button>}</div>
          <ul className="mt-3 max-h-96 overflow-y-auto">{shown.map((p) => <li key={p.slug} className="border-t border-black/10 dark:border-white/10"><label className="flex min-h-14 cursor-pointer items-center gap-3.5 py-2"><input type="checkbox" checked={sel.includes(p.slug)} onChange={() => setSel(sel.includes(p.slug) ? sel.filter((x) => x !== p.slug) : [...sel, p.slug])} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{p.images?.[0] && <img src={p.images[0]} alt="" loading="lazy" className="h-12 w-9 shrink-0 rounded object-cover" />}<span className="min-w-0 text-[16px] leading-snug">{p.title}{p.size && <span className="text-black/55 dark:text-white/55"> · {p.size}</span>}</span></label></li>)}{!shown.length && <li className="py-4 text-[15px]">{t("none")}</li>}</ul></Card>
        <Card title={t("look")}><div className="space-y-5">{row("size", t("size"), (["s", "m", "l"] as const).map((v) => ({ v, n: t(v) })))}{row("look", t("colour"), (["light", "dark", "rose"] as const).map((v) => ({ v, n: t(v) })))}{row("lang", t("lang"), [{ v: "pl", n: "Polski" }, { v: "en", n: "English" }, { v: "it", n: "Italiano" }])}
          <div className="grid gap-x-6 sm:grid-cols-2">{(["price", "eur", "sign", "fabric", "story", "two"] as const).map((k) => <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={o[k]} onChange={(e) => up({ [k]: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" />{t(k)}</label>)}</div></div></Card>
      </div>
      <div className="xl:sticky xl:top-[calc(var(--admin-top,0px)+1.5rem)]"><Card title={t("sheet")}>
        <div className="flex flex-wrap items-center gap-3"><button type="button" disabled={!list.length} onClick={print} className={btnPrimary}>{t("print")}</button><p className="min-w-0 flex-1 basis-72 text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t("how")}</p></div>
        <div ref={wrap} className="mt-5 overflow-hidden rounded-xl bg-white" style={{ height: doc ? Math.min(sheets, 2) * 1145 * scale : undefined }}>{doc ? <iframe ref={frame} title={t("sheet")} srcDoc={doc} sandbox="allow-same-origin allow-modals" className="origin-top-left border-0" style={{ width: 794, height: sheets * 1145, transform: `scale(${scale})` }} /> : <p className="px-5 py-16 text-center text-[16px] text-black/65">{t("pick")}</p>}</div>
      </Card></div>
    </div>
  );
}
