"use client";
import { useFeature } from "@/components/ui/SiteUi";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { useToast } from "@/components/admin/Toaster";
import { cn } from "@/lib/cn";
import { type Often, oftenList } from "@/lib/often";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Chip, dGhost, dRows, l } from "../kit";

const T = {
  title: l("Zdania, które działają", "The sentences that work", "Le frasi che funzionano"), lead: l("Zapisują się same przy stole na żywo. Na górze te, za które klientki podziękowały. Znajdziesz je też podczas czytania, w gotowych zdaniach.", "They are kept by themselves at the live table. At the top the ones clients thanked you for. You find them while reading too, among the ready phrases.", "Si salvano da sole al tavolo dal vivo. In cima quelle per cui le clienti hanno ringraziato. Le trovi anche durante la lettura, tra le frasi pronte."),
  none: l("Jeszcze nic. Zdania pojawią się po pierwszych czytaniach na żywo.", "Nothing yet. The sentences appear after the first live readings.", "Ancora niente. Le frasi arrivano dopo le prime letture dal vivo."), uses: l("użyte: {n}", "used: {n}", "usata: {n}"), thanks: l("podziękowania: {n}", "thanked: {n}", "ringraziamenti: {n}"), pin: l("Przypnij", "Pin", "Fissa"), unpin: l("Odepnij", "Unpin", "Togli dalle fissate"), hide: l("Ukryj", "Hide", "Nascondi"), show: l("Pokaż", "Show", "Mostra"), pinned: l("Przypięte", "Pinned", "Fissata"), hiddenN: l("Ukryte ({n})", "Hidden ({n})", "Nascoste ({n})"), bad: l("Nie udało się zapisać", "It could not be saved", "Non è stato possibile salvare"),
};
export function OftenPhrases() {
  const L = useLocale() as "pl", t = (k: keyof typeof T, n?: number) => (T[k][L] ?? T[k].en).replace("{n}", String(n ?? "")), toast = useToast(), [rows, setRows] = useState<Often[] | null>(null), [old, setOld] = useState(false), sw = useFeature("oftenPhrases");
  useEffect(() => { void oftenList(true).then(setRows); }, []);
  const put = async (r: Often, own: Partial<Often>) => { setRows((x) => x!.map((y) => (y.id === r.id ? { ...y, ...own } : y))); const { error } = await supabaseBrowser().from("reader_phrases" as never).update(own as never).eq("id", r.id); if (error) { setRows((x) => x!.map((y) => (y.id === r.id ? r : y))); toast(t("bad"), "error"); } };
  if (!rows || !sw) return null;
  const on = rows.filter((x) => !x.hidden).sort((a, b) => Number(b.pinned) - Number(a.pinned)), off = rows.filter((x) => x.hidden), list = old ? off : on;
  return (
    <section className="mt-14"><h2 className="font-display text-[clamp(1.7rem,4.4vw,2.3rem)] leading-tight">{t("title")}</h2><p className="mt-2 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p>
      {!rows.length ? <p className="mt-6 text-[17px] opacity-75">{t("none")}</p> : <>
        <ul className={cn(dRows, "mt-6")}>{list.map((r) => <li key={r.id} className="grid gap-x-8 gap-y-3 py-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"><div className="min-w-0"><p lang={r.lang ?? undefined} className="text-[17.5px] leading-relaxed">{r.body}</p><p className="mt-2 flex flex-wrap items-center gap-2 text-[15px]">{r.pinned && <Chip tone="ok">{t("pinned")}</Chip>}<span className="opacity-75">{t("uses", r.uses)}</span>{r.thanks > 0 && <span className="opacity-75">{t("thanks", r.thanks)}</span>}</p></div>
          <div className="flex flex-wrap gap-2.5">{!r.hidden && <button type="button" onClick={() => void put(r, { pinned: !r.pinned })} className={dGhost}>{t(r.pinned ? "unpin" : "pin")}</button>}<button type="button" onClick={() => void put(r, { hidden: !r.hidden, pinned: false })} className={dGhost}>{t(r.hidden ? "show" : "hide")}</button></div></li>)}</ul>
        {!!off.length && <button type="button" aria-pressed={old} onClick={() => setOld(!old)} className="mt-4 min-h-11 text-[16px] underline underline-offset-4">{t("hiddenN", off.length)}</button>}</>}
    </section>
  );
}
