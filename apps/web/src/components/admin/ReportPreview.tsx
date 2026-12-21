"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Admin › HOV reports › Orders › «Preview»: the report exactly as the client sees it (cover, facts, cards, pictures,
 * text) and the PDF; «Edit» opens the writing desk (ReportEditor) with the title, what shows on the cover and the
 * extra pictures. Saving (RPC gen_edit) changes what the client reads and downloads; the first edit keeps the AI text
 * so «Back to the AI text» can restore it.
 */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ReportChart, ReportClosing, ReportHero } from "@/components/reports/ReportHero";
import { ReportBody, reportPdf, splitTitle } from "@/components/reports/ReportView";
import { cn } from "@/lib/cn";
import { SIGNS } from "@hov/astro/zodiac";
import { gl, type GenOrder, type GenSettings } from "@/lib/gen";
import { reportVisuals, type ReportLayout } from "@/lib/report-visuals";
import { SITE_URL } from "@/lib/site-url";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ImageUploader } from "./ImageUploader";
import { ReportEditor } from "./ReportEditor";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, inputClass, labelClass } from "./ui";
import { NumInput } from "@/components/ui/NumInput";

type Lang = "pl" | "en" | "it";
const TX = {
  it: { pdfL: "Impaginazione PDF e stampa di questo report (vuoto = come in Aspetto)", bannerH: "Altezza banner", cardW: "Larghezza carte", titleSize: "Grandezza titolo", imageMaxH: "Altezza max immagini", inText: "Piccole immagini nel testo", prev: "Anteprima", edit: "Modifica", pdf: "Scarica il PDF", close: "Chiudi", save: "Salva le modifiche", saved: "Salvato: il cliente vede la nuova versione", title: "Titolo", show: "Cosa mostrare", banner: "Banner House of Venus (inizio e fine)", facts: "Dati della persona", cards: "Carte degli arcani", chart: "Grafico in mezzo al testo", pics: "Immagini in più (sotto la copertina)", caption: "Didascalia", restore: "Torna al testo dell’IA", sure: "Sicura? Le modifiche si perdono.", edited: "Modificato", noText: "Questo report non ha ancora un testo.", upload: "Carica", uploading: "Carico…", help: "JPG, PNG o WebP", err: "Errore" },
  en: { pdfL: "PDF and print layout of this report (empty = like in Look)", bannerH: "Banner height", cardW: "Card width", titleSize: "Title size", imageMaxH: "Max picture height", inText: "Small pictures in the text", prev: "Preview", edit: "Edit", pdf: "Download the PDF", close: "Close", save: "Save the changes", saved: "Saved: the client sees the new version", title: "Title", show: "What to show", banner: "House of Venus banner (start and end)", facts: "The person's facts", cards: "Arcana cards", chart: "Chart in the middle of the text", pics: "More pictures (under the cover)", caption: "Caption", restore: "Back to the AI text", sure: "Sure? The changes are lost.", edited: "Edited", noText: "This report has no text yet.", upload: "Upload", uploading: "Uploading…", help: "JPG, PNG or WebP", err: "Error" },
  pl: { pdfL: "Układ PDF i druku tego raportu (puste = jak w Wyglądzie)", bannerH: "Wysokość banera", cardW: "Szerokość kart", titleSize: "Rozmiar tytułu", imageMaxH: "Maks. wysokość obrazów", inText: "Małe obrazy w tekście", prev: "Podgląd", edit: "Edytuj", pdf: "Pobierz PDF", close: "Zamknij", save: "Zapisz zmiany", saved: "Zapisano: klient widzi nową wersję", title: "Tytuł", show: "Co pokazać", banner: "Baner House of Venus (początek i koniec)", facts: "Dane osoby", cards: "Karty arkanów", chart: "Wykres w środku tekstu", pics: "Więcej obrazów (pod okładką)", caption: "Podpis", restore: "Wróć do tekstu AI", sure: "Na pewno? Zmiany przepadną.", edited: "Edytowany", noText: "Ten raport nie ma jeszcze tekstu.", upload: "Prześlij", uploading: "Przesyłam…", help: "JPG, PNG lub WebP", err: "Błąd" },
} as const;

export function ReportPreview({ o, g, banner, onClose, onSaved }: { o: GenOrder; g: GenSettings; banner?: string | null; onClose: () => void; onSaved?: () => void }) {
  const lc = useLocale();
  const L = (["pl", "en", "it"].includes(lc) ? lc : "en") as Lang;
  const t = TX[L];
  const ts = useTranslations("Signs");
  const toast = useToast();
  const signs = Object.fromEntries(SIGNS.map((s) => [s, ts(s)]));
  const kicker = gl(g.products[o.product]?.title, o.lang) || o.product;
  const bannerUrl = banner ?? `${SITE_URL}/gen/report/banner-v2.png`;
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [title, setTitle] = useState(o.title ?? "");
  const [body, setBody] = useState(o.body ?? "");
  const [lay, setLay] = useState<ReportLayout>((o.layout ?? {}) as ReportLayout);
  const [busy, setBusy] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);

  const cur: GenOrder = { ...o, title, body, layout: lay };
  const v = reportVisuals(cur, o.lang, signs, kicker, g.look);
  const save = async () => {
    setBusy(true);
    const { error } = await supabaseBrowser().rpc("gen_edit", { p_id: o.id, p_title: title, p_body: body, p_layout: lay, p_restore: false });
    setBusy(false);
    toast(error ? `${t.err}: ${error.message}` : t.saved);
    if (!error) { setMode("view"); onSaved?.(); }
  };
  const restore = async () => {
    if (!confirm(t.sure)) return;
    const { error } = await supabaseBrowser().rpc("gen_edit", { p_id: o.id, p_title: null, p_body: null, p_layout: null, p_restore: true });
    toast(error ? `${t.err}: ${error.message}` : t.saved);
    if (!error) { onSaved?.(); onClose(); }
  };
  const sw = (k: "banner" | "facts" | "cards" | "chart", label: string) => (
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#B08D57]" checked={lay[k] !== false} onChange={(e) => setLay({ ...lay, [k]: e.target.checked })} />{label}</label>
  );

  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-[#F6F2EC] dark:bg-[#0f0d12]" role="dialog" aria-modal>
      <div className="flex flex-wrap items-center gap-2 border-b border-black/10 bg-white/80 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-black/40">
        <b className="mr-auto truncate">#{o.number} · {kicker}{o.edited_at ? <span className="ml-2 rounded-full bg-[#B08D57]/15 px-2 py-0.5 text-[11px] font-normal text-[#8A6A33] dark:text-[#e6c98c]">{t.edited}</span> : null}</b>
        {(["view", "edit"] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={cn("h-9 rounded-full px-4 text-sm", mode === m ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border border-black/10 dark:border-white/15")}>{m === "view" ? t.prev : t.edit}</button>)}
        <button type="button" className={btnGhost} disabled={!body} onClick={() => void reportPdf(cur, kicker, o.lang, v.banner ? bannerUrl : null, signs, g.look)}>{t.pdf}</button>
        <button type="button" className={btnGhost} onClick={onClose}>{t.close}</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {mode === "view" ? (
          <article className="mx-auto max-w-3xl space-y-6 px-4 py-8">
            <ReportHero banner={v.banner ? bannerUrl : null} kicker={kicker} facts={v.facts} cards={v.cards} />
            {(() => { const tt = splitTitle(title || kicker); return <h1><span className="block font-display text-[clamp(1.8rem,4.5vw,2.8rem)] leading-[1.05]">{tt.title}</span>{tt.name && <span className="mt-1.5 block font-display text-[clamp(1.15rem,2.6vw,1.6rem)] text-[#8A6A33] italic dark:text-[#e6c98c]">{tt.name}</span>}</h1>; })()}
            {v.images.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{v.images.map((im) => <figure key={im.url}><img src={im.url} alt={im.caption ?? ""} className="w-full rounded-xl object-cover" />{im.caption && <figcaption className="mt-1 text-center text-xs opacity-60">{im.caption}</figcaption>}</figure>)}</div>}
            {body ? <ReportBody text={body} middle={v.chart ? <ReportChart svg={v.chart.svg} caption={v.chart.caption} /> : undefined} /> : <p className="text-sm opacity-60">{t.noText}</p>}
            {v.banner && <ReportClosing banner={bannerUrl} />}
          </article>
        ) : (
          <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
            <label className="block"><span className={labelClass}>{t.title}</span><input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
            <div>
              <span className={labelClass}>{t.show}</span>
              <div className="flex flex-wrap gap-x-6 gap-y-2">{sw("banner", t.banner)}{sw("facts", t.facts)}{sw("cards", t.cards)}{sw("chart", t.chart)}
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#B08D57]" checked={lay.inText !== false} onChange={(e) => setLay({ ...lay, inText: e.target.checked })} />{t.inText}</label>
              </div>
            </div>
            <div>
              <span className={labelClass}>{t.pdfL}</span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {([["bannerH", 110, 220], ["cardW", 50, 120], ["titleSize", 18, 34], ["imageMaxH", 120, 420]] as const).map(([k, lo, hi]) => (
                  <label key={k} className="block text-xs">{t[k]}<NumInput type="number" min={lo} max={hi} placeholder={String(g.look?.pdf?.[k] ?? "")} value={lay.pdf?.[k] ?? ""} onChange={(e) => { const n = e.target.value === "" ? undefined : Number(e.target.value); const pdf = { ...(lay.pdf ?? {}) }; if (n == null) delete pdf[k]; else pdf[k] = n; setLay({ ...lay, pdf }); }} className={cn(inputClass, "mt-1")} /></label>
                ))}
              </div>
            </div>
            <div>
              <span className={labelClass}>{t.pics}</span>
              <ImageUploader value={(lay.images ?? []).map((i) => i.url)} folder="reports" labels={{ upload: t.upload, uploading: t.uploading, help: t.help }} onChange={(urls) => setLay({ ...lay, images: urls.map((u) => (lay.images ?? []).find((i) => i.url === u) ?? { url: u }) })} />
              {(lay.images ?? []).map((im, i) => (
                <input key={im.url} className={cn(inputClass, "mt-2")} placeholder={`${t.caption} ${i + 1}`} value={im.caption ?? ""} onChange={(e) => setLay({ ...lay, images: (lay.images ?? []).map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)) })} />
              ))}
            </div>
            <ReportEditor value={body} onChange={setBody} lang={o.lang} folder="reports" />
            <div className="sticky bottom-3 flex flex-wrap justify-end gap-2">
              {o.body_ai && <button type="button" className={cn(btnDanger, "bg-white shadow dark:bg-[#17151A]")} onClick={() => void restore()}>{t.restore}</button>}
              <button type="button" disabled={busy} className={cn(btnPrimary, "shadow-lg")} onClick={() => void save()}>{busy ? "…" : t.save}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
