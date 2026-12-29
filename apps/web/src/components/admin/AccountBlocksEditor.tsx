"use client";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { ACCOUNT_BLOCKS_DEFAULT, type AccountBlock, type AccountBlockKey } from "@/lib/account-page";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

type L3 = { pl: string; en: string; it: string };
const B: Record<AccountBlockKey, L3> = {
  todo: { pl: "Do zrobienia teraz (tylko gdy coś czeka)", en: "To do now (only when something waits)", it: "Da fare adesso (solo se c'è qualcosa)" },
  day: { pl: "Twój dzień", en: "Your day", it: "Il tuo giorno" },
  week: { pl: "Tydzień na pasku", en: "The week in a strip", it: "La settimana in una striscia" },
  reports: { pl: "Ostatnie raporty", en: "Latest reports", it: "Ultimi report" },
  orders: { pl: "Ostatnie zamówienia", en: "Latest orders", it: "Ultimi ordini" },
  astro: { pl: "Twoje niebo", en: "Your sky", it: "Il tuo cielo" },
  transits: { pl: "Twoje tranzyty", en: "Your transits", it: "I tuoi transiti" },
  tiles: { pl: "Skróty (odczyty, ulubione, kalendarz, paszporty)", en: "Shortcuts (readings, wishlist, calendar, passports)", it: "Scorciatoie (letture, preferiti, calendario, passaporti)" },
  points: { pl: "Venus Points", en: "Venus Points", it: "Venus Point" },
  referral: { pl: "Zaproś przyjaciółki", en: "Invite your friends", it: "Invita le amiche" },
};
const T = {
  title: { pl: "Podsumowanie konta", en: "Account overview", it: "Panoramica dell'account" },
  lead: { pl: "Kolejność i widoczność bloków na pierwszej stronie konta klientki.", en: "Order and visibility of the blocks on the first page of the member's account.", it: "Ordine e visibilità dei blocchi nella prima pagina dell'account delle clienti." },
  up: { pl: "W górę", en: "Move up", it: "Sposta su" }, down: { pl: "W dół", en: "Move down", it: "Sposta giù" },
  save: { pl: "Zapisz", en: "Save", it: "Salva" }, reset: { pl: "Przywróć domyślne", en: "Back to default", it: "Torna al predefinito" },
} satisfies Record<string, L3>;

/** Admin › Sections: the blocks of the account overview (site_settings «account_page»). */
export function AccountBlocksEditor({ initial, locale, savedLabel, errorLabel }: { initial: AccountBlock[]; locale: string; savedLabel: string; errorLabel: string }) {
  const L = (locale === "pl" || locale === "it" ? locale : "en") as keyof L3;
  const [list, setList] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const move = (i: number, j: number) => setList((x) => { if (j < 0 || j >= x.length) return x; const n = [...x]; const [b] = n.splice(i, 1); n.splice(j, 0, b!); return n; });
  const same = (a: AccountBlock[]) => JSON.stringify(a) === JSON.stringify(list);
  const save = () => start(async () => {
    const r = await setSetting("account_page", list);
    toast(r.ok ? `${T.title[L]} · ${savedLabel}` : `${errorLabel} (${r.error})`, r.ok ? "ok" : "error");
    if (r.ok) { setSaved(JSON.stringify(list)); router.refresh(); }
  });
  return (
    <Card title={T.title[L]} className="mt-6">
      <p className="mb-4 text-xs text-black/50 dark:text-white/50">{T.lead[L]}</p>
      <ul className="space-y-1.5">
        {list.map((b, i) => (
          <li key={b.key} className={cn("flex items-center gap-2 rounded-lg border border-black/[0.06] px-2 py-1.5 dark:border-white/10", !b.visible && "opacity-55")}>
            <span className="w-5 text-center font-mono text-[10px] text-black/40 dark:text-white/40">{i + 1}</span>
            <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`${T.up[L]}: ${B[b.key][L]}`} className="grid h-9 w-8 place-items-center rounded text-black/50 hover:text-black disabled:opacity-20 dark:text-white/50 dark:hover:text-white"><Icon name="arrow" className="h-3.5 w-3.5 -rotate-90" /></button>
            <button type="button" onClick={() => move(i, i + 1)} disabled={i === list.length - 1} aria-label={`${T.down[L]}: ${B[b.key][L]}`} className="grid h-9 w-8 place-items-center rounded text-black/50 hover:text-black disabled:opacity-20 dark:text-white/50 dark:hover:text-white"><Icon name="arrow" className="h-3.5 w-3.5 rotate-90" /></button>
            <span className="min-w-0 flex-1 text-sm leading-tight">{B[b.key][L]}</span>
            <button type="button" role="switch" aria-checked={b.visible} aria-label={B[b.key][L]} onClick={() => setList((x) => x.map((y) => (y.key === b.key ? { ...y, visible: !y.visible } : y)))} className={cn("relative h-6 w-11 shrink-0 rounded-full transition", b.visible ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
              <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", b.visible ? "left-[22px]" : "left-0.5")} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={pending || JSON.stringify(list) === saved} onClick={save} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {T.save[L]}</button>
        <button type="button" disabled={same(ACCOUNT_BLOCKS_DEFAULT)} onClick={() => setList(ACCOUNT_BLOCKS_DEFAULT)} className={btnGhost}>↺ {T.reset[L]}</button>
      </div>
    </Card>
  );
}
