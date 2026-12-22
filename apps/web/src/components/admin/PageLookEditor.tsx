"use client";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { MARGIN_PX, NEXT_DEFAULT, NEXT_PAGE_KEYS, PAGE_LOOK_DEFAULT, TILE_KEYS, type NextPage, type PageLook, type TileKey } from "@/lib/page-look";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

type L3 = { pl: string; en: string; it: string };
const T = {
  title: { pl: "Podstrony", en: "Inner pages", it: "Pagine interne" },
  lead: { pl: "Wspólny wygląd wszystkich podstron: margines, wielkość tytułów i «Co dalej» na dole.", en: "The common look of all the inner pages: margin, size of the titles and «Go on from here» at the bottom.", it: "L'aspetto comune di tutte le pagine interne: margine, misura dei titoli e «Continua da qui» in fondo." },
  margin: { pl: "Margines na telefonie", en: "Margin on phones", it: "Margine sul telefono" },
  narrow: { pl: "Wąski", en: "Narrow", it: "Stretto" }, normal: { pl: "Normalny", en: "Normal", it: "Normale" }, wide: { pl: "Szeroki", en: "Wide", it: "Largo" },
  h1: { pl: "Tytuły stron", en: "Page titles", it: "Titoli delle pagine" },
  small: { pl: "Małe", en: "Small", it: "Piccoli" }, large: { pl: "Duże", en: "Large", it: "Grandi" }, mid: { pl: "Normalne", en: "Normal", it: "Normali" },
  next: { pl: "«Co dalej» na dole stron", en: "«Go on from here» at the bottom", it: "«Continua da qui» in fondo alle pagine" },
  look: { pl: "Wygląd", en: "Look", it: "Aspetto" }, pictures: { pl: "Ze zdjęciami", en: "With pictures", it: "Con immagini" }, simple: { pl: "Tylko tekst", en: "Text only", it: "Solo testo" },
  count: { pl: "Ile stron", en: "How many pages", it: "Quante pagine" },
  page: { pl: "Które strony proponuje", en: "What this page suggests", it: "Cosa propone la pagina" },
  pageHint: { pl: "Wybierz stronę, a potem do 4 propozycji. Wyłączone strony są pomijane.", en: "Choose a page, then up to 4 suggestions. Switched-off pages are skipped.", it: "Scegli una pagina, poi fino a 4 proposte. Le pagine spente vengono saltate." },
  empty: { pl: "— nic —", en: "— none —", it: "— niente —" },
  pageReset: { pl: "Domyślne dla tej strony", en: "Default for this page", it: "Predefinito per questa pagina" },
  changed: { pl: "zmienione", en: "changed", it: "modificata" },
  save: { pl: "Zapisz", en: "Save", it: "Salva" }, reset: { pl: "Przywróć domyślne", en: "Back to default", it: "Torna al predefinito" },
} satisfies Record<string, L3>;

/** Admin › Sections: the common look of the inner pages (site_settings «page_look»). */
export function PageLookEditor({ initial, locale, savedLabel, errorLabel }: { initial: PageLook; locale: string; savedLabel: string; errorLabel: string }) {
  const L = (locale === "pl" || locale === "it" ? locale : "en") as keyof L3;
  const t = useTranslations("Hub.t");
  const name = (k: TileKey) => t(`${k}.n`);
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [page, setPage] = useState<NextPage>("shop");
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const next = (p: Partial<PageLook["next"]>) => setV((x) => ({ ...x, next: { ...x.next, ...p } }));
  const links: TileKey[] = v.next.links[page] ?? NEXT_DEFAULT[page];
  const setLink = (i: number, k: TileKey | "") => {
    const l: (TileKey | "")[] = [0, 1, 2, 3].map((j) => links[j] ?? "");
    l[i] = k;
    next({ links: { ...v.next.links, [page]: [...new Set(l.filter((x): x is TileKey => !!x))] } });
  };
  const pageReset = () => { const { [page]: _drop, ...rest } = v.next.links; void _drop; next({ links: rest }); };
  const save = () => start(async () => {
    const r = await setSetting("page_look", v);
    toast(r.ok ? `${T.title[L]} · ${savedLabel}` : `${errorLabel} (${r.error})`, r.ok ? "ok" : "error");
    if (r.ok) { setSaved(JSON.stringify(v)); router.refresh(); }
  });
  function Pick<K extends string>({ label, value, options, onPick }: { label: string; value: K; options: [K, string][]; onPick: (k: K) => void }) {
    return (
      <div>
        <p className="mb-1.5 text-xs text-black/55 dark:text-white/55">{label}</p>
        <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
          {options.map(([k, n]) => (
            <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onPick(k)} className={cn("min-h-10 rounded-full border px-4 text-xs transition", value === k ? "border-[#B08D57] bg-[#B08D57]/15 font-medium" : "border-black/10 hover:border-[#B08D57] dark:border-white/15")}>{n}</button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <Card title={T.title[L]} className="mt-6">
      <p className="mb-5 text-xs text-black/50 dark:text-white/50">{T.lead[L]}</p>
      <div className="grid gap-5 sm:grid-cols-2">
        {Pick({ label: T.margin[L], value: v.margin, options: (["narrow", "normal", "wide"] as const).map((k) => [k, `${T[k][L]} · ${MARGIN_PX[k]}`]), onPick: (k) => setV((x) => ({ ...x, margin: k })) })}
        {Pick({ label: T.h1[L], value: v.title, options: [["small", T.small[L]], ["normal", T.mid[L]], ["large", T.large[L]]], onPick: (k) => setV((x) => ({ ...x, title: k })) })}
      </div>
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-black/[0.06] pt-5 dark:border-white/10">
        <span className="text-sm">{T.next[L]}</span>
        <button type="button" role="switch" aria-checked={v.next.on} aria-label={T.next[L]} onClick={() => next({ on: !v.next.on })} className={cn("relative h-6 w-11 shrink-0 rounded-full transition", v.next.on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
          <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", v.next.on ? "left-[22px]" : "left-0.5")} />
        </button>
      </div>
      {v.next.on && (
        <div className="mt-5 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            {Pick({ label: T.look[L], value: v.next.look, options: [["pictures", T.pictures[L]], ["simple", T.simple[L]]], onPick: (k) => next({ look: k }) })}
            {Pick({ label: T.count[L], value: String(v.next.count) as "3" | "4", options: [["3", "3"], ["4", "4"]], onPick: (k) => next({ count: k === "3" ? 3 : 4 }) })}
          </div>
          <div>
            <p className="text-xs text-black/55 dark:text-white/55">{T.page[L]}</p>
            <p className="mb-2 text-[11px] text-black/45 dark:text-white/45">{T.pageHint[L]}</p>
            <select value={page} onChange={(e) => setPage(e.target.value as NextPage)} aria-label={T.page[L]} className="h-11 w-full rounded-lg border border-black/10 bg-transparent px-3 text-sm dark:border-white/15 dark:bg-[#17151A]">
              {NEXT_PAGE_KEYS.map((k) => <option key={k} value={k}>{name(k)}{v.next.links[k] ? ` · ${T.changed[L]}` : ""}</option>)}
            </select>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <select key={i} value={links[i] ?? ""} onChange={(e) => setLink(i, e.target.value as TileKey | "")} aria-label={`${T.page[L]} ${i + 1}`} className="h-11 w-full rounded-lg border border-black/10 bg-transparent px-3 text-sm dark:border-white/15 dark:bg-[#17151A]">
                  <option value="">{T.empty[L]}</option>
                  {TILE_KEYS.map((k) => <option key={k} value={k}>{name(k)}</option>)}
                </select>
              ))}
            </div>
            {v.next.links[page] && <button type="button" onClick={pageReset} className={cn(btnGhost, "mt-2")}>↺ {T.pageReset[L]}</button>}
          </div>
        </div>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" disabled={pending || JSON.stringify(v) === saved} onClick={save} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {T.save[L]}</button>
        <button type="button" disabled={JSON.stringify(v) === JSON.stringify(PAGE_LOOK_DEFAULT)} onClick={() => setV(PAGE_LOOK_DEFAULT)} className={btnGhost}>↺ {T.reset[L]}</button>
      </div>
    </Card>
  );
}
