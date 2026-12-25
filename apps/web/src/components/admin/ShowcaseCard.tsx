"use client";
// Admin › Venus Lab › The showcase (D5): switch, day and hour, and which drafts come out together.
import { useCallback, useEffect, useState } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { nextShowcase, SHOWCASE_DEFAULT, type Showcase } from "@/lib/showcase";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type Row = { id: string; title: string; slug: string; images: string[] | null; showcase_at: string | null };
const T = {
  pl: { title: "Witryna", lead: "Wybrane szkice wychodzą do sklepu wszystkie razem, w wybrany dzień i o wybranej godzinie (czas warszawski). Do tego czasu sklep i strona główna pokazują pas z odliczaniem. Wyłączona: nic nie wychodzi samo i nic nie widać.", on: "Włączona", day: "Dzień", hour: "Godzina", save: "Zapisz", reset: "Przywróć domyślne", saved: "Zapisano", next: "Najbliższa witryna", drafts: "Szkice: które wychodzą?", none: "Nie ma szkiców. Dodaj rzecz i zostaw ją jako szkic.", out: "wychodzi", off: "Włącz witrynę, żeby wybrać rzeczy.", needDb: "Najpierw potrzebna jest zmiana w bazie (b39).", days: ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"] },
  en: { title: "The showcase", lead: "The drafts you choose come out in the shop all together, on the chosen day and hour (Warsaw time). Until then the shop and the home page show a band with the countdown. Off: nothing comes out by itself and nothing is shown.", on: "On", day: "Day", hour: "Hour", save: "Save", reset: "Back to default", saved: "Saved", next: "Next showcase", drafts: "Drafts: which ones come out?", none: "There are no drafts. Add a piece and leave it as a draft.", out: "comes out", off: "Switch the showcase on to choose the pieces.", needDb: "The database change (b39) is needed first.", days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] },
  it: { title: "La vetrina", lead: "Le bozze che scegli escono in negozio tutte insieme, nel giorno e all'ora scelti (ora di Varsavia). Fino ad allora il negozio e la pagina iniziale mostrano una fascia con il conto alla rovescia. Spenta: niente esce da solo e non si vede niente.", on: "Accesa", day: "Giorno", hour: "Ora", save: "Salva", reset: "Torna al predefinito", saved: "Salvato", next: "Prossima vetrina", drafts: "Bozze: quali escono?", none: "Non ci sono bozze. Aggiungi un capo e lascialo come bozza.", out: "esce", off: "Accendi la vetrina per scegliere i capi.", needDb: "Prima serve la modifica del database (b39).", days: ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"] },
} as const;

export function ShowcaseCard({ lang }: { lang: keyof typeof T }) {
  const t = T[lang], toast = useToast(), [cfg, setCfg] = useState<Showcase>(SHOWCASE_DEFAULT), [rows, setRows] = useState<Row[] | null>(null), [noDb, setNoDb] = useState(false), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser().from("products").select("id, title, slug, images, showcase_at" as never).eq("status", "draft").order("created_at", { ascending: false }).limit(80);
    setNoDb(!!error); setRows((data as unknown as Row[] | null) ?? []);
  }, []);
  useEffect(() => {
    void supabaseBrowser().from("site_settings").select("value").eq("key", "showcase").maybeSingle().then(({ data }) => { if (data?.value) setCfg({ ...SHOWCASE_DEFAULT, ...(data.value as Partial<Showcase>) }); });
    void load();
  }, [load]);
  const at = nextShowcase(cfg), when = (d: Date | string) => new Date(d).toLocaleString(lang, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" });
  const save = async (next: Showcase) => {
    const clean: Showcase = { on: !!next.on, day: Math.min(6, Math.max(0, Math.round(Number(next.day) || 0))), hour: Math.min(23, Math.max(0, Math.round(Number(next.hour) || 0))) };
    setCfg(clean); setBusy(true);
    const r = await setSetting("showcase", clean);
    // The pieces already chosen follow the new hour.
    const chosen = (rows ?? []).filter((x) => x.showcase_at && Date.parse(x.showcase_at) > Date.now()).map((x) => x.id);
    if (r.ok && chosen.length) await supabaseBrowser().from("products").update({ showcase_at: nextShowcase(clean).toISOString() } as never).in("id", chosen);
    setBusy(false); toast(r.ok ? t.saved : r.error, r.ok ? "ok" : "error"); void load();
  };
  const pick = async (x: Row) => {
    setBusy(true); const { error } = await supabaseBrowser().from("products").update({ showcase_at: x.showcase_at ? null : at.toISOString() } as never).eq("id", x.id);
    setBusy(false); toast(error ? error.message : t.saved, error ? "error" : "ok"); void load();
  };
  return (
    <Card title={t.title}>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={cfg.on} disabled={busy || noDb} onChange={(e) => void save({ ...cfg, on: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" /> {t.on}</label>
        <label className="block w-44 text-xs">{t.day}<select value={cfg.day} onChange={(e) => setCfg({ ...cfg, day: Number(e.target.value) })} className={cn(inputClass, "mt-1")}>{[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{t.days[d]}</option>)}</select></label>
        <label className="block w-24 text-xs">{t.hour}<NumInput type="number" min={0} max={23} value={cfg.hour} onChange={(e) => setCfg({ ...cfg, hour: Number(e.target.value) })} className={cn(inputClass, "mt-1")} /></label>
        <button type="button" disabled={busy} onClick={() => void save(cfg)} className={btnPrimary}>{t.save}</button>
        <button type="button" disabled={busy} onClick={() => void save(SHOWCASE_DEFAULT)} className={btnGhost}>{t.reset}</button>
      </div>
      {noDb ? <p className="mt-4 text-sm">{t.needDb}</p> : !cfg.on ? <p className="mt-4 text-sm text-black/60 dark:text-white/60">{t.off}</p> : (
        <div className="mt-6 border-t border-black/10 pt-5 dark:border-white/10">
          <p className="text-sm">{t.next}: <strong className="font-medium">{when(at)}</strong></p>
          <p className="mt-5 text-sm font-medium">{t.drafts}</p>
          {rows && !rows.length ? <p className="mt-2 text-sm text-black/60 dark:text-white/60">{t.none}</p> : <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{(rows ?? []).map((x) => (
            <li key={x.id}><label className={cn("flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border p-2.5", x.showcase_at ? "border-[#B08D57]/60 bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
              <input type="checkbox" checked={!!x.showcase_at} disabled={busy} onChange={() => void pick(x)} className="h-5 w-5 shrink-0 accent-[#B08D57]" />
              {/* eslint-disable-next-line @next/next/no-img-element -- a small dashboard thumbnail */}
              {x.images?.[0] && <img src={x.images[0]} alt="" className="h-12 w-10 shrink-0 rounded object-cover" />}
              <span className="min-w-0"><span className="block truncate text-sm font-medium">{x.title}</span>{x.showcase_at && <span className="block text-xs text-black/60 dark:text-white/60">{t.out}: {when(x.showcase_at)}</span>}</span>
            </label></li>))}</ul>}
        </div>
      )}
    </Card>
  );
}
