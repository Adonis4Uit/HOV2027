"use client";
// Dashboard › a piece › its marks (C2, 25/12): text, close photo, real size, point on the first photo, visible from a metre.
import Image from "next/image";
import { useLocale } from "next-intl";
import type { ProductInput } from "@/lib/actions/admin";
import { NumInput } from "@/components/ui/NumInput";
import { adminLang } from "@/lib/admin-print-text";
import type { Flaw } from "@/lib/flaws";
import { ImageUploader } from "./ImageUploader";
import { L3Field } from "./L3Field";
import { btnDanger, btnGhost, Card, inputClass } from "./ui";

const T = {
  pl: { title: "Ślady bez niespodzianek", lead: "Pokaż małe ślady z bliska: klientka wie wszystko przed zakupem. Widać je na stronie rzeczy tylko, gdy funkcja „Ślady bez niespodzianek” jest włączona (Admin › Dodatki; na początku wyłączona).", add: "Dodaj ślad", del: "Usuń ślad", text: "Co to jest", ph: "Mała cerowana dziurka przy lewym mankiecie", photo: "Zdjęcie z bliska (możesz pominąć)", mm: "Rozmiar w milimetrach", far: "Widać go z metra", point: "Dotknij miejsca na pierwszym zdjęciu", clear: "Usuń punkt", noCover: "Najpierw dodaj zdjęcie rzeczy: wtedy wskażesz miejsce.", up: "Wgraj", busy: "Wgrywanie…", help: "Jedno zdjęcie", drop: "Upuść tutaj", mark: "Ślad" },
  en: { title: "Marks without surprises", lead: "Show the small marks up close: the client knows everything before buying. They appear on the page of the piece only when «Marks without surprises» is on (Admin › Extras; off at the start).", add: "Add a mark", del: "Delete the mark", text: "What it is", ph: "A small darned hole by the left cuff", photo: "Close photo (you can skip it)", mm: "Size in millimetres", far: "It shows from a metre away", point: "Touch the place on the first photo", clear: "Remove the point", noCover: "Add a photo of the piece first: then you can point at the place.", up: "Upload", busy: "Uploading…", help: "One photo", drop: "Drop here", mark: "Mark" },
  it: { title: "Difetti senza sorprese", lead: "Mostra da vicino i piccoli segni: chi compra sa già tutto. Si vedono nella pagina del capo solo con la funzione «Difetti senza sorprese» accesa (Admin › Extra; all'inizio è spenta).", add: "Aggiungi un segno", del: "Elimina il segno", text: "Che cos'è", ph: "Un piccolo buco rammendato vicino al polsino sinistro", photo: "Foto da vicino (puoi saltarla)", mm: "Misura in millimetri", far: "Si vede da un metro", point: "Tocca il punto sulla prima foto", clear: "Togli il punto", noCover: "Aggiungi prima una foto del capo: poi puoi indicare il punto.", up: "Carica", busy: "Caricamento…", help: "Una foto", drop: "Trascina qui", mark: "Segno" },
} as const;

export function FlawCard({ p, set, ai }: { p: ProductInput; set: (v: Flaw[]) => void; ai: boolean }) {
  const t = T[adminLang(useLocale())], list = p.flaws ?? [], cover = p.images[0];
  const put = (i: number, x: Partial<Flaw>) => set(list.map((f, j) => (j === i ? { ...f, ...x } : f)));
  return (
    <Card title={t.title}>
      <p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <ul className="mt-5 space-y-5">
        {list.map((f, i) => (
          <li key={i} className="rounded-xl border border-black/10 p-4 dark:border-white/12">
            <div className="mb-4 flex items-center justify-between gap-3"><p className="text-sm font-medium">{t.mark} {i + 1}</p><button type="button" onClick={() => set(list.filter((_, j) => j !== i))} className={btnDanger}>{t.del}</button></div>
            <L3Field label={t.text} value={f.text} onChange={(text) => put(i, { text })} about="a small mark of a second-hand garment" rows={2} placeholder={{ pl: T.pl.ph, en: T.en.ph, it: T.it.ph }} ai={ai} />
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-[13px] font-medium">{cover ? t.point : t.noCover}</p>
                {cover && (
                  <button type="button" aria-label={t.point} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); put(i, { x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 10, y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 10 }); }} className="relative block aspect-[3/4] w-full max-w-[220px] cursor-crosshair overflow-hidden rounded-lg border border-black/10 dark:border-white/15">
                    <Image src={cover} alt="" fill sizes="220px" className="object-cover" />
                    {f.x !== undefined && <span aria-hidden style={{ left: `${f.x}%`, top: `${f.y}%` }} className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#6E2340]/80 shadow" />}
                  </button>
                )}
                {f.x !== undefined && <button type="button" onClick={() => put(i, { x: undefined, y: undefined })} className="mt-1 min-h-10 text-[13px] underline underline-offset-4">{t.clear}</button>}
              </div>
              <div className="space-y-4">
                <div><p className="mb-1.5 text-[13px] font-medium">{t.photo}</p><ImageUploader value={f.photo ? [f.photo] : []} onChange={(v) => put(i, { photo: v[0] })} folder="products" max={1} labels={{ upload: t.up, uploading: t.busy, help: t.help, dropHere: t.drop }} /></div>
                <label className="block text-[13px] font-medium">{t.mm}<NumInput type="number" min={0} max={1000} step="0.5" value={f.mm ?? ""} onChange={(e) => put(i, { mm: Number(e.target.value) || undefined })} className={`${inputClass} mt-1.5`} /></label>
                <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={!!f.far} onChange={(e) => put(i, { far: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" /> {t.far}</label>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {list.length < 8 && <button type="button" onClick={() => set([...list, { text: {} }])} className={`${btnGhost} mt-5`}>{t.add}</button>}
    </Card>
  );
}
