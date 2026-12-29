"use client";
/** Admin › Stylist: prices of the Matrix pack and of the four consultations, and what is read for free (setting «style», N103). */
import { useState, useTransition } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Link, useRouter } from "@/i18n/navigation";
import { normalizeStyle, STYLE_DEFAULT, STYLE_KINDS, type StyleCfg, type StyleItem, type StyleKind } from "@/lib/arc-cfg";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { STYLE_NAMES } from "./style-names";
import { l, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const T = {
  title: l("Ceny i to, co za darmo", "Prices, and what is free", "Prezzi e che cosa è gratis"), lead: l("Zero złotych znaczy: za darmo. Ceny w euro zostaw puste, a policzą się z kursu dnia. Punkty Wenus ustawiasz w karcie Punkty i pieniądze.", "Zero means free. Leave the euro empty and it follows the rate of the day. Venus Points are set in the card Points and money.", "Zero vuol dire gratis. Lascia vuoto l'euro e segue il cambio del giorno. I punti Venus si regolano nella scheda Punti e denaro."),
  on: l("Można kupić", "Can be bought", "Si può comprare"), pln: l("Cena w PLN", "Price in PLN", "Prezzo in PLN"), eur: l("Cena w EUR", "Price in EUR", "Prezzo in EUR"), hours: l("Godziny spotkania", "Hours together", "Ore insieme"), days: l("Dni robocze do lookbooka", "Working days to the lookbook", "Giorni lavorativi per il lookbook"), daysP: l("Ile dni jest otwarty (0 = na zawsze)", "Days it stays open (0 = for ever)", "Giorni in cui resta aperto (0 = per sempre)"), city: l("Miasto", "City", "Città"),
  support: l("Dni na pytania po lookbooku", "Days for questions after the lookbook", "Giorni per le domande dopo il lookbook"), photos: l("Najwięcej zdjęć szafy", "Most photographs of a wardrobe", "Massimo di foto dell'armadio"), free: l("Bez pakietu widać", "Without the pack one sees", "Senza pacchetto si vedono"),
  occ: l("Okazje (z 10)", "Occasions (of 10)", "Occasioni (su 10)"), top: l("Rzeczy do szafy (z 10)", "Pieces for the wardrobe (of 10)", "Capi per l'armadio (su 10)"), faces: l("Zdjęcia makijażu i włosów (z 4)", "Pictures of make-up and hair (of 4)", "Immagini di trucco e capelli (su 4)"), programs: l("Programy z daty", "Programs of a date", "Programmi di una data"), years: l("Lata kodu roku", "Years of the code", "Anni del codice"),
  save: l("Zapisz", "Save", "Salva"), saved: l("Zapisano", "Saved", "Salvato"), def: l("Domyślne", "Default", "Predefinito"),
};
const PAGE: Record<StyleKind, string> = { pack: "/matrix/style#pack", online: "/consultations", home: "/consultations", shopping: "/consultations", look: "/consultations" };
export function StylePrices({ cfg, rate }: { cfg: StyleCfg; rate: number }) {
  const L = useL(), toast = useToast(), router = useRouter(), [busy, start] = useTransition(), [v, setV] = useState(cfg), inp = cn(inputClass, "mt-1.5 block w-full"), lab = "block text-[15px] leading-snug", put = (k: StyleKind, x: Partial<StyleItem>) => setV({ ...v, items: { ...v.items, [k]: { ...v.items[k], ...x } } });
  const save = (x: StyleCfg) => start(async () => { const n = normalizeStyle(x), r = await setSetting("style", n); if (r.ok) { setV(n); toast(T.saved[L]); router.refresh(); } else toast(r.error, "error"); });
  return (
    <Card>
      <h2 className="font-display text-[1.9rem] leading-tight">{T.title[L]}</h2><p className={cn("mt-2 max-w-3xl", soft)}>{T.lead[L]}</p>
      <ul className="mt-6">{STYLE_KINDS.map((k) => { const i = v.items[k]; return (
        <li key={k} className="border-t border-black/[0.08] py-6 dark:border-white/12">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2"><Link href={PAGE[k]} target="_blank" className="text-[19px] font-medium underline-offset-4 hover:underline">{STYLE_NAMES[k][L]}</Link><label className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={i.on} onChange={(e) => put(k, { on: e.target.checked })} className="h-5 w-5 accent-[#1C1B1A] dark:accent-[#C9A46A]" />{T.on[L]}</label></div>
          <div className="mt-3 grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <label className={lab}>{T.pln[L]}<NumInput type="number" min={0} value={i.pln} onChange={(e) => put(k, { pln: Number(e.target.value) || 0 })} className={inp} /></label>
            <label className={lab}>{T.eur[L]}<input type="number" min={0} value={i.eur ?? ""} placeholder={`≈ ${Math.ceil(i.pln / rate)}`} onChange={(e) => put(k, { eur: Number(e.target.value) || null })} className={inp} /></label>
            <label className={lab}>{(k === "pack" ? T.daysP : T.days)[L]}<NumInput type="number" min={0} value={i.days} onChange={(e) => put(k, { days: Number(e.target.value) || 0 })} className={inp} /></label>
            {k !== "pack" && k !== "look" && <label className={lab}>{T.hours[L]}<NumInput type="number" min={0} max={12} step={0.5} value={i.hours} onChange={(e) => put(k, { hours: Number(e.target.value) || 0 })} className={inp} /></label>}
            {(k === "home" || k === "shopping") && <label className={lab}>{T.city[L]}<input value={i.city} maxLength={80} onChange={(e) => put(k, { city: e.target.value })} className={inp} /></label>}
          </div>
        </li>); })}</ul>
      <div className="grid gap-4 border-t border-black/[0.08] pt-6 sm:grid-cols-2 dark:border-white/12"><label className={lab}>{T.support[L]}<NumInput type="number" min={0} max={90} value={v.support} onChange={(e) => setV({ ...v, support: Number(e.target.value) || 0 })} className={inp} /></label><label className={lab}>{T.photos[L]}<NumInput type="number" min={4} max={80} value={v.photos} onChange={(e) => setV({ ...v, photos: Number(e.target.value) || 0 })} className={inp} /></label></div>
      <h3 className="mt-8 text-[18px] font-medium">{T.free[L]}</h3><div className="mt-3 grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-5">{(["occ", "top", "faces", "programs", "years"] as const).map((k) => <label key={k} className={lab}>{T[k][L]}<NumInput type="number" min={0} value={v.free[k]} onChange={(e) => setV({ ...v, free: { ...v.free, [k]: Number(e.target.value) || 0 } })} className={inp} /></label>)}</div>
      <div className="mt-7 flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} onClick={() => save(STYLE_DEFAULT)} className={btnGhost}>{T.def[L]}</button><button type="button" disabled={busy} onClick={() => save(v)} className={btnPrimary}>{T.save[L]}</button></div>
    </Card>
  );
}
